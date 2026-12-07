import { mat, paint } from '../materials'
import { Rounded } from './chassis'

/** Las patas reciben su esquina (x, z) y la altura del suelo a la base de la caja. */
export interface FootProps {
  x: number
  z: number
  height: number
}

/** Taco redondo de goma bajo una peana de plástico. */
export function RoundFoot({ x, z, height }: FootProps) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={height / 2 + 0.1} material={mat.plastic} castShadow>
        <cylinderGeometry args={[1.5, 1.6, height - 0.2, 24]} />
      </mesh>
      <mesh position-y={0.05} material={mat.rubber}>
        <cylinderGeometry args={[1.3, 1.3, 0.1, 20]} />
      </mesh>
    </group>
  )
}

/** Pata alargada de plástico (de delante atrás), con goma. */
export function LongFoot({ x, z, height }: FootProps) {
  return (
    <group>
      <Rounded args={[2.6, height - 0.12, 9]} radius={0.3} position={[x, (height - 0.12) / 2 + 0.12, z]} material={paint('#111214', 0.2, 0.65)} />
      <Rounded args={[2.2, 0.12, 8.4]} radius={0.05} position={[x, 0.06, z]} material={mat.rubber} cast={false} />
    </group>
  )
}
