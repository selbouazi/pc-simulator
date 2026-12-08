import { useMemo, useRef, useState } from 'react'
import { FAULT_DEMOS, FAULT_SCENES, buildFaults, faultInScene } from '../data/faults'
import { pcs } from '../data/pcs'
import { SCENE_COUNT, scenes } from '../data/scenes'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useAppStore } from '../store/useAppStore'
import { programStart } from '../three/pc/programSequence'
import { heat, type Load } from '../three/pc/thermal'
import { gate } from '../three/pc/transistorDiagram'
import { simClock } from '../three/simClock'
import { scrollToScene } from '../timeline/scrollTimeline'
import type { SceneDef } from '../types'

/**
 * Panel con el texto de la escena activa.
 * Escritorio: a la derecha, semitransparente. Móvil: tarjeta inferior que se despliega.
 */
export function InfoPanel() {
  const index = useAppStore((s) => s.sceneIndex)
  const scene = scenes[index]
  // La clave reinicia «Saber más» y el estado de la tarjeta al cambiar de escena.
  return <PanelContent key={scene.id} scene={scene} index={index} />
}

/** Lo que enseñan los esquemas animados (dibujados en la escena 3D), para quien no puede verlos. */
const VISUAL_DESCRIPTION: Record<string, string> = {
  cpu: 'Esquema animado del chip: los núcleos con sus hilos, la caché L3 y las instrucciones que llegan desde la RAM.',
  nucleo: 'Esquema animado de un núcleo: las instrucciones pasan por las cinco etapas (buscar, decodificar, ejecutar, memoria y guardar).',
  ram: 'Esquema animado de un chip de RAM: las celdas con carga son unos y las vacías ceros; la carga se escapa y el refresco la repone fila a fila. De vez en cuando se lee una fila entera hacia la CPU.',
  ssd: 'Esquema animado del SSD: el controlador reparte los bloques entre cuatro chips NAND a la vez, las celdas apiladas guardan electrones sin corriente y una carrera compara el SSD con un disco duro.',
  grafica: 'El monitor construye el fotograma por etapas: geometría, vértices, rasterizado, texturas y píxeles. Un esquema compara a la CPU, que dibuja píxel a píxel, con la GPU, que hace una fila entera a la vez.',
  calor: 'Esquema con los termómetros de la CPU y la gráfica, la velocidad de los ventiladores y los vatios que acaban en calor. Cambia con los botones de carga.',
  transistor: 'Esquema de un transistor en corte: con tensión en la puerta se forma un canal y la corriente pasa (1); sin tensión no pasa (0). Debajo, las puertas NOT, AND y OR y un sumador de 1 bit.',
}

