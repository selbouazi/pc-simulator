import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Select } from '@react-three/postprocessing'
import { easing } from 'maath'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BufferAttribute, BufferGeometry, LineBasicMaterial, Vector3, type Camera, type Group } from 'three'
import { partOrder, parts, type PartId } from '../../data/parts'
import { COOLER_ASIDE, EXPLODE, cardElement, labelElements, live } from './layout'
import { scenes } from '../../data/scenes'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useAppStore } from '../../store/useAppStore'
import { scrollToScene } from '../../timeline/scrollTimeline'
import type { Build } from '../../catalog/types.ts'
import type { Vec3 } from '../../types'
import { steps } from '../../ui/builder/steps'
import { simClock } from '../simClock'
import { GpuCable, MainboardCables } from './Cables'
import { Case } from './Case'
import { CaseFans } from './CaseFans'
import { SCENE, explodeAmount, introWeight, labelsShown, phaseAt, roleHighlight, type Phase } from './choreography'
import { Cooler } from './Cooler'
import { Cpu } from './Cpu'
import { Desk } from './Desk'
import { Flows } from './Flows'
import { Heat } from './Heat'
import { SceneLens } from './SceneLens'
import { Gpu } from './Gpu'
import { Motherboard } from './Motherboard'
import { Psu } from './Psu'
import { Ram } from './Ram'
import { Ssd } from './Ssd'
import { computeRig, type Rig } from './rig'
import { RigContext, useRig } from './rigContext'

const sceneIndex = (id: string) => scenes.findIndex((scene) => scene.id === id)
const SSD_SCENE = sceneIndex('ssd')
/** Escenas que miran dentro de la CPU: el disipador se levanta para dejarla a la vista. */
const CPU_SCENES = ['cpu', 'nucleo', 'transistor'].map(sceneIndex)

/** Paso del montador en el que aparece cada pieza: las de pasos posteriores aún no están montadas. */
const STEP_OF: Record<PartId, number> = {
  ...(Object.fromEntries(steps.flatMap((step, i) => (step.part ? [[step.part, i]] : []))) as Record<PartId, number>),
  // La placa está desde el principio (la CPU va sobre ella) y los ventiladores vienen con la caja.
  placa: 0,
  ventiladores: steps.findIndex((step) => step.key === 'case'),
}

/** Qué pieza cambia con cada dato del montaje (para que encaje con un «clic» al elegirla). */
const CHANGED: [PartId, (a: Build, b: Build) => boolean][] = [
  ['cpu', (a, b) => a.cpu !== b.cpu],
  ['placa', (a, b) => a.motherboard !== b.motherboard],
  ['ram', (a, b) => a.ram !== b.ram],
  ['disipador', (a, b) => a.cooler !== b.cooler],
  ['ssd', (a, b) => a.ssds.join() !== b.ssds.join()],
  // Al poner o quitar la gráfica ya entra o sale deslizándose.
  ['gpu', (a, b) => a.gpu !== b.gpu && a.gpu !== null && b.gpu !== null],
  ['fuente', (a, b) => a.psu !== b.psu],
  ['ventiladores', (a, b) => a.fans.map((f) => f.fan).join() !== b.fans.map((f) => f.fan).join()],
]

/** Duración del encaje (ms) y cuánto se separa la pieza antes de caer en su sitio (fracción del despiece). */
const SNAP_MS = 650
const SNAP_LIFT = 0.4
const backOut = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2

/** Separación extra de una pieza que se acaba de elegir: sale un poco y vuelve a su sitio pasándose un pelo. */
function snapAmount(id: PartId, now: number) {
  const start = live.snapped[id]
  if (start === undefined) return 0
  const t = (now - start) / SNAP_MS
  if (t >= 1) return 0
  return SNAP_LIFT * (1 - backOut(t))
}


const lineMaterial = new LineBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.4, depthWrite: false })

