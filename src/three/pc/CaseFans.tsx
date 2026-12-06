import { useMemo } from 'react'
import type { Vec3 } from '../../types'
import { REAR_FAN } from './dims'
import { ledMaterial } from './materials'
import { Fan } from './primitives'

export function RearFan() {
  return (
    <group position={REAR_FAN}>
      <Fan size={12} blades={7} speed={1} />
    </group>
  )
}

/** Ventilador de 120 mm con anillo de luz, como los frontales de muchas cajas. */
export function FrontFan({ position }: { position: Vec3 }) {
  const ring = useMemo(() => ledMaterial('#bfe3ff', 1.6), [])
  return (
    <group position={position}>
      <Fan size={12} blades={9} speed={1.1} />
      <mesh position-z={1.32} material={ring}>
        <ringGeometry args={[5.3, 5.55, 64]} />
      </mesh>
    </group>
  )
}
