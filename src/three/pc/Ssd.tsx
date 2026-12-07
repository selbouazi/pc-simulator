import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import type { Ssd as SsdData } from '../../catalog/types.ts'
import type { Vec3 } from '../../types'
import { ON_BOARD } from './dims'
import { mat } from './materials'
import { BoardBox } from './primitives'
import { useRig } from './rigContext'
import { createLabel } from './textures'

const M2_H = 0.55
const M2_WIDTH = 2.2
const gb = (value: number) => (value >= 1000 ? `${value / 1000} TB` : `${value} GB`)

function useSsdLabel(ssd: SsdData) {
  return useMemo(
    () =>
      new MeshStandardMaterial({
        map: createLabel(
          [`${ssd.name.replace(/^(Samsung|Crucial|Kingston|WD|Western Digital) /, '')} ${gb(ssd.capacity)}`, ssd.interface === 'SATA' ? 'SATA III · 2,5"' : `M.2 2280 · PCIe ${ssd.pcieGen}.0 x4`, `${ssd.read.toLocaleString('es-ES')} MB/s`],
          { width: 640, height: 176 },
        ),
        roughness: 0.6,
      }),
    [ssd],
  )
}

/** SSD NVMe M.2 2280: controlador, dos chips NAND, DRAM caché, pegatina y, si lo trae, disipador. */
function M2Drive({ ssd, slot }: { ssd: SsdData; slot: number }) {
  const { bp, board } = useRig()
  const label = useSsdLabel(ssd)
  const m = board.m2[slot]
  const h0 = M2_H
  const h1 = M2_H + 0.08
  const v0 = m.v - M2_WIDTH / 2
  const v1 = m.v + M2_WIDTH / 2
  return (
    <group>
      <BoardBox u={[m.u0, m.u1]} v={[v0, v1]} h={[h0, h1]} material={mat.pcbBlack} />
      <BoardBox u={[m.u1 - 0.4, m.u1 + 0.3]} v={[v0 + 0.1, v1 - 0.1]} h={[h0 - 0.01, h1 + 0.01]} material={mat.gold} cast={false} />
      <BoardBox u={[m.u1 - 2.2, m.u1 - 0.8]} v={[v0 + 0.4, v1 - 0.4]} h={[h1, h1 + 0.12]} material={mat.chip} />
      <BoardBox u={[m.u1 - 3.3, m.u1 - 2.5]} v={[v0 + 0.5, v1 - 0.5]} h={[h1, h1 + 0.1]} material={mat.chip} />
      {[m.u0 + 0.8, m.u0 + 2.8].map((u) => (
        <BoardBox key={u} u={[u, u + 1.6]} v={[v0 + 0.3, v1 - 0.3]} h={[h1, h1 + 0.12]} material={mat.chip} />
      ))}
      {ssd.heatsink ? (
        <BoardBox u={[m.u0 + 0.2, m.u1 - 0.2]} v={[v0 - 0.05, v1 + 0.05]} h={[h1 + 0.14, h1 + 0.75]} material={mat.aluminumDark} />
      ) : (
        <mesh position={bp((m.u0 + m.u1) / 2 - 0.4, m.v, h1 + 0.14)} quaternion={ON_BOARD} material={label}>
          <planeGeometry args={[m.u1 - m.u0 - 1.4, M2_WIDTH - 0.2]} />
        </mesh>
      )}
    </group>
  )
}

/** SSD SATA de 2,5": carcasa metálica tumbada, con la pegatina hacia arriba. */
function SataDrive({ ssd, position }: { ssd: SsdData; position: Vec3 }) {
  const label = useSsdLabel(ssd)
  return (
    <group position={position}>
      <mesh material={mat.brushed} castShadow receiveShadow>
        <boxGeometry args={[7, 0.7, 10]} />
      </mesh>
      <mesh position-y={0.36} rotation={[-Math.PI / 2, 0, Math.PI / 2]} material={label}>
        <planeGeometry args={[8.4, 5.6]} />
      </mesh>
      <mesh position={[0, 0, -5.05]} material={mat.slot}>
        <boxGeometry args={[4.5, 0.4, 0.15]} />
      </mesh>
    </group>
  )
}

/** Todos los discos del montaje: los NVMe en los M.2 de la placa y los SATA sobre la cubierta de la fuente. */
export function Ssd() {
  const { ssd } = useRig()
  return (
    <group>
      {ssd.m2.map(({ ssd: drive, slot }) => (
        <M2Drive key={`${drive.id}-${slot}`} ssd={drive} slot={slot} />
      ))}
      {ssd.sata.map(({ ssd: drive, position }, i) => (
        <SataDrive key={`${drive.id}-${i}`} ssd={drive} position={position} />
      ))}
    </group>
  )
}