/** Una pieza que se puede señalar y pulsar, con su etiqueta y su desplazamiento en el despiece. */
function Interactive({ id, highlighted, children }: { id: PartId; highlighted: boolean; children: ReactNode }) {
  const group = useRef<Group>(null)
  const reducedMotion = useReducedMotion()
  const hovered = useAppStore((state) => state.hoveredPart === id)
  const offset = EXPLODE[id]
  const info = parts[id]

  useFrame(() => {
    if (!group.current) return
    const { builderOpen, builderStep } = useAppStore.getState()
    group.current.visible = !builderOpen || STEP_OF[id] <= builderStep
    const e = live.explode + snapAmount(id, performance.now())
    group.current.position.set(offset[0] * e, offset[1] * e, offset[2] * e)
    if (id === 'disipador' && live.coolerAside > 0) {
      const a = live.coolerAside
      group.current.position.x += COOLER_ASIDE[0] * a
      group.current.position.y += COOLER_ASIDE[1] * a
      group.current.position.z += COOLER_ASIDE[2] * a
    }
  })

  const interactiveNow = () => {
    const { progress, builderOpen } = useAppStore.getState()
    if (builderOpen) return false
    const { index } = phaseAt(progress, true)
    return index === SCENE.vistaGeneral || index === SCENE.despiece
  }

  const onOver = (event: ThreeEvent<PointerEvent>) => {
    if (!interactiveNow()) return
    event.stopPropagation()
    useAppStore.getState().setHoveredPart(id)
    document.body.style.cursor = 'pointer'
  }
  const onOut = () => {
    if (useAppStore.getState().hoveredPart === id) useAppStore.getState().setHoveredPart(null)
    document.body.style.cursor = ''
  }
  const onClick = (event: ThreeEvent<MouseEvent>) => {
    // Un arrastre para girar la cámara no cuenta como clic.
    if (!interactiveNow() || event.delta > 6) return
    event.stopPropagation()
    useAppStore.getState().setHoveredPart(null)
    document.body.style.cursor = ''
    scrollToScene(sceneIndex(info.scene), !reducedMotion)
  }

  return (
    <group ref={group}>
      <Select enabled={hovered || highlighted}>
        <group onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
          {children}
        </group>
      </Select>
    </group>
  )
}

/** Líneas finas que unen cada pieza separada con su sitio en la placa. */
function ExplodeLines() {
  const { anchors } = useRig()
  const ids = useMemo(() => partOrder.filter((id) => id !== 'placa'), [])
  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(ids.length * 6), 3))
    return g
  }, [ids])

  useFrame(() => {
    const e = live.explode
    const attr = geometry.getAttribute('position') as BufferAttribute
    ids.forEach((id, i) => {
      const offset = EXPLODE[id]
      const anchor = anchors[id]
      const hide = id === 'gpu' && live.gpuIn < 0.5
      attr.setXYZ(i * 2, ...anchor)
      attr.setXYZ(i * 2 + 1, ...(hide ? anchor : ([anchor[0] + offset[0] * e, anchor[1] + offset[1] * e, anchor[2] + offset[2] * e] as Vec3)))
    })
    attr.needsUpdate = true
    lineMaterial.opacity = 0.45 * Math.min(e * 3, 1)
  })

  return <lineSegments geometry={geometry} material={lineMaterial} frustumCulled={false} />
}

const projected = new Vector3()

/** Separación entre la pieza y la columna de etiquetas, y entre etiquetas (px). */
const LABEL_REACH = 44
const LABEL_GAP = 6
interface Placed {
  id: PartId
  x: number
  y: number
  ly: number
  side: -1 | 1
  height: number
}

/**
 * Etiquetas de las piezas: un punto sobre la pieza, una raya fina y la etiqueta a un lado, en columna.
 * Las de la izquierda del PC van a la izquierda y las de la derecha, a la derecha; en cada columna
 * se ordenan de arriba abajo y se separan para que nunca se pisen.
 */
