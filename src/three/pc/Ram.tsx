import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { useAppStore } from '../../store/useAppStore'
import { BOARD, RAM, bp } from './dims'
import { ledMaterial, mat } from './materials'
import { BoardBox } from './primitives'
import { createLabel } from './textures'

const BOTTOM = BOARD.thickness + 0.35

/** Dos módulos DDR5 con disipador de aluminio y tira de luz. La capacidad cambia con el PC. */
export function Ram() {
  const pc = useAppStore((state) => state.pc)
  const label = useMemo(
    () =>
      new MeshStandardMaterial({
        map: createLabel([pc === 'A' ? 'DDR5 · 8 GB' : 'DDR5 · 16 GB', '5600 MT/s · CL36', pc === 'A' ? '1Rx16 · 1.1 V' : '2Rx8 · 1.1 V'], { bg: '#1a1d21', accent: '#22d3ee', width: 640, height: 128 }),
        metalness: 0.3,
        roughness: 0.5,
      }),
    [pc],
  )
  const strip = useMemo(() => ledMaterial('#7dd3fc', 1.8), [])
  const top = BOTTOM + RAM.height
  const v0 = RAM.v - RAM.length / 2
  const v1 = RAM.v + RAM.length / 2

  return (
    <group>
      {RAM.sticks.map((u) => (
        <group key={u}>
          <BoardBox u={[u - 0.05, u + 0.05]} v={[v0, v1]} h={[BOTTOM, top - 0.4]} material={mat.pcbGreen} />
          <BoardBox u={[u - 0.055, u + 0.055]} v={[v0 + 0.3, v1 - 0.3]} h={[BOTTOM, BOTTOM + 0.3]} material={mat.gold} cast={false} />
          {/* Disipador a ambos lados */}
          {[-1, 1].map((side) => (
            <BoardBox key={side} u={side < 0 ? [u - 0.17, u - 0.07] : [u + 0.07, u + 0.17]} v={[v0 + 0.15, v1 - 0.15]} h={[BOTTOM + 0.45, top - 0.15]} material={mat.brushed} />
          ))}
          <BoardBox u={[u - 0.17, u + 0.17]} v={[v0 + 0.15, v1 - 0.15]} h={[top - 0.15, top]} material={strip} />
          {[-1, 1].map((side) => (
            <mesh key={side} position={bp(u + side * 0.172, RAM.v, BOTTOM + 2.1)} rotation={[0, side < 0 ? Math.PI : 0, Math.PI / 2]} material={label}>
              <planeGeometry args={[RAM.length * 0.62, 1.25]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
