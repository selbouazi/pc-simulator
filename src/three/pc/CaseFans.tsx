import { Fan } from './primitives'
import type { FanPlacement } from './rig'
import { useRig } from './rigContext'

/** Un ventilador de la caja, en su hueco, girando según su velocidad y su sentido (mete o saca aire). */
function CaseFan({ fan }: { fan: FanPlacement }) {
  return (
    <group position={fan.position} rotation={fan.rotation}>
      <Fan size={fan.size} speed={fan.spin} look={fan.look} />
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
