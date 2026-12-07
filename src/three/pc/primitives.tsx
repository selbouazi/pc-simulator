import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group, Material } from 'three'
import { simClock } from '../simClock'
import { useFrameGeometry } from './geometry'
import { mat } from './materials'
import { useRig } from './rigContext'

interface BoardBoxProps {
  u: [number, number]
  v: [number, number]
  h: [number, number]
  material: Material
  cast?: boolean
}

/** Caja apoyada sobre la placa base, definida por sus rangos en u, v y h (cm). */
export function BoardBox({ u, v, h, material, cast = true }: BoardBoxProps) {
  const { bp } = useRig()
  return (
    <mesh
      position={bp((u[0] + u[1]) / 2, (v[0] + v[1]) / 2, (h[0] + h[1]) / 2)}
      material={material}
      castShadow={cast}
      receiveShadow
    >
      <boxGeometry args={[h[1] - h[0], v[1] - v[0], u[1] - u[0]]} />
    </mesh>
  )
}

interface FanProps {
  size?: number
  blades?: number
  /** Velocidad de giro en vueltas por segundo de simulación. */
  speed?: number
  frame?: boolean
  bladeMaterial?: Material
}

/**
 * Ventilador axial con marco, aspas inclinadas, buje y brazos del motor.
 * Modelado mirando a +Z; gira con el reloj de la simulación (respeta la pausa).
 */
export function Fan({ size = 12, blades = 7, speed = 1.2, frame = true, bladeMaterial = mat.fanBlade }: FanProps) {
  const rotor = useRef<Group>(null)
  const depth = size * 0.21
  const radius = size * 0.47
  const hub = size * 0.16
  const frameGeometry = useFrameGeometry(size, radius, depth)
  const angles = useMemo(() => Array.from({ length: blades }, (_, i) => (i / blades) * Math.PI * 2), [blades])

  useFrame(() => {
    if (rotor.current) rotor.current.rotation.z = -simClock.time * speed * Math.PI * 2
  })

  const bladeLength = radius - hub - 0.15
  return (
    <group>
      {frame && <mesh geometry={frameGeometry} material={mat.fanFrame} castShadow receiveShadow />}
      {/* Brazos del motor en la cara trasera */}
      {frame &&
        [0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation-z={(i / 4) * Math.PI * 2 + Math.PI / 4} position-z={-depth / 2 + 0.15} material={mat.fanFrame}>
            <boxGeometry args={[size * 0.98, 0.35, 0.3]} />
          </mesh>
        ))}
      <group ref={rotor}>
        <mesh rotation-x={Math.PI / 2} material={mat.fanFrame}>
          <cylinderGeometry args={[hub, hub, depth * 0.8, 40]} />
        </mesh>
        {angles.map((angle) => (
          <group key={angle} rotation-z={angle}>
            <mesh position={[hub + bladeLength / 2, 0, 0]} rotation={[0.55, 0, 0.1]} material={bladeMaterial} castShadow>
              <boxGeometry args={[bladeLength, size * 0.22, 0.09]} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Pegatina del buje */}
      <mesh position-z={depth * 0.41}>
        <circleGeometry args={[hub * 0.85, 32]} />
        <meshStandardMaterial color="#20242a" roughness={0.4} metalness={0.3} />
      </mesh>
    </group>
  )
}