function PanelContent({ scene, index }: { scene: SceneDef; index: number }) {
  const level = useAppStore((s) => s.level)
  const pc = useAppStore((s) => s.pc)
  const togglePc = useAppStore((s) => s.togglePc)
  const reducedMotion = useReducedMotion()
  const [moreOpen, setMoreOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const swipe = useRef<number | null>(null)
  const other = pc === 'A' ? 'B' : 'A'

  // Botones que se quedan pulsados: la carga elegida en la escena del calor y la tensión en la puerta del transistor.
  const [load, setLoad] = useState<Load>(heat.load)
  const [gateOn, setGateOn] = useState(gate.on)

  const runAction = (id: string) => {
    if (id === 'volver-a-empezar') scrollToScene(0, !reducedMotion)
    if (id === 'cambiar-pc') togglePc()
    if (id === 'creditos') useAppStore.getState().setCreditsOpen(true)
    // Vuelve a empezar el guion desde el doble clic.
    if (id === 'abrir-programa') programStart.at = simClock.time
    if (id.startsWith('carga-')) {
      heat.load = id.slice('carga-'.length) as Load
      setLoad(heat.load)
    }
    if (id === 'aplicar-tension') {
      gate.on = !gate.on
      gate.at = simClock.time
      setGateOn(gate.on)
    }
  }
  const pressed = (id: string) => (id.startsWith('carga-') ? id === `carga-${load}` : id === 'aplicar-tension' ? gateOn : undefined)

  return (
    <aside
      id="panel"
      aria-labelledby="panel-titulo"
      className={`glass fixed inset-x-2 bottom-2 z-20 flex max-h-[70vh] flex-col rounded-2xl transition-transform md:inset-x-auto md:top-24 md:right-4 md:bottom-auto md:max-h-[calc(100vh-7.5rem)] md:w-[22rem] md:translate-y-0 lg:right-6 lg:w-[24rem] ${
        sheetOpen ? 'translate-y-0' : 'translate-y-[calc(100%-7.5rem)]'
      }`}
    >
      {/* Asa de la tarjeta (solo móvil): toque o deslizamiento vertical */}
      <button
        type="button"
        className="flex shrink-0 justify-center pt-2 pb-1 md:hidden"
        aria-expanded={sheetOpen}
        aria-controls="panel-cuerpo"
        aria-label={sheetOpen ? 'Contraer el panel' : 'Desplegar el panel'}
        onClick={() => setSheetOpen((open) => !open)}
        onPointerDown={(event) => (swipe.current = event.clientY)}
        onPointerUp={(event) => {
          if (swipe.current === null) return
          const dy = event.clientY - swipe.current
          if (dy < -30) setSheetOpen(true)
          if (dy > 30) setSheetOpen(false)
          swipe.current = null
        }}
      >
        <span className="h-1 w-10 rounded-full bg-ink-400" />
      </button>

      <div id="panel-cuerpo" className="overflow-y-auto px-5 pt-2 pb-5 md:pt-5">
        <div aria-live="polite">
          <p className="font-mono text-[11px] tracking-widest text-flow-datos uppercase">
            Escena {String(index).padStart(2, '0')} / {SCENE_COUNT - 1}
          </p>
          <h1 id="panel-titulo" className="mt-1 text-xl leading-tight font-semibold text-white">
            {scene.title}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-200">{scene.text[level]}</p>
        </div>

        {scene.pcDiff && (
          <div
            className="mt-4 rounded-lg border-l-2 bg-white/[0.04] px-3 py-2.5 text-sm"
            style={{ borderColor: pc === 'A' ? 'var(--color-pc-a)' : 'var(--color-pc-b)' }}
          >
            <p className="text-xs font-semibold text-ink-400">En el {pcs[pc].name}</p>
            <p className="mt-0.5 text-ink-100">{scene.pcDiff[pc]}</p>
            <button type="button" onClick={togglePc} className="mt-1.5 text-xs font-semibold text-flow-datos hover:underline">
              Comparar con el PC {other} →
            </button>
          </div>
        )}

        <FaultBox sceneId={scene.id} />

        <button
          type="button"
          onClick={() => setMoreOpen((open) => !open)}
          aria-expanded={moreOpen}
          aria-controls="saber-mas"
          className="mt-4 text-sm font-semibold text-ink-100 hover:text-white"
        >
          {moreOpen ? '− Saber menos' : '+ Saber más'}
        </button>
        {VISUAL_DESCRIPTION[scene.id] && <p className="sr-only">{VISUAL_DESCRIPTION[scene.id]}</p>}
        {moreOpen && (
          <p id="saber-mas" className="mt-2 text-sm leading-relaxed text-ink-200">
            {scene.more}
          </p>
        )}

        {scene.actions && (
          <div className="mt-4 flex flex-wrap gap-2">
            {scene.actions.map((action) => (
              <button
                key={action.id}
                type="button"
                aria-pressed={pressed(action.id)}
                onClick={() => runAction(action.id)}
                className="rounded-lg bg-ink-700 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/10 hover:bg-ink-600 aria-pressed:bg-cyan-400 aria-pressed:text-ink-950 aria-pressed:ring-cyan-300"
              >
                {action.id === 'aplicar-tension' && gateOn ? 'Quitar tensión' : action.label}
              </button>
            ))}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-3 md:hidden">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => scrollToScene(index - 1, !reducedMotion)}
            className="rounded-lg px-2 py-1 text-sm font-semibold disabled:opacity-40"
          >
            ← Anterior
          </button>
          <button
            type="button"
            disabled={index === SCENE_COUNT - 1}
            onClick={() => scrollToScene(index + 1, !reducedMotion)}
            className="rounded-lg px-2 py-1 text-sm font-semibold disabled:opacity-40"
          >
            Siguiente →
          </button>
        </div>
      </div>
    </aside>
  )
}

/** Lo que falla en esta escena (del montaje o simulado) y los botones para simular un fallo. */
function FaultBox({ sceneId }: { sceneId: string }) {
  const build = useAppStore((s) => s.build)
  const demoId = useAppStore((s) => s.faultDemo)
  const setFaultDemo = useAppStore((s) => s.setFaultDemo)
  const real = useMemo(() => buildFaults(build), [build])
  const demos = FAULT_DEMOS.filter((demo) => FAULT_SCENES[demo.kind].includes(sceneId))
  if (demos.length === 0) return null
  const demo = FAULT_DEMOS.find((item) => item.id === demoId) ?? null
  const shown = faultInScene(sceneId, demo, real)

  return (
    <div className="mt-4">
      {shown && (
        <div aria-live="polite" className="rounded-lg border-l-2 border-red-400 bg-red-500/10 px-3 py-2.5 text-sm">
          <p className="text-xs font-semibold text-red-300">{shown.simulated ? 'Fallo simulado' : 'Fallo de tu PC'}</p>
          <p className="mt-0.5 font-semibold text-white">{shown.fault.title}</p>
          <p className="mt-0.5 text-ink-200">{shown.fault.detail}</p>
        </div>
      )}
      <p className="mt-3 text-xs font-semibold text-ink-400">Simular un fallo</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {demos.map((item) => {
          const active = item.id === demoId
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFaultDemo(active ? null : item.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 transition-colors ${
                active ? 'bg-red-500/20 text-red-200 ring-red-400/60' : 'bg-ink-700 text-ink-100 ring-white/10 hover:bg-ink-600'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
