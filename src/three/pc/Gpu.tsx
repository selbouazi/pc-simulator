import { useMemo } from 'react'
import { ExtrudeGeometry, MeshStandardMaterial, Path, Shape } from 'three'
import { BOARD, GPU, ON_GPU } from './dims'
import { ledMaterial, mat } from './materials'
import { Fan } from './primitives'
import { Scatter, type ScatterItem } from './Scatter'
import { createLabel } from './textures'

const X0 = BOARD.x + GPU.hb
const X1 = BOARD.x + GPU.ht
const XC = (X0 + X1) / 2
const LENGTH = GPU.u1 - GPU.u0
const ZC = (GPU.u0 + GPU.u1) / 2
const FAN_SIZE = 8.4
const FAN_Z = [-1, 0, 1].map((i) => ZC + i * 8.7)
const PCB_TOP = GPU.pcbV + 0.16

/** Cubierta inferior de plástico con tres huecos para los ventiladores (en el plano local XY). */
function useShroudGeometry() {
  return useMemo(() => {
    const w = LENGTH / 2
    const h = (X1 - X0) / 2
    const c = 1.2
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
    for (const z of FAN_Z) {
      const hole = new Path()
      hole.absarc(z - ZC, 0, FAN_SIZE * 0.49, 0, Math.PI * 2, true)
      shape.holes.push(hole)
    }
    const geometry = new ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 64 })
    return geometry
  }, [])
}

/** Tarjeta gráfica de doble ranura: PCB, placa trasera, radiador, tres ventiladores y conector de 8 pines. */
export function Gpu() {
  const shroud = useShroudGeometry()
  const shroudMaterial = useMemo(() => new MeshStandardMaterial({ color: '#1a1d21', metalness: 0.35, roughness: 0.5 }), [])
  const edgeLabel = useMemo(
    () => new MeshStandardMaterial({ map: createLabel(['GRÁFICA DEDICADA', '8 GB GDDR6 · PCIe 4.0 x16'], { bg: '#121417', accent: '#f59e0b', width: 768, height: 128 }), roughness: 0.5 }),
    [],
  )
  const edgeLed = useMemo(() => ledMaterial('#f59e0b', 2.2), [])
  const fins = useMemo<ScatterItem[]>(
    () => Array.from({ length: 96 }, (_, i) => ({ position: [XC - 0.2, (GPU.shroudV + 0.5 + GPU.pcbV) / 2, GPU.u0 + 0.6 + i * ((LENGTH - 1.2) / 95)] })),
    [],
  )
  const radiatorH = GPU.pcbV - (GPU.shroudV + 0.5)

  return (
    <group>
      {/* PCB y contactos dorados que entran en la ranura */}
      <mesh position={[XC, GPU.pcbV + 0.08, ZC + 0.2]} material={mat.pcbBlack} castShadow receiveShadow>
        <boxGeometry args={[X1 - X0, 0.16, LENGTH - 0.4]} />
      </mesh>
      <mesh position={[X0 - 0.35, GPU.pcbV + 0.08, -15.75]} material={mat.gold}>
        <boxGeometry args={[0.7, 0.17, 8.9]} />
      </mesh>
      {/* Placa trasera */}
      <mesh position={[XC + 0.1, PCB_TOP + 0.14, ZC + 0.2]} material={mat.brushed} castShadow>
        <boxGeometry args={[X1 - X0 - 0.4, 0.2, LENGTH - 0.6]} />
      </mesh>

      {/* Radiador de aletas */}
      <Scatter items={fins} material={mat.aluminum}>
        <boxGeometry args={[X1 - X0 - 1.2, radiatorH, 0.05]} />
      </Scatter>
      {[-0.9, 0.9].map((dx) => (
        <mesh key={dx} position={[XC + dx, GPU.shroudV + 2.4, ZC]} rotation-x={Math.PI / 2} material={mat.copper}>
          <cylinderGeometry args={[0.3, 0.3, LENGTH - 2, 16]} />
        </mesh>
      ))}

      {/* Cubierta, laterales y ventiladores (miran hacia abajo) */}
      <group position={[XC, GPU.shroudV, ZC]} quaternion={ON_GPU}>
        <mesh geometry={shroud} material={shroudMaterial} castShadow receiveShadow />
      </group>
      <mesh position={[X1 - 0.15, (GPU.shroudV + GPU.pcbV) / 2, ZC]} material={shroudMaterial} castShadow>
        <boxGeometry args={[0.3, GPU.pcbV - GPU.shroudV, LENGTH]} />
      </mesh>
      <mesh position={[X1 + 0.01, (GPU.shroudV + GPU.pcbV) / 2 + 0.7, ZC - 2]} rotation-y={Math.PI / 2} material={edgeLabel}>
        <planeGeometry args={[14, 2.3]} />
      </mesh>
      <mesh position={[X1 + 0.02, GPU.shroudV + 0.9, ZC]} material={edgeLed}>
        <boxGeometry args={[0.05, 0.18, LENGTH - 3]} />
      </mesh>
      {FAN_Z.map((z) => (
        <group key={z} position={[XC, GPU.shroudV + 0.3, z]} rotation-x={Math.PI / 2}>
          <Fan size={FAN_SIZE} blades={9} speed={1.6} frame={false} />
        </group>
      ))}

      {/* Conector PCIe de 8 pines en el canto superior */}
      <mesh position={[X1 + 0.4, PCB_TOP + 0.45, 0.4]} material={mat.slot}>
        <boxGeometry args={[0.8, 0.9, 2]} />
      </mesh>

      {/* Escuadra metálica con las salidas de vídeo */}
      <mesh position={[X0 + 4.6, GPU.shroudV + 2.8, -22.15]} material={mat.nickel} castShadow>
        <boxGeometry args={[11, 5.8, 0.1]} />
      </mesh>
      {[-1.2, 0.8, 2.8, 4.8].map((dx) => (
        <mesh key={dx} position={[X0 + 3 + dx, GPU.shroudV + 3.6, -22.22]} material={mat.chip}>
          <boxGeometry args={[1.4, 0.55, 0.06]} />
        </mesh>
      ))}
    </group>
  )
}
