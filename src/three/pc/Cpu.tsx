import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, MeshBasicMaterial, MeshStandardMaterial, SRGBColorSpace, Vector3, type Group, type Mesh } from 'three'
import type { Cpu as CpuSpec } from '../../catalog/types.ts'
import { scenes } from '../../data/scenes'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useAppStore } from '../../store/useAppStore'
import { simClock } from '../simClock'
import { BOARD_THICKNESS as T } from './boardLayout'
import { phaseAt, smooth } from './choreography'
import { DIAGRAM, drawCpuDiagram, type DiagramMode } from './cpuDiagram'
import { ON_BOARD } from './dims'
import { mat } from './materials'
import { BoardBox } from './primitives'
import { CPU_SPOT as CPU, CPU_TOP } from './rig'
import { useRig } from './rigContext'
import { createLabel } from './textures'

/** Escenas en las que la tapa se aparta para ver el chip por dentro. */
const OPEN_SCENES: Record<string, DiagramMode> = { cpu: 'chip', nucleo: 'nucleo', transistor: 'chip' }
/** Hacia dónde se aparta la tapa: sube por la placa y se separa de ella. */
const LID = { dv: 5.5, dh: 2.5 }
/** Tamaño del esquema del chip sobre el sustrato (misma proporción que el lienzo). */
const DIE = { u: 3.5, v: 3.5 * (DIAGRAM.h / DIAGRAM.w) }

function createDiagram() {
  const canvas = document.createElement('canvas')
  canvas.width = DIAGRAM.w
  canvas.height = DIAGRAM.h
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return new MeshBasicMaterial({ map, toneMapped: false, transparent: true, opacity: 0, depthWrite: false })
}

function refreshDiagram(material: MeshBasicMaterial, mode: DiagramMode, cpu: CpuSpec, time: number) {
  const map = material.map as CanvasTexture
  const ctx = (map.image as HTMLCanvasElement).getContext('2d')
  if (!ctx) return
  drawCpuDiagram(ctx, mode, cpu, time)
  map.needsUpdate = true
}

function setOpacity(material: MeshBasicMaterial, opacity: number) {
  material.opacity = opacity
}

/**
 * Procesador: sustrato verde con condensadores y difusor de calor (IHS) niquelado con su grabado.
 * En las escenas de la CPU y del núcleo la tapa se aparta y debajo se ve el esquema del chip.
 */
export function Cpu() {
  const { bp, parts } = useRig()
  const cpu = parts.cpu
  const reducedMotion = useReducedMotion()
  const lid = useRef<Group>(null)
  const die = useRef<Mesh>(null)
  const open = useRef({ value: 0 })
  const drawn = useRef('')
  // Al cerrarse sigue enseñando lo último que dibujó mientras se desvanece.
  const lastMode = useRef<DiagramMode>('chip')

  const engraving = useMemo(() => {
    const model = cpu.name.replace(/^(Intel|AMD) /, '').replace('Core Ultra', 'ULTRA').toUpperCase()
    return new MeshStandardMaterial({
      map: createLabel([model, `${cpu.socket} · ${cpu.cores}C/${cpu.threads}T`, `${cpu.tdp} W`], {
        bg: '#c9cdd2',
        fg: '#3a3f46',
        accent: '#c9cdd2',
        width: 256,
        height: 256,
      }),
      metalness: 0.9,
      roughness: 0.25,
    })
  }, [cpu])

  const diagram = useMemo(() => createDiagram(), [])
  useEffect(
    () => () => {
      diagram.map?.dispose()
      diagram.dispose()
    },
    [diagram],
  )

  const shift = useMemo(() => {
    const from = new Vector3(...bp(CPU.u, CPU.v, CPU_TOP))
    return new Vector3(...bp(CPU.u, CPU.v + LID.dv, CPU_TOP + LID.dh)).sub(from)
  }, [bp])

  useFrame((_, delta) => {
    const { progress, builderOpen } = useAppStore.getState()
    const phase = phaseAt(progress, reducedMotion)
    const id = scenes[phase.index].id
    const mode = builderOpen ? undefined : OPEN_SCENES[id]
    if (mode) lastMode.current = mode
    const target = mode ? 1 : 0
    if (reducedMotion) open.current.value = target
    else easing.damp(open.current, 'value', target, 0.3, Math.min(delta, 0.1))
    const o = open.current.value
    lid.current?.position.copy(shift).multiplyScalar(smooth(Math.min(o, 1)))
    const visible = o > 0.01
    if (die.current) die.current.visible = visible
    if (!visible) return
    setOpacity(diagram, smooth(Math.min(o * 1.4, 1)))
    const time = simClock.time
    const key = `${lastMode.current}|${cpu.id}|${Math.floor(time * 20)}`
    if (key !== drawn.current) {
      drawn.current = key
      refreshDiagram(diagram, lastMode.current, cpu, time)
    }
  })

  return (
    <group>
      <BoardBox u={[CPU.u - 1.9, CPU.u + 1.9]} v={[CPU.v - 2.25, CPU.v + 2.25]} h={[T + 0.32, T + 0.44]} material={mat.substrate} />
      {/* Condensadores del sustrato */}
      {[-1.6, 1.6].map((du) => (
        <BoardBox key={du} u={[CPU.u + du - 0.12, CPU.u + du + 0.12]} v={[CPU.v - 1.2, CPU.v + 1.2]} h={[T + 0.44, T + 0.48]} material={mat.gold} cast={false} />
      ))}
      {/* Esquema del chip (núcleos, hilos y caché), oculto mientras la tapa está puesta */}
      <mesh ref={die} position={bp(CPU.u, CPU.v, T + 0.5)} quaternion={ON_BOARD} material={diagram} visible={false} renderOrder={2}>
        <planeGeometry args={[DIE.u, DIE.v]} />
      </mesh>
      <group ref={lid}>
        <BoardBox u={[CPU.u - CPU.ihsU / 2 + 0.25, CPU.u + CPU.ihsU / 2 - 0.25]} v={[CPU.v - CPU.ihsV / 2 + 0.1, CPU.v + CPU.ihsV / 2 - 0.1]} h={[T + 0.44, CPU_TOP]} material={mat.nickel} />
        <mesh position={bp(CPU.u, CPU.v, CPU_TOP + 0.002)} quaternion={ON_BOARD} material={engraving}>
          <planeGeometry args={[CPU.ihsU - 0.8, CPU.ihsV - 0.6]} />
        </mesh>
      </group>
    </group>
  )
}
