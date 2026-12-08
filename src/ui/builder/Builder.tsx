import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { checkBuild, severityLabel, type Severity } from '../../catalog/compat.ts'
import { presetNames } from '../../catalog/presets.ts'
import { randomBuild } from '../../catalog/random.ts'
import type { Build } from '../../catalog/types.ts'
import { useAppStore } from '../../store/useAppStore'
import { scrollToScene } from '../../timeline/scrollTimeline'
import type { PcId } from '../../types'
import { BuildReport } from './BuildReport'
import { FanEditor } from './FanEditor'
import { severityStyle } from './severityStyle'
import { BUILDER_LAYOUT, metricMax, stepChoice, steps, stepVerdict, type Step } from './steps'

/** Color del punto de cada gravedad (semáforo). */
const DOT: Record<Severity | 'ok', string> = {
  'no-monta': 'bg-red-400',
  'no-arranca': 'bg-orange-400',
  limites: 'bg-amber-300',
  aviso: 'bg-sky-300',
  ok: 'bg-emerald-400',
}

/**
 * Montador a pantalla completa, paso a paso: a la izquierda los pasos con su semáforo, en el centro el PC en 3D
 * (que se monta pieza a pieza y enseña la pieza sobre la que está el puntero) y a la derecha el catálogo del paso,
 * con barras para comparar. Abajo, la tira con el veredicto y las cifras del montaje.
 */
