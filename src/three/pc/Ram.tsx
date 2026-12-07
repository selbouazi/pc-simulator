import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { ledMaterial, mat } from './materials'
import { BoardBox } from './primitives'
import { RAM_BOTTOM as BOTTOM } from './rig'
import { useRig } from './rigContext'
import { createLabel } from './textures'

const LENGTH = 13.3
const strip = ledMaterial('#7dd3fc', 1.8)

/** Módulos de memoria del kit elegido: cuántos, en qué ranuras, su altura y su pegatina. Los altos llevan luz. */
export function Ram() {
  const { bp, ram: layout, board, parts } = useRig()
  const ram = parts.ram
  const label = useMemo(
    () =>
      new MeshStandardMaterial({
        map: createLabel([`${ram.type} · ${ram.capacity / ram.modules} GB`, `${ram.speed} MT/s · CL${ram.cl}`, ram.profile === 'JEDEC' ? 'JEDEC' : ram.profile], {
          bg: '#1a1d21',
          accent: '#22d3ee',
          width: 640,
          height: 128,
        }),
        metalness: 0.3,
        roughness: 0.5,
      }),
    [ram],
  )
  const top = BOTTOM + layout.height
  const v0 = board.ramV - LENGTH / 2
  const v1 = board.ramV + LENGTH / 2
  const lit = ram.height >= 40

  return (
    <group>
      {layout.sticks.map((u) => (
        <group key={u}>
          <BoardBox u={[u - 0.05, u + 0.05]} v={[v0, v1]} h={[BOTTOM, top - 0.4]} material={mat.pcbGreen} />
          <BoardBox u={[u - 0.055, u + 0.055]} v={[v0 + 0.3, v1 - 0.3]} h={[BOTTOM, BOTTOM + 0.3]} material={mat.gold} cast={false} />
          {/* Disipador a ambos lados */}
          {[-1, 1].map((side) => (
            <BoardBox key={side} u={side < 0 ? [u - 0.17, u - 0.07] : [u + 0.07, u + 0.17]} v={[v0 + 0.15, v1 - 0.15]} h={[BOTTOM + 0.45, top - 0.15]} material={mat.brushed} />
          ))}
          <BoardBox u={[u - 0.17, u + 0.17]} v={[v0 + 0.15, v1 - 0.15]} h={[top - 0.15, top]} material={lit ? strip : mat.aluminumDark} />
          {[-1, 1].map((side) => (
            <mesh key={side} position={bp(u + side * 0.172, board.ramV, BOTTOM + Math.min(2.1, layout.height * 0.5))} rotation={[0, side < 0 ? Math.PI : 0, Math.PI / 2]} material={label}>
              <planeGeometry args={[LENGTH * 0.62, Math.min(1.25, layout.height * 0.35)]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
