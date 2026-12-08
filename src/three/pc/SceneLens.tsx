import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace, Vector3, type Mesh, type PerspectiveCamera } from 'three'
import { scenes } from '../../data/scenes'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useAppStore } from '../../store/useAppStore'
import { simClock } from '../simClock'
import { phaseAt } from './choreography'
import { drawGpuLens, GPU_LENS } from './gpuDiagram'
import { drawHeatLens, HEAT_LENS } from './heatDiagram'
import { drawMemoryLens, LENS } from './memoryDiagram'
import { airflow, heat } from './thermal'
import { drawTransistorLens, gateOn, TRANSISTOR_LENS } from './transistorDiagram'
import type { Rig } from './rig'
import { useRig } from './rigContext'

type Mode = 'ram' | 'ssd' | 'gpu' | 'calor' | 'transistor'

/**
 * Cómo es la lupa de cada escena: tamaño del lienzo, parte del alto de la vista que ocupa
 * y dónde va (a la izquierda, a toda altura, o abajo a la izquierda para dejar ver la torre y el monitor).
 */
const LAYOUT: Record<Mode, { canvas: { w: number; h: number }; height: number; place: 'left' | 'bottom-left' }> = {
  ram: { canvas: LENS, height: 0.72, place: 'left' },
  ssd: { canvas: LENS, height: 0.72, place: 'left' },
  gpu: { canvas: GPU_LENS, height: 0.4, place: 'bottom-left' },
  calor: { canvas: HEAT_LENS, height: 0.4, place: 'bottom-left' },
  transistor: { canvas: TRANSISTOR_LENS, height: 0.72, place: 'left' },
}
const LENS_SCENES: Record<string, Mode> = { ram: 'ram', ssd: 'ssd', grafica: 'gpu', calor: 'calor', transistor: 'transistor' }
/** Distancia a la cámara a la que flota la lupa. */
const DEPTH = 6
/** Hueco (en fracción del alto de la vista) que se deja a la izquierda para la lista de escenas. */
const MARGIN = 0.09

function createLens(size: { w: number; h: number }) {
  const canvas = document.createElement('canvas')
  canvas.width = size.w
  canvas.height = size.h
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return new MeshBasicMaterial({ map, toneMapped: false, transparent: true, opacity: 0, depthTest: false, depthWrite: false })
}

/** Dibuja la lupa de la escena. `gate` es la tensión de la puerta del transistor, suavizada. */
function refreshLens(material: MeshBasicMaterial, mode: Mode, parts: Rig['parts'], time: number, gate: number) {
  const map = material.map as CanvasTexture
  const ctx = (map.image as HTMLCanvasElement).getContext('2d')
  if (!ctx) return
  if (mode === 'gpu') drawGpuLens(ctx, parts.cpu, parts.gpu, time)
  else if (mode === 'calor') drawHeatLens(ctx, parts, { ...heat, boost: airflow.boost }, airflow.time * 5)
  else if (mode === 'transistor') drawTransistorLens(ctx, time, gate)
  else if (mode === 'ram') drawMemoryLens(ctx, 'ram', parts.ram, time)
  else if (parts.ssds[0]) drawMemoryLens(ctx, 'ssd', parts.ssds[0], time)
  map.needsUpdate = true
}

function setOpacity(material: MeshBasicMaterial, opacity: number) {
  material.opacity = opacity
}

const forward = new Vector3()
const right = new Vector3()
const up = new Vector3()

/**
 * Lupa de algunas escenas (RAM, SSD y gráfica): un panel pegado a la cámara mientras dura la escena,
 * con lo que pasa dentro de la pieza.
 */
export function SceneLens() {
  const { parts } = useRig()
  const reducedMotion = useReducedMotion()
  const mesh = useRef<Mesh>(null)
  const shown = useRef({ value: 0 })
  const lastMode = useRef<Mode>('ram')
  const drawn = useRef('')
  const materials = useMemo(
    () => ({ ram: createLens(LENS), ssd: createLens(LENS), gpu: createLens(GPU_LENS), calor: createLens(HEAT_LENS), transistor: createLens(TRANSISTOR_LENS) }),
    [],
  )
  const gate = useRef(0)
  useEffect(
    () => () => {
      for (const material of Object.values(materials)) {
        material.map?.dispose()
        material.dispose()
      }
    },
    [materials],
  )

  useFrame(({ camera, size }, delta) => {
    const { progress, builderOpen } = useAppStore.getState()
    const phase = phaseAt(progress, reducedMotion)
    const mode = builderOpen ? undefined : LENS_SCENES[scenes[phase.index].id]
    if (mode) lastMode.current = mode
    // Aparece con la escena asentada y se va en cuanto empieza la transición a la siguiente.
    const target = mode && phase.transition < 0.15 ? 1 : 0
    if (reducedMotion) shown.current.value = target
    else easing.damp(shown.current, 'value', target, 0.25, Math.min(delta, 0.1))
    const o = shown.current.value
    const m = mesh.current
    if (!m) return
    m.visible = o > 0.01
    if (!m.visible) return

    const current = lastMode.current
    if (current === 'ssd' && !parts.ssds[0]) {
      m.visible = false
      return
    }
    const material = materials[current]
    const layout = LAYOUT[current]
    const time = simClock.time
    // La tensión de la puerta sube y baja en un instante, pero el canal se ve aparecer.
    gate.current += ((gateOn(time) ? 1 : 0) - gate.current) * Math.min(delta * 6, 1)
    const key = `${current}|${parts.cpu.id}|${parts.ram.id}|${parts.ssds[0]?.id}|${parts.gpu?.id}|${Math.floor(time * 24)}`
    if (key !== drawn.current) {
      drawn.current = key
      refreshLens(material, current, parts, time, gate.current)
    }
    m.material = material
    setOpacity(material, o)

    // Pegada a la cámara, del tamaño que toque según el campo de visión.
    const cam = camera as PerspectiveCamera
    const viewH = 2 * DEPTH * Math.tan(((cam.fov ?? 40) * Math.PI) / 360)
    const viewW = viewH * (size.width / size.height)
    const ratio = layout.canvas.w / layout.canvas.h
    // En una pantalla estrecha (móvil en vertical) la lupa va arriba, a lo ancho, encima de la tarjeta de texto.
    const narrow = viewW < viewH * 0.9
    const h = narrow ? Math.min((viewW * 0.94) / ratio, viewH * 0.47) : viewH * layout.height
    const w = h * ratio
    m.scale.set(w, h, 1)
    cam.getWorldDirection(forward)
    right.setFromMatrixColumn(cam.matrixWorld, 0)
    up.setFromMatrixColumn(cam.matrixWorld, 1)
    const x = narrow ? 0 : -viewW / 2 + viewH * MARGIN + w / 2
    const base = narrow ? viewH / 2 - viewH * 0.215 - h / 2 : layout.place === 'left' ? -viewH * 0.04 : -viewH / 2 + viewH * 0.06 + h / 2
    const y = base + (1 - o) * -viewH * 0.03
    m.position.copy(cam.position).addScaledVector(forward, DEPTH).addScaledVector(right, x).addScaledVector(up, y)
    m.quaternion.copy(cam.quaternion)
  })

  return (
    <mesh ref={mesh} material={materials.ram} visible={false} renderOrder={10} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  )
}