function projectLabels(camera: Camera, size: { width: number; height: number }, phase: Phase, anchors: Rig['anchors']) {
  const e = live.explode
  const toScreen = (id: PartId) => {
    const offset = EXPLODE[id]
    const anchor = anchors[id]
    projected.set(anchor[0] + offset[0] * e, anchor[1] + offset[1] * e, anchor[2] + offset[2] * e).project(camera)
    return { x: ((projected.x + 1) / 2) * size.width, y: ((1 - projected.y) / 2) * size.height, inFront: projected.z < 1 }
  }

  const builderOpen = useAppStore.getState().builderOpen
  const shown: Placed[] = []
  for (const [id, { root, analogy }] of labelElements) {
    const point = toScreen(id)
    const visible = point.inFront && !builderOpen && labelsShown(phase, partOrder.indexOf(id)) && (id !== 'gpu' || live.gpuIn > 0.5)
    root.dataset.visible = visible ? 'true' : 'false'
    analogy.style.display = phase.index === SCENE.despiece ? 'inline' : 'none'
    if (visible) shown.push({ id, x: point.x, y: point.y, ly: point.y, side: 1, height: root.offsetHeight || 24 })
    else {
      const el = labelElements.get(id)
      if (el) {
        el.line.style.opacity = '0'
        el.dot.style.opacity = '0'
      }
    }
  }

  if (shown.length) {
    const panel = document.getElementById('panel')
    const center = shown.reduce((sum, item) => sum + item.x, 0) / shown.length
    for (const item of shown) item.side = item.x < center ? -1 : 1
    for (const side of [-1, 1] as const) {
      const column = shown.filter((item) => item.side === side).sort((a, b) => a.y - b.y)
      if (!column.length) continue
      const edge = side < 0 ? Math.min(...column.map((item) => item.x)) - LABEL_REACH : Math.max(...column.map((item) => item.x)) + LABEL_REACH
      // Franja libre de la columna: el panel del texto de la escena (arriba a la derecha, o abajo en el móvil) no se tapa.
      const widest = Math.max(...column.map((item) => labelElements.get(item.id)!.root.offsetWidth || 120))
      const x = Math.min(Math.max(edge, side < 0 ? widest + 8 : 8), side < 0 ? size.width - 8 : size.width - widest - 8)
      const left = side < 0 ? x - widest : x
      let top = 64
      let floor = size.height - 24
      if (panel) {
        const rect = panel.getBoundingClientRect()
        if (rect.width > 0 && left < rect.right && left + widest > rect.left) {
          if (rect.top < size.height / 2) top = Math.max(top, rect.bottom + 8)
          else floor = Math.min(floor, rect.top - 8)
        }
      }
      // De arriba abajo, cada etiqueta baja lo justo para no pisar la anterior; luego se recoloca si se sale por abajo.
      let bottom = top
      for (const item of column) {
        item.ly = Math.max(item.y, bottom + item.height / 2)
        bottom = item.ly + item.height / 2 + LABEL_GAP
      }
      const overflow = bottom - floor
      if (overflow > 0) for (const item of column) item.ly = Math.max(item.ly - overflow, top + item.height / 2)
      for (const item of column) {
        const { root, line, dot } = labelElements.get(item.id)!
        root.style.left = `${x}px`
        root.style.top = `${item.ly}px`
        root.style.transform = side < 0 ? 'translate(-100%, -50%)' : 'translate(0, -50%)'
        line.setAttribute('x1', `${item.x}`)
        line.setAttribute('y1', `${item.y}`)
        line.setAttribute('x2', `${x}`)
        line.setAttribute('y2', `${item.ly}`)
        dot.setAttribute('cx', `${item.x}`)
        dot.setAttribute('cy', `${item.y}`)
        line.style.opacity = '1'
        dot.style.opacity = '1'
      }
    }
  }

  const hovered = useAppStore.getState().hoveredPart
  if (cardElement.current && hovered) {
    const point = toScreen(hovered)
    cardElement.current.style.left = `${point.x}px`
    cardElement.current.style.top = `${point.y}px`
  }
}

