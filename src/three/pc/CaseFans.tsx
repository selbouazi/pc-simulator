import { ledMaterial } from './materials'
import { Fan } from './primitives'
import type { FanPlacement } from './rig'
import { useRig } from './rigContext'

const ring = ledMaterial('#bfe3ff', 1.6)

/** Un ventilador de la caja, en su hueco, girando según su velocidad y su sentido (mete o saca aire). */
function CaseFan({ fan }: { fan: FanPlacement }) {
  return (
    <group position={fan.position} rotation={fan.rotation}>
      <Fan size={fan.size} blades={fan.ring ? 9 : 7} speed={fan.spin} />
      {fan.ring && (
        <mesh position-z={fan.size * 0.11} material={ring}>
          <ringGeometry args={[fan.size * 0.442, fan.size * 0.462, 64]} />
        </mesh>
      )}
    </group>
  )
}

/** Todos los ventiladores de la caja que ha puesto el visitante. */
export function CaseFans() {
  const { fans } = useRig()
  return (
    <group>
      {fans.map((fan) => (
        <CaseFan key={fan.key} fan={fan} />
      ))}
    </group>
  )
}