export function Builder() {
  const open = useAppStore((state) => state.builderOpen)
  const setOpen = useAppStore((state) => state.setBuilderOpen)
  const stepIndex = useAppStore((state) => state.builderStep)
  const setStep = useAppStore((state) => state.setBuilderStep)
  const build = useAppStore((state) => state.build)
  const preset = useAppStore((state) => state.preset)
  const loadPreset = useAppStore((state) => state.loadPreset)
  const setBuild = useAppStore((state) => state.setBuild)
  const root = useRef<HTMLElement>(null)
  const report = useMemo(() => checkBuild(build), [build])

  useEffect(() => {
    if (!open) return
    // En la portada la torre está a oscuras: el montador se abre con la vista general iluminada.
    if (useAppStore.getState().sceneIndex === 0) scrollToScene(1, false)
    root.current?.focus()
    const html = document.documentElement
    const overflow = html.style.overflow
    html.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      html.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, setOpen])

  if (!open) return null
  const step = steps[stepIndex]
  const last = stepIndex === steps.length - 1

  return (
    <section
      ref={root}
      tabIndex={-1}
      aria-labelledby="montador-titulo"
      className="pointer-events-none fixed inset-0 z-40 flex flex-col outline-none"
    >
      <header className="glass pointer-events-auto flex items-center gap-3 border-b border-white/10 px-4" style={{ height: BUILDER_LAYOUT.top }}>
        <h2 id="montador-titulo" className="text-base font-semibold text-white">
          Monta tu PC
        </h2>
        <span className="hidden text-xs text-ink-400 sm:inline">
          Paso {stepIndex + 1} de {steps.length} · {step.label}
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="hidden text-xs text-ink-400 md:inline">Empezar desde</span>
          {(['A', 'B'] as PcId[]).map((pc) => (
            <button
              key={pc}
              type="button"
              onClick={() => loadPreset(pc)}
              aria-pressed={preset === pc}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 ring-white/10 ${preset === pc ? 'bg-ink-600 text-white' : 'bg-ink-800/90 text-ink-200 hover:bg-ink-700'}`}
            >
              {presetNames[pc].split(' · ')[0]}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setBuild(randomBuild())}
            title="Elige al azar piezas que encajan entre sí"
            className="rounded-lg bg-ink-800/90 px-2.5 py-1.5 text-xs font-semibold text-ink-200 ring-1 ring-white/10 hover:bg-ink-700"
          >
            🎲 PC aleatorio
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="ml-2 rounded-lg bg-flow-datos px-3 py-1.5 text-xs font-semibold text-ink-950 hover:brightness-110"
            aria-label="Cerrar el montador"
          >
            Ver el recorrido ✕
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <StepRail build={build} report={report} current={stepIndex} onSelect={setStep} />
        {/* Hueco libre: aquí se ve el PC en 3D, y se puede girar arrastrando. */}
        <div className="relative min-h-0 flex-1">
          <p className="absolute inset-x-0 bottom-3 text-center text-[11px] text-ink-400/80">Arrastra para girar el PC · pasa el puntero por una pieza para probarla</p>
        </div>
        <StepPanel step={step} build={build}>
          <div className="flex gap-2 border-t border-white/10 p-3">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => setStep(stepIndex - 1)}
              className="rounded-lg bg-ink-800/90 px-3 py-2 text-xs font-semibold text-ink-200 ring-1 ring-white/10 enabled:hover:bg-ink-700 disabled:opacity-40"
            >
              ← Anterior
            </button>
            <button
              type="button"
              onClick={() => (last ? setOpen(false) : setStep(stepIndex + 1))}
              className="ml-auto rounded-lg bg-flow-datos px-3 py-2 text-xs font-semibold text-ink-950 hover:brightness-110"
            >
              {last ? 'Terminar y ver el recorrido' : `Siguiente: ${steps[stepIndex + 1].label} →`}
            </button>
          </div>
        </StepPanel>
      </div>

      <BuildReport build={build} report={report} />
    </section>
  )
}

/** Lista de pasos: número, nombre, lo elegido y un punto con el peor problema que le afecta. */
function StepRail({ build, report, current, onSelect }: { build: Build; report: ReturnType<typeof checkBuild>; current: number; onSelect: (step: number) => void }) {
  return (
    <nav aria-label="Pasos del montaje" className="glass pointer-events-auto shrink-0 overflow-x-auto border-white/10 lg:w-64 lg:overflow-y-auto lg:border-r">
      <ol className="flex gap-1 p-2 lg:flex-col lg:p-3">
        {steps.map((step, index) => {
          const verdict = stepVerdict(report.issues, step.key)
          const active = index === current
          return (
            <li key={step.key} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-current={active ? 'step' : undefined}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors lg:py-2 ${active ? 'bg-ink-700 ring-1 ring-flow-datos/60' : 'hover:bg-ink-800/80'}`}
              >
                <span
                  className={`grid size-6 shrink-0 place-items-center rounded-full font-mono text-[11px] font-semibold ${active ? 'bg-flow-datos text-ink-950' : index < current ? 'bg-ink-600 text-white' : 'bg-ink-800 text-ink-400'}`}
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    {step.label}
                    <span className={`size-1.5 rounded-full ${DOT[verdict]}`} title={severityLabel[verdict]} />
                  </span>
                  <span className="hidden truncate text-[11px] text-ink-400 lg:block">{stepChoice(build, step.key)}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** Panel del paso: explicación, ajustes de la BIOS cuando tocan y las piezas para elegir. */
function StepPanel({ step, build, children }: { step: Step; build: Build; children: ReactNode }) {
  const setBuild = useAppStore((state) => state.setBuild)
  return (
    <section aria-labelledby="paso-titulo" className="glass pointer-events-auto flex max-h-[48vh] shrink-0 flex-col border-white/10 lg:max-h-none lg:w-[432px] lg:border-l">
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="border-b border-white/10 px-4 py-3">
          <h3 id="paso-titulo" className="text-sm font-semibold text-white">
            {step.label}
          </h3>
          <p className="mt-0.5 text-xs leading-snug text-ink-300">{step.hint}</p>
          {step.key === 'ram' && (
            <label className="mt-2 flex items-center gap-1.5 text-xs text-ink-200">
              <input type="checkbox" className="accent-cyan-400" checked={build.memoryProfile} onChange={(event) => setBuild({ memoryProfile: event.target.checked })} />
              Perfil XMP/EXPO activado en la BIOS
            </label>
          )}
          {step.key === 'motherboard' && (
            <label className="mt-2 flex items-center gap-1.5 text-xs text-ink-200">
              <input type="checkbox" className="accent-cyan-400" checked={build.biosUpdated} onChange={(event) => setBuild({ biosUpdated: event.target.checked })} />
              BIOS actualizada
            </label>
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
          {step.category ? <PartList step={step} /> : <FanEditor build={build} onChange={(fans) => setBuild({ fans })} />}
        </div>
        {children}
      </div>
    </section>
  )
}

/** Piezas del paso. Al pasar el puntero se prueban en 3D; al pulsar, se montan. */
function PartList({ step }: { step: Step }) {
  const build = useAppStore((state) => state.build)
  const setBuild = useAppStore((state) => state.setBuild)
  const setPreview = useAppStore((state) => state.setPreviewBuild)
  const category = step.category!
  const entries = useMemo(() => {
    const none = category.noneLabel ? [{ id: null as string | null, name: category.noneLabel, specs: 'La imagen sale de la gráfica integrada de la CPU, si la tiene.' }] : []
    return [...none, ...category.items].map((item) => ({
      ...item,
      selected: category.isSelected(build, item.id),
      verdict: checkBuild({ ...build, ...category.apply(build, item.id) }).verdict,
    }))
  }, [build, category])
  const maxima = useMemo(() => step.metrics.map((metric) => metricMax(step, metric)), [step])
  // Valor de cada cifra en lo que está montado ahora, para marcarlo en las barras.
  const current = category.items.find((item) => category.isSelected(build, item.id))?.id ?? null

  return (
    <ul className="space-y-2" onPointerLeave={() => setPreview(null)}>
      {entries.map((item) => (
        <li key={item.id ?? 'ninguna'}>
          <button
            type="button"
            aria-pressed={item.selected}
            onPointerEnter={() => !item.selected && setPreview({ ...build, ...category.apply(build, item.id) })}
            onFocus={() => !item.selected && setPreview({ ...build, ...category.apply(build, item.id) })}
            onClick={() => setBuild(category.apply(build, item.id))}
            className={`w-full rounded-xl p-3 text-left ring-1 transition-colors ${item.selected ? 'bg-ink-700/90 ring-flow-datos/70' : 'bg-ink-900/70 ring-white/5 hover:bg-ink-800 hover:ring-white/15'}`}
          >
            <span className="flex items-start gap-2">
              <span className="mr-auto text-sm font-semibold text-white">
                {category.multiple && <span className="mr-1.5 text-flow-datos">{item.selected ? '☑' : '☐'}</span>}
                {item.name}
              </span>
              <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${severityStyle[item.verdict]}`}>{severityLabel[item.verdict]}</span>
            </span>
            {item.specs && <span className="mt-0.5 block text-[11px] leading-snug text-ink-400">{item.specs}</span>}
            {item.id && step.metrics.length > 0 && (
              <span className="mt-2 grid gap-1">
                {step.metrics.map((metric, i) => (
                  <Bar key={metric.label} label={metric.label} unit={metric.unit} value={metric.value(item.id!)} max={maxima[i]} mark={current && !category.multiple ? metric.value(current) : null} tone={metric.tone} format={metric.format} />
                ))}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Barra de comparación: su longitud es el valor frente al mayor del catálogo; la raya, lo que tienes montado. */
function Bar({ label, unit, value, max, mark, tone, format }: { label: string; unit: string; value: number; max: number; mark: number | null; tone?: 'coste'; format?: (value: number) => string }) {
  const pct = Math.max(3, (value / max) * 100)
  return (
    <span className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-2 text-[10px]">
      <span className="truncate text-ink-400">{label}</span>
      <span className="relative h-1.5 rounded-full bg-ink-800">
        <span className={`absolute inset-y-0 left-0 rounded-full ${tone === 'coste' ? 'bg-amber-300/70' : 'bg-flow-datos/80'}`} style={{ width: `${pct}%` }} />
        {mark !== null && <span className="absolute -inset-y-0.5 w-px bg-white/80" style={{ left: `${(mark / max) * 100}%` }} title="Lo que tienes montado" />}
      </span>
      <span className="text-right font-mono text-ink-100">
        {format ? format(value) : value.toLocaleString('es-ES')}
        {unit && <span className="text-ink-400"> {unit}</span>}
      </span>
    </span>
  )
}