/** El PC que ha montado el visitante: caja, piezas interactivas, despiece y entrada o salida de la gráfica. */
export function PcModel() {
  const reducedMotion = useReducedMotion()
  // Mientras se prueba una pieza en el montador se ve el montaje provisional.
  const committed = useAppStore((state) => state.build)
  const preview = useAppStore((state) => state.previewBuild)
  const build = preview ?? committed
  const rig = useMemo(() => computeRig(build), [build])
  const previous = useRef(committed)

  // Al elegir una pieza en el montador, encaja en su sitio con un «clic».
  useEffect(() => {
    const before = previous.current
    previous.current = committed
    if (!useAppStore.getState().builderOpen) return
    const now = performance.now()
    for (const [id, changed] of CHANGED) if (changed(before, committed)) live.snapped[id] = now
  }, [committed])

  useEffect(() => {
    live.anchors = rig.anchors
    live.caseSize = { w: rig.case.w, h: rig.case.h, d: rig.case.d }
    live.psu = { spot: rig.psu.spot, center: rig.psu.center }
  }, [rig])
  const hasGpu = rig.gpu !== null
  const root = useRef<Group>(null)
  const gpuSlot = useRef<Group>(null)
  const cables = useRef<Group>(null)
  const gpuCable = useRef<Group>(null)
  const [highlight, setHighlight] = useState<PartId | null>(null)
  const roles = useMemo(() => partOrder.filter((id) => id !== 'placa' && (hasGpu || id !== 'gpu')), [hasGpu])

  useFrame((state, delta) => {
    const { progress, builderOpen, builderStep } = useAppStore.getState()
    const phase = phaseAt(progress, reducedMotion)
    live.explode = builderOpen ? 0 : explodeAmount(phase)
    // Dentro de la CPU, y en la escena del SSD si el disipador lo tapa, este se levanta un momento.
    const covered = CPU_SCENES.includes(phase.index) || (rig.ssdHidden && phase.index === SSD_SCENE)
    const aside = !builderOpen && covered ? 1 : 0
    if (reducedMotion) live.coolerAside = aside
    else easing.damp(live, 'coolerAside', aside, 0.35, Math.min(delta, 0.1))

    // Con gráfica dedicada, la tarjeta entra deslizándose en su ranura; sin ella, sale.
    const target = hasGpu ? 1 : 0
    if (reducedMotion) live.gpuIn = target
    else easing.damp(live, 'gpuIn', target, 0.3, Math.min(delta, 0.1))
    const g = live.gpuIn
    if (gpuSlot.current) {
      gpuSlot.current.visible = g > 0.01
      gpuSlot.current.position.set((1 - g) * 26, (1 - g) * 4, 0)
    }
    // Los cables llegan con la fuente.
    const wired = !builderOpen || builderStep >= STEP_OF.fuente
    if (cables.current) cables.current.visible = live.explode < 0.01 && wired
    if (gpuCable.current) gpuCable.current.visible = live.explode < 0.01 && g > 0.97 && wired

    // Portada: la torre se balancea despacio mientras la cámara la contempla.
    if (root.current) root.current.rotation.y = reducedMotion || builderOpen ? 0 : introWeight(phase) * 0.45 * Math.sin(simClock.time * 0.3)

    // En el montador se resalta la pieza del paso; en el recorrido, la que toca explicar.
    const next = builderOpen ? steps[builderStep].part : roleHighlight(phase, roles)
    if (next !== highlight) setHighlight(next)

    projectLabels(state.camera, state.size, phase, rig.anchors)
  })

  return (
    <RigContext.Provider value={rig}>
      <group ref={root}>
        <Case />
        <pointLight position={[2, 40, 2]} intensity={260} distance={90} decay={2} color="#e8f1ff" />
        <pointLight position={[4, 17, 6]} intensity={90} distance={50} decay={2} color="#ffe9d2" />

        <Interactive id="placa" highlighted={highlight === 'placa'}>
          <Motherboard />
        </Interactive>
        <Interactive id="cpu" highlighted={highlight === 'cpu'}>
          <Cpu />
        </Interactive>
        <Interactive id="disipador" highlighted={highlight === 'disipador'}>
          <Cooler />
        </Interactive>
        <Interactive id="ram" highlighted={highlight === 'ram'}>
          <Ram />
        </Interactive>
        <Interactive id="ssd" highlighted={highlight === 'ssd'}>
          <Ssd />
        </Interactive>
        <Interactive id="fuente" highlighted={highlight === 'fuente'}>
          <Psu />
        </Interactive>
        <Interactive id="gpu" highlighted={highlight === 'gpu'}>
          <group ref={gpuSlot} visible={false}>
            <Gpu />
          </group>
        </Interactive>
        <Interactive id="ventiladores" highlighted={highlight === 'ventiladores'}>
          <CaseFans />
        </Interactive>

        <group ref={cables}>
          <MainboardCables />
        </group>
        <group ref={gpuCable} visible={false}>
          <GpuCable />
        </group>
        <ExplodeLines />
        <Desk />
        <Flows />
        <Heat />
      </group>
      {/* Fuera del grupo de la torre: va pegada a la cámara. */}
      <SceneLens />
    </RigContext.Provider>
  )
}
