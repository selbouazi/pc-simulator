import { useMemo } from 'react'
import { ExtrudeGeometry, MeshStandardMaterial, Path, Shape } from 'three'
import { ON_GPU } from './dims'
import { ledMaterial, mat } from './materials'
import { Fan } from './primitives'
import type { GpuShape } from './rig'
import { useRig } from './rigContext'
import { Scatter, type ScatterItem } from './Scatter'
import { createLabel } from './textures'

const shroudMaterial = new MeshStandardMaterial({ color: '#1a1d21', metalness: 0.35, roughness: 0.5 })
const edgeLed = ledMaterial('#f59e0b', 2.2)

/** Cubierta inferior de plástico con un hueco por ventilador (en el plano local XY). */
function shroudGeometry(g: GpuShape) {
  const length = g.u1 - g.u0
  const center = (g.u0 + g.u1) / 2
  const w = length / 2
  const h = (g.ht - g.hb) / 2
  const c = Math.min(1.2, h * 0.3)
  const shape = new Shape()
  shape.moveTo(-w + c, -h)
  shape.lineTo(w - c, -h)
  shape.lineTo(w, -h + c)
  shape.lineTo(w, h - c)
  shape.lineTo(w - c, h)
  shape.lineTo(-w + c, h)
  shape.lineTo(-w, h - c)
  shape.lineTo(-w, -h + c)
  shape.closePath()
  for (const u of g.fanU) {
    const hole = new Path()
    hole.absarc(u - center, 0, g.fanSize * 0.49, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }
  return new ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 64 })
}

/**
 * Tarjeta gráfica de cualquier tamaño: largo, grosor en ranuras, número de ventiladores
 * y conectores de alimentación salen de la ficha del catálogo.
 */
export function Gpu() {
  const rig = useRig()
  const g = rig.gpu
  const gpu = rig.parts.gpu
  const { bp, boardX } = rig

  const shroud = useMemo(() => (g ? shroudGeometry(g) : null), [g])
  const edgeLabel = useMemo(
    () =>
      gpu &&
      new MeshStandardMaterial({
        map: createLabel([gpu.name.replace(/^(NVIDIA|AMD) /, '').toUpperCase(), `${gpu.vram} GB ${gpu.vramType} · PCIe ${gpu.pcie.gen}.0 x${gpu.pcie.lanes}`], {
          bg: '#121417',
          accent: '#f59e0b',
          width: 768,
          height: 128,
        }),
        roughness: 0.5,
      }),
    [gpu],
  )
  const fins = useMemo<ScatterItem[]>(() => {
    if (!g) return []
    const length = g.u1 - g.u0
    const count = Math.round(length * 3.6)
    const x = boardX + (g.hb + g.ht) / 2 - 0.2
    return Array.from({ length: count }, (_, i) => ({ position: bp(g.u0 + 0.6 + i * ((length - 1.2) / (count - 1)), (g.shroudV + 0.5 + g.pcbV) / 2, x - boardX) }))
  }, [g, bp, boardX])

  if (!g || !gpu || !shroud || !edgeLabel) return null

  const length = g.u1 - g.u0
  const uc = (g.u0 + g.u1) / 2
  const hc = (g.hb + g.ht) / 2
  const span = g.ht - g.hb
  const pcbTop = g.pcbV + 0.16
  const radiatorH = g.pcbV - (g.shroudV + 0.5)
  const thick = g.pcbV - g.shroudV
  const pinW = g.power.kind === '16 pines' ? 1.6 : 2
  const pinH = g.power.kind === '16 pines' ? 0.6 : 0.9
  const slots = Math.max(1, Math.ceil(gpu.slots))

  return (
    <group>
      {/* PCB y contactos dorados que entran en la ranura */}
      <mesh position={bp(uc + 0.2, g.pcbV + 0.08, hc)} material={mat.pcbBlack} castShadow receiveShadow>
        <boxGeometry args={[span, 0.16, length - 0.4]} />
      </mesh>
      <mesh position={bp(g.u0 + 5.45, g.pcbV + 0.08, g.hb - 0.35)} material={mat.gold}>
        <boxGeometry args={[0.7, 0.17, gpu.pcie.lanes >= 16 ? 8.9 : gpu.pcie.lanes === 8 ? 5.6 : 3.9]} />
      </mesh>
      {/* Placa trasera */}
      <mesh position={bp(uc + 0.2, pcbTop + 0.14, hc + 0.1)} material={mat.brushed} castShadow>
        <boxGeometry args={[span - 0.4, 0.2, length - 0.6]} />
      </mesh>

      {/* Radiador de aletas y tubos de calor */}
      <Scatter items={fins} material={mat.aluminum}>
        <boxGeometry args={[span - 1.2, radiatorH, 0.05]} />
      </Scatter>
      {[-0.9, 0.9].map((dh) => (
        <mesh key={dh} position={bp(uc, g.shroudV + Math.min(2.4, thick * 0.45), hc + dh)} rotation-x={Math.PI / 2} material={mat.copper}>
          <cylinderGeometry args={[0.3, 0.3, length - 2, 16]} />
        </mesh>
      ))}

      {/* Cubierta, lateral y ventiladores (miran hacia abajo) */}
      <group position={bp(uc, g.shroudV, hc)} quaternion={ON_GPU}>
        <mesh geometry={shroud} material={shroudMaterial} castShadow receiveShadow />
      </group>
      <mesh position={bp(uc, (g.shroudV + g.pcbV) / 2, g.ht - 0.15)} material={shroudMaterial} castShadow>
        <boxGeometry args={[0.3, thick, length]} />
      </mesh>
      <mesh position={bp(uc - 2, (g.shroudV + g.pcbV) / 2 + Math.min(0.7, thick * 0.12), g.ht + 0.01)} rotation-y={Math.PI / 2} material={edgeLabel}>
        <planeGeometry args={[Math.min(14, length - 4), Math.min(2.3, thick * 0.45)]} />
      </mesh>
      <mesh position={bp(uc, g.shroudV + Math.min(0.9, thick * 0.2), g.ht + 0.02)} material={edgeLed}>
        <boxGeometry args={[0.05, 0.18, length - 3]} />
      </mesh>
      {g.fanU.map((u) => (
        <group key={u} position={bp(u, g.shroudV + 0.3, hc)} rotation-x={Math.PI / 2}>
          <Fan size={g.fanSize} blades={9} speed={1.6} frame={false} />
        </group>
      ))}

      {/* Conectores de alimentación en el canto superior (8 o 16 pines) */}
      {g.power.u.map((u) => (
        <mesh key={u} position={bp(u, pcbTop + pinH / 2, g.ht + 0.4)} material={mat.slot}>
          <boxGeometry args={[0.8, pinH, pinW]} />
        </mesh>
      ))}

      {/* Escuadra metálica con las salidas de vídeo: tantas ranuras como ocupa la tarjeta */}
      <mesh position={bp(rig.board.u0 - 1.15, g.pcbV - (slots * 2.03) / 2 + 0.5, g.hb + 4.6)} material={mat.nickel} castShadow>
        <boxGeometry args={[11, slots * 2.03 - 0.3, 0.1]} />
      </mesh>
      {[-1.2, 0.8, 2.8, 4.8].map((dh) => (
        <mesh key={dh} position={bp(rig.board.u0 - 1.22, g.pcbV - 1.8, g.hb + 3 + dh)} material={mat.chip}>
          <boxGeometry args={[1.4, 0.55, 0.06]} />
        </mesh>
      ))}
    </group>
  )
}
