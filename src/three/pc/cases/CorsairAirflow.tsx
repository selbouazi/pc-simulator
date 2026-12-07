import type { ReactNode } from 'react'
import { Shape } from 'three'
import { mat, paint } from '../materials'
import { useRig } from '../rigContext'
import { DriveCage, FrontPanel, IoRow, Logo, Rounded, type IoItem } from './chassis'
import { Shell, type ShroudSpec } from './Shell'

/** Vela del logo de Corsair: una hoja curva y estrecha. */
const sails = new Map<number, Shape>()
function sail(height: number) {
  if (!sails.has(height)) {
    const shape = new Shape()
    shape.moveTo(0, -height / 2)
    shape.quadraticCurveTo(0.22, 0, 0.05, height / 2)
    shape.quadraticCurveTo(0.12, 0, -0.06, -height / 2)
    sails.set(height, shape)
  }
  return sails.get(height) as Shape
}

/** Pata ancha de plástico con su taco de goma. */
function Foot({ x, z, height }: { x: number; z: number; height: number }) {
  return (
    <group>
      <Rounded args={[3.6, height - 0.15, 6]} radius={0.25} position={[x, (height - 0.15) / 2 + 0.15, z]} material={paint('#121315', 0.2, 0.7)} />
      <Rounded args={[3.2, 0.15, 5.6]} radius={0.06} position={[x, 0.075, z]} material={mat.rubber} cast={false} />
    </group>
  )
}

/**
 * Familia Airflow de Corsair: frontal de acero con perforación triangular dentro de un marco liso y filtro detrás,
 * techo perforado con filtro magnético, conexiones arriba delante, ranuras verticales junto a las de expansión,
 * cubierta de la fuente con hueco para radiador.
 */
function CorsairAirflow({
  front,
  io,
  ioOnFront,
  verticalSlots,
  hinged,
  shroud,
  cages,
  children,
}: {
  front: number
  io: IoItem[]
  /** Conexiones en lo alto del frontal en vez de en el techo (7000D: deja el techo libre para un radiador). */
  ioOnFront?: boolean
  verticalSlots: number
  hinged?: boolean
  shroud: ShroudSpec
  /** Jaulas de discos bajo la cubierta, delante. */
  cages: number
  children?: ReactNode
}) {
  const rig = useRig()
  const look = rig.looks.pcCase
  const { w, h, d, feet: Y0 } = rig.case
  const H = h - Y0
  const ZF = d / 2 - front
  const body = paint(look.body, 0.55, 0.42)
  const inner = paint('#0e0f11', 0.45, 0.55)
  const frame = paint(look.frontColor, 0.55, 0.4)

  return (
    <Shell
      body={body}
      bodyColor={look.body}
      inner={inner}
      frontDepth={front}
      top={{ side: 2.2, rear: 2.2, front: 6, pattern: 'redondos', filterFrame: paint('#0b0c0e', 0.1, 0.6) }}
      rearVerticalSlots={verticalSlots}
      shroud={shroud}
      glassScrews={!hinged}
      Foot={Foot}
    >
      <group position={[0, Y0 + H / 2, ZF]}>
        <FrontPanel size={[w, H]} depth={front} margin={{ side: 1.4, top: ioOnFront ? 3.6 : 2, bottom: 2.2 }} pattern="triangulos" color={look.frontColor} frame={frame} />
        {/* Las velas de Corsair y su nombre, abajo en el marco */}
        <group position={[-2.6, -H / 2 + 1.1, front + 0.02]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[i * 0.28 - 0.28, 0.02 * i, 0]} material={paint('#e5e7eb', 0.3, 0.45)}>
              <shapeGeometry args={[sail(0.5 + i * 0.08)]} />
            </mesh>
          ))}
        </group>
        <Logo text="CORSAIR" width={4} spacing={0.16} weight={700} color="#e5e7eb" position={[0.5, -H / 2 + 1.1, front + 0.02]} />
        {/* Raíles de los ventiladores frontales */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (w / 2 - 1.6), 0, -0.25]} material={inner}>
            <boxGeometry args={[0.8, H - 2, 0.5]} />
          </mesh>
        ))}
      </group>

      {ioOnFront ? (
        <IoRow items={io} plate={{ size: [w - 3.6, 2.4], material: paint('#0c0d0f', 0.3, 0.5) }} position={[0, h - 1.8, d / 2]} rotation={[Math.PI / 2, 0, 0]} />
      ) : (
        <IoRow items={io} plate={{ size: [w - 4.4, 2.4], material: paint('#0c0d0f', 0.3, 0.5) }} position={[0, h, ZF - 3]} />
      )}

      {/* Filtro deslizante de la fuente que asoma por detrás de la base */}
      <Rounded args={[w * 0.55, 0.3, 1.2]} radius={0.12} position={[(rig.psu.x0 + rig.psu.x1) / 2, Y0 - 0.1, -d / 2 + 0.4]} material={paint('#0b0c0e', 0.1, 0.6)} />

      {Array.from({ length: cages }, (_, i) => (
        <DriveCage key={i} position={[1, Y0 + 0.1, ZF - 9 - i * 15.5]} trays={2} material={inner} />
      ))}

      {hinged &&
        // Bisagras del cristal en el canto trasero.
        [h * 0.25, h * 0.75].map((y) => (
          <Rounded key={y} args={[0.5, 2.6, 1.2]} radius={0.15} position={[w / 2 + 0.05, y, -d / 2 + 0.9]} material={paint('#0c0d0f', 0.4, 0.5)} />
        ))}
      {children}
    </Shell>
  )
}

