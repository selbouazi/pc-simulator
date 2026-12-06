import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { useAppStore } from '../../store/useAppStore'
import { PSU } from './dims'
import { mat } from './materials'
import { createLabel, createMeshAlpha } from './textures'

const W = PSU.x1 - PSU.x0
const H = PSU.y1 - PSU.y0
const D = PSU.z1 - PSU.z0
const XC = (PSU.x0 + PSU.x1) / 2
const YC = (PSU.y0 + PSU.y1) / 2
const ZC = (PSU.z0 + PSU.z1) / 2

/** Fuente ATX: carcasa de acero, rejilla trasera, conector de red, interruptor y conectores modulares. */
export function Psu() {
  const pc = useAppStore((state) => state.pc)
  const label = useMemo(
    () =>
      new MeshStandardMaterial({
        map: createLabel(pc === 'A' ? ['350 W', 'ATX 3.0 · 80 PLUS Bronze', '12 V · 5 V · 3,3 V'] : ['650 W', 'ATX 3.0 · 80 PLUS Gold', '12 V · 5 V · 3,3 V · PCIe 8 pines'], {
          accent: '#ef4444',
          width: 640,
          height: 288,
        }),
        roughness: 0.55,
      }),
    [pc],
  )
  const grille = useMemo(() => {
    const alpha = createMeshAlpha(28)
    return new MeshStandardMaterial({ color: '#2a2d31', metalness: 0.7, roughness: 0.4, alphaMap: alpha, alphaTest: 0.5 })
  }, [])

  return (
    <group>
      <mesh position={[XC, YC, ZC]} material={mat.steel} castShadow receiveShadow>
        <boxGeometry args={[W, H, D]} />
      </mesh>
      <mesh position={[PSU.x1 + 0.01, YC, ZC + 1]} rotation-y={Math.PI / 2} material={label}>
        <planeGeometry args={[9, 4]} />
      </mesh>

      {/* Trasera: rejilla, toma de red e interruptor */}
      <mesh position={[XC - 2.5, YC, PSU.z0 - 0.02]} rotation-y={Math.PI} material={grille}>
        <planeGeometry args={[8, H - 1.2]} />
      </mesh>
      <mesh position={[PSU.x1 - 2.8, YC + 1.4, PSU.z0 - 0.15]} material={mat.plastic}>
        <boxGeometry args={[2.6, 1.8, 0.3]} />
      </mesh>
      <mesh position={[PSU.x1 - 2.8, YC - 1.6, PSU.z0 - 0.15]} material={mat.plastic}>
        <boxGeometry args={[1.4, 1.2, 0.3]} />
      </mesh>

      {/* Frontal modular: conectores de 24, 8 y 6 pines */}
      {[
        [PSU.x0 + 2.5, YC + 1.8, 2.8, 1.3],
        [PSU.x0 + 6.2, YC + 1.8, 2, 1.1],
        [PSU.x0 + 9.4, YC + 1.8, 2, 1.1],
        [PSU.x0 + 2.5, YC - 1, 2, 1.1],
        [PSU.x0 + 6.2, YC - 1, 2, 1.1],
      ].map(([x, y, w, h]) => (
        <mesh key={`${x}${y}`} position={[x, y, PSU.z1 + 0.15]} material={mat.slot}>
          <boxGeometry args={[w, h, 0.3]} />
        </mesh>
      ))}
    </group>
  )
}
