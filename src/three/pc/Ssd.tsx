import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { M2, ON_BOARD, bp } from './dims'
import { mat } from './materials'
import { BoardBox } from './primitives'
import { createLabel } from './textures'

/** SSD NVMe M.2 2280: controlador, dos chips NAND, DRAM caché y pegatina. */
export function Ssd() {
  const label = useMemo(
    () => new MeshStandardMaterial({ map: createLabel(['NVMe SSD 1 TB', 'M.2 2280 · PCIe 4.0 x4', '7.000 MB/s'], { width: 640, height: 176 }), roughness: 0.6 }),
    [],
  )
  const h0 = M2.h
  const h1 = M2.h + 0.08
  const v0 = M2.v - M2.width / 2
  const v1 = M2.v + M2.width / 2
  return (
    <group>
      <BoardBox u={[M2.u0, M2.u1]} v={[v0, v1]} h={[h0, h1]} material={mat.pcbBlack} />
      <BoardBox u={[M2.u1 - 0.4, M2.u1 + 0.3]} v={[v0 + 0.1, v1 - 0.1]} h={[h0 - 0.01, h1 + 0.01]} material={mat.gold} cast={false} />
      {/* Controlador, caché y NAND bajo la pegatina */}
      <BoardBox u={[M2.u1 - 2.2, M2.u1 - 0.8]} v={[v0 + 0.4, v1 - 0.4]} h={[h1, h1 + 0.12]} material={mat.chip} />
      <BoardBox u={[M2.u1 - 3.3, M2.u1 - 2.5]} v={[v0 + 0.5, v1 - 0.5]} h={[h1, h1 + 0.1]} material={mat.chip} />
      {[M2.u0 + 0.8, M2.u0 + 2.8].map((u) => (
        <BoardBox key={u} u={[u, u + 1.6]} v={[v0 + 0.3, v1 - 0.3]} h={[h1, h1 + 0.12]} material={mat.chip} />
      ))}
      <mesh position={bp((M2.u0 + M2.u1) / 2 - 0.4, M2.v, h1 + 0.14)} quaternion={ON_BOARD} material={label}>
        <planeGeometry args={[M2.u1 - M2.u0 - 1.4, M2.width - 0.2]} />
      </mesh>
    </group>
  )
}
