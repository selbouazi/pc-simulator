import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace, Vector3, type Mesh, type PerspectiveCamera } from 'three'
import type { RamKit, Ssd } from '../../catalog/types.ts'
import { scenes } from '../../data/scenes'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useAppStore } from '../../store/useAppStore'
import { simClock } from '../simClock'
import { phaseAt } from './choreography'
import { drawMemoryLens, LENS, type LensMode } from './memoryDiagram'
import { useRig } from './rigContext'

/** Escenas con lupa. */
const LENS_SCENES: Record<string, LensMode> = { ram: 'ram', ssd: 'ssd' }
/** Distancia a la cámara a la que flota la lupa y parte del alto de la vista que ocupa. */
const DEPTH = 6
const HEIGHT = 0.72
/** Hueco (en fracción del alto de la vista) que se deja a la izquierda para la lista de escenas. */
const MARGIN = 0.09

function createLens() {
  const canvas = document.createElement('canvas')
  canvas.width = LENS.w
  canvas.height = LENS.h
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return new MeshBasicMaterial({ map, toneMapped: false, transparent: true, opacity: 0, depthTest: false, depthWrite: false })
}

function refreshLens(material: MeshBasicMaterial, mode: LensMode, part: RamKit | Ssd, time: number) {
  const map = material.map as CanvasTexture
  const ctx = (map.image as HTMLCanvasElement).getContext('2d')
  if (!ctx) return
  drawMemoryLens(ctx, mode, part, time)
  map.needsUpdate = true
}

function setOpacity(material: MeshBasicMaterial, opacity: number) {
  material.opacity = opacity
}

const forward = new Vector3()
const right = new Vector3()
const up = new Vector3()

/**
 * Lupa de la RAM y del SSD: un panel que flota a la izquierda de la vista mientras dura la escena,
 * con lo que pasa dentro de la pieza (celdas, refresco, reparto entre chips, carrera con un disco duro).
 */
export function MemoryLens() {
  const { parts } = useRig()
  const reducedMotion = useReducedMotion()
  const mesh = useRef<Mesh>(null)
  const shown = useRef({ value: 0 })
  const lastMode = useRef<LensMode>('ram')
  const drawn = useRef('')
  const material = useMemo(() => createLens(), [])
  useEffect(
    () => () => {
      material.map?.dispose()
      material.dispose()
    },
    [material],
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

    const part = lastMode.current === 'ram' ? parts.ram : parts.ssds[0]
    if (!part) {
      m.visible = false
      return
    }
    setOpacity(material, o)

    // Pegada a la cámara: a la izquierda de la vista, del tamaño que toque según el campo de visión.
    const cam = camera as PerspectiveCamera
    const viewH = 2 * DEPTH * Math.tan(((cam.fov ?? 40) * Math.PI) / 360)
    const viewW = viewH * (size.width / size.height)
    const h = viewH * HEIGHT
    const w = h * (LENS.w / LENS.h)
    m.scale.set(w, h, 1)
    cam.getWorldDirection(forward)
    right.setFromMatrixColumn(cam.matrixWorld, 0)
    up.setFromMatrixColumn(cam.matrixWorld, 1)
    const x = -viewW / 2 + viewH * MARGIN + w / 2
    const y = -viewH * 0.04 + (1 - o) * -viewH * 0.03
    m.position.copy(cam.position).addScaledVector(forward, DEPTH).addScaledVector(right, x).addScaledVector(up, y)
    m.quaternion.copy(cam.quaternion)

    const time = simClock.time
    const key = `${lastMode.current}|${part.id}|${Math.floor(time * 24)}`
    if (key !== drawn.current) {
      drawn.current = key
      refreshLens(material, lastMode.current, part, time)
    }
  })

  return (
    <mesh ref={mesh} material={material} visible={false} renderOrder={10} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  )
}
