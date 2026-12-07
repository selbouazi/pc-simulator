import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { BOARD_THICKNESS as T } from './boardLayout'
import { ON_BOARD } from './dims'
import { mat } from './materials'
import { BoardBox } from './primitives'
import { CPU_SPOT as CPU, CPU_TOP } from './rig'
import { useRig } from './rigContext'
import { createLabel } from './textures'

/** Procesador: sustrato verde con condensadores y difusor de calor (IHS) niquelado con su grabado. */
export function Cpu() {
  const { bp, parts } = useRig()
  const cpu = parts.cpu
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
  return (
    <group>
      <BoardBox u={[CPU.u - 1.9, CPU.u + 1.9]} v={[CPU.v - 2.25, CPU.v + 2.25]} h={[T + 0.32, T + 0.44]} material={mat.substrate} />
      {/* Condensadores del sustrato */}
      {[-1.6, 1.6].map((du) => (
        <BoardBox key={du} u={[CPU.u + du - 0.12, CPU.u + du + 0.12]} v={[CPU.v - 1.2, CPU.v + 1.2]} h={[T + 0.44, T + 0.48]} material={mat.gold} cast={false} />
      ))}
      <BoardBox u={[CPU.u - CPU.ihsU / 2 + 0.25, CPU.u + CPU.ihsU / 2 - 0.25]} v={[CPU.v - CPU.ihsV / 2 + 0.1, CPU.v + CPU.ihsV / 2 - 0.1]} h={[T + 0.44, CPU_TOP]} material={mat.nickel} />
      <mesh position={bp(CPU.u, CPU.v, CPU_TOP + 0.002)} quaternion={ON_BOARD} material={engraving}>
        <planeGeometry args={[CPU.ihsU - 0.8, CPU.ihsV - 0.6]} />
      </mesh>
    </group>
  )
}