/**
 * Corsair 4000D Airflow: encendido, reset, USB-A, USB-C y jack en el techo; 7 + 2 ranuras; cristal con tornillos;
 * dos AirGuide de 120 mm de serie. Por dentro: cubierta de chapa con dos pasacables grandes, la tapa de cables
 * delante de la placa con su cuadradito amarillo y la jaula de dos discos delante, bajo la cubierta.
 */
export function Corsair4000D() {
  const rig = useRig()
  const { h, d } = rig.case
  const shroudY = rig.shroudY ?? 10
  const boardFront = rig.bp(rig.board.u1, 0)[2]
  const coverH = (h - shroudY) * 0.7
  return (
    <CorsairAirflow
      front={1}
      verticalSlots={2}
      cages={1}
      shroud={{
        frontCut: 13.5,
        frontWall: 'liso',
        cutouts: [
          { x: 3.4, at: 0.42, w: 4.4, l: 5.5 },
          { x: 3.4, at: 0.8, w: 4.4, l: 5.5 },
        ],
      }}
      io={[
        { kind: 'encendido', x: -6.6, radius: 0.72, led: '#ffffff' },
        { kind: 'reset', x: -4.4 },
        { kind: 'usba', x: -1.6 },
        { kind: 'usbc', x: 1.2 },
        { kind: 'jack', x: 3.6 },
        { kind: 'testigo', x: 5.4 },
      ]}
    >
      {/* Tapa de cables delante de la placa, con el cuadradito amarillo de la marca */}
      <group position={[rig.boardX - 0.1, shroudY + 1 + coverH / 2, Math.min(boardFront + 4, d / 2 - 8)]}>
        <Rounded args={[0.3, coverH, 6.2]} radius={0.12} material={paint('#16171a', 0.5, 0.45)} />
        <mesh position={[0.17, coverH / 2 - 2, 2]} rotation-y={Math.PI / 2} material={paint('#facc15', 0.1, 0.5)}>
          <planeGeometry args={[0.7, 0.7]} />
        </mesh>
      </group>
    </CorsairAirflow>
  )
}

/**
 * Corsair 7000D Airflow: torre completa con el mismo frontal triangular y las conexiones en lo alto del frontal
 * (botones cuadrados de encendido con luz blanca y de reset, 4 × USB-A, USB-C y jack), cristal con bisagras,
 * cubierta de cables junto a la placa, soporte de ventiladores en el lateral y tres AirGuide de 140 mm de serie.
 * Mucho sitio encima de la placa para un radiador; cubierta alta con tres pasacables grandes, una ventana
 * para ver la fuente y dos jaulas de discos delante.
 */
export function Corsair7000D() {
  const rig = useRig()
  const { w, h, d } = rig.case
  const boardFront = rig.bp(rig.board.u1, 0)[2]
  const hasSideFans = rig.fans.some((fan) => fan.slot === 'lateral')
  return (
    <CorsairAirflow
      front={1.3}
      verticalSlots={3}
      hinged
      ioOnFront
      cages={2}
      shroud={{
        frontCut: 16,
        sideVent: true,
        psuWindow: true,
        frontWall: 'liso',
        cutouts: [0.3, 0.55, 0.8].map((at) => ({ x: 3.6, at, w: 4.8, l: 6.2 })),
      }}
      io={[
        { kind: 'cuadrado', x: -9, side: 1.2, led: '#ffffff' },
        { kind: 'usba', x: -6.6 },
        { kind: 'usba', x: -4.8 },
        { kind: 'usbc', x: -2.8 },
        { kind: 'jack', x: -1 },
        { kind: 'usba', x: 0.9 },
        { kind: 'usba', x: 2.7 },
        { kind: 'cuadrado', x: 4.8, side: 0.7 },
      ]}
    >
      {/* Cubierta de cables (RapidRoute) en la bandeja, delante de la placa */}
      <Rounded args={[0.3, h * 0.62, 6]} radius={0.12} position={[rig.boardX - 0.2, h * 0.58, Math.min(boardFront + 5, d / 2 - 8)]} material={paint('#16171a', 0.5, 0.45)} />
      {/* Soporte de ventiladores del lateral, delante */}
      {hasSideFans && (
        <group position={[w / 2 - 2.2, h * 0.55, d / 2 - 6]}>
          <Rounded args={[0.25, h * 0.75, 15]} radius={0.1} material={paint('#16171a', 0.5, 0.45)} />
        </group>
      )}
    </CorsairAirflow>
  )
}
