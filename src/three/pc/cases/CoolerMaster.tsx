import { paint } from '../materials'
import { useRig } from '../rigContext'
import { FrontPanel, IoRow, Logo, Rounded } from './chassis'
import { acrylic } from './chassisMaterials'
import { RoundFoot } from './feet'
import { Shell } from './Shell'

/**
 * Cooler Master NR200P: caja pequeña con todos los paneles de chapa ventilada con ranuras (el cristal viene aparte),
 * frontal liso separado del chasis por una rendija por donde respira, conexiones abajo en el frontal
 * (encendido, 2 × USB-A y jack), dos SickleFlow de 120 mm de serie en el techo,
 * fuente SFX delante con su alargador hasta el enchufe de la trasera y solo 3 ranuras de expansión.
 */
export function CoolerMasterNR200P() {
  const rig = useRig()
  const look = rig.looks.pcCase
  const { w, h, d, feet: Y0 } = rig.case
  const FRONT = 0.9
  const H = h - Y0
  const ZF = d / 2 - FRONT
  const body = paint(look.body, 0.5, 0.45)
  return (
    <Shell
      body={body}
      bodyColor={look.body}
      inner={paint('#111214', 0.45, 0.55)}
      frontDepth={FRONT}
      top={{ side: 1.2, rear: 1.2, front: 1.2, pattern: 'ranuras' }}
      ventedSide="ranuras"
      ventedLeft="ranuras"
      rearPsu={false}
      inlet="arriba"
      shroud={{ frontCut: 0 }}
      Foot={RoundFoot}
    >
      {/* Frontal liso, algo más pequeño que el chasis: el aire entra por la rendija de alrededor */}
      <group position={[0, Y0 + H / 2, ZF]}>
        <mesh position-z={0.05} material={paint('#030304', 0, 1)}>
          <boxGeometry args={[w - 0.2, H - 0.2, 0.1]} />
        </mesh>
        <Rounded args={[w - 1.2, H - 1, FRONT - 0.2]} radius={0.35} position={[0, 0, 0.2 + (FRONT - 0.2) / 2]} material={body} />
        {/* Logo discreto, en un gris apenas más claro que la chapa */}
        <Logo text="COOLER MASTER" width={6.4} spacing={0.08} weight={700} color="#4b4f56" position={[0, 2, FRONT + 0.01]} />
        <IoRow
          position={[0, -H / 2 + 2, FRONT]}
          rotation={[Math.PI / 2, 0, 0]}
          items={[
            { kind: 'encendido', x: -4.8, radius: 0.55, color: '#1d1f22', led: '#ffffff' },
            { kind: 'usba', x: -1.8 },
            { kind: 'usba', x: 0.4 },
            { kind: 'jack', x: 2.6 },
          ]}
        />
      </group>
    </Shell>
  )
}

/**
 * Cooler Master MasterBox Q300L: mini torre para micro-ATX con filtros magnéticos de agujeros hexagonales
 * delante y arriba, módulo de conexiones arriba a un lado, lateral de metacrilato con un tornillo en cada esquina.
 * No tiene cubierta: la fuente va abajo, detrás, a la vista.
 */
export function CoolerMasterQ300L() {
  const rig = useRig()
  const look = rig.looks.pcCase
  const { w, h, d, feet: Y0 } = rig.case
  const FRONT = 1.4
  const H = h - Y0
  const ZF = d / 2 - FRONT
  const body = paint(look.body, 0.45, 0.5)
  return (
    <Shell
      body={body}
      bodyColor={look.body}
      inner={paint('#101113', 0.45, 0.55)}
      frontDepth={FRONT}
      top={{ side: 1.6, rear: 1.4, front: 4.4, pattern: 'hexagonos', filterFrame: paint('#0b0c0e', 0.1, 0.6) }}
      shroud={{ frontCut: 0 }}
      rearPsu
      glass={acrylic}
      glassScrews="esquinas"
      Foot={RoundFoot}
    >
      <group position={[0, Y0 + H / 2, ZF]}>
        <FrontPanel size={[w, H]} depth={FRONT} margin={{ side: 1.8, top: 2.4, bottom: 3 }} pattern="hexagonos" color={look.frontColor} frame={paint(look.frontColor, 0.2, 0.6)} />
        <Logo text="COOLER MASTER" width={6} spacing={0.08} weight={700} color="#d4d4d8" position={[0, -H / 2 + 1.5, FRONT + 0.02]} />
      </group>
      {/* Módulo de conexiones (se puede mover a otras posiciones; de serie va arriba, al lado del cristal) */}
      <IoRow
        position={[w / 2 - 4.4, h, ZF - 2.2]}
        plate={{ size: [7.6, 2.2], material: paint('#0b0c0d', 0.3, 0.5) }}
        items={[
          { kind: 'encendido', x: 2.8, radius: 0.55, led: '#3b82f6' },
          { kind: 'reset', x: 1.3, radius: 0.22 },
          { kind: 'usba', x: -0.6 },
          { kind: 'usba', x: -2.4, z: 0 },
        ]}
      />
      <IoRow position={[w / 2 - 4.4, h, ZF - 0.7]} items={[{ kind: 'jack', x: -2.4 }, { kind: 'jack', x: -1.2 }]} />
    </Shell>
  )
}
