import { paint } from '../materials'
import { useRig } from '../rigContext'
import { FrontPanel, IoRow, LightStrip, Perforated, Rounded } from './chassis'
import { LongFoot, RoundFoot } from './feet'
import { Shell } from './Shell'

/**
 * NZXT H5 Flow: líneas limpias, frontal de acero con agujeros redondos casi de borde a borde,
 * techo perforado con las conexiones delante (encendido, USB-A, USB-C y jack), cristal sin tornillos
 * y un soporte de ventilador inclinado sobre la cubierta de la fuente que sopla hacia la gráfica.
 */
export function NzxtH5Flow() {
  const rig = useRig()
  const look = rig.looks.pcCase
  const { w, h, d, feet: Y0 } = rig.case
  const FRONT = 1
  const H = h - Y0
  const ZF = d / 2 - FRONT
  const body = paint(look.body, 0.5, 0.45)
  const shroudY = rig.shroudY ?? 10
  return (
    <Shell
      body={body}
      bodyColor={look.body}
      inner={paint('#0f1012', 0.45, 0.55)}
      frontDepth={FRONT}
      top={{ side: 1.2, rear: 1.2, front: 4.6, pattern: 'redondos' }}
      shroud={{ frontCut: 16, sideVent: true }}
      Foot={LongFoot}
    >
      <group position={[0, Y0 + H / 2, ZF]}>
        <FrontPanel size={[w, H]} depth={FRONT} margin={{ side: 0.9, top: 0.9, bottom: 0.9 }} pattern="redondos" color={look.frontColor} frame={body} corner={0.6} />
      </group>
      <IoRow
        position={[0, h, ZF - 2.3]}
        items={[
          { kind: 'encendido', x: 6.8, radius: 0.55, color: '#202124', led: '#ffffff' },
          { kind: 'usba', x: 3.6, tongue: '#111111' },
          { kind: 'usbc', x: 1.4 },
          { kind: 'jack', x: -0.6 },
        ]}
      />
      {/* Soporte inclinado para un ventilador de 120 mm delante de la cubierta de la fuente */}
      <group position={[w / 2 - 7.5, shroudY + 4.5, d / 2 - 9]} rotation={[0, 0, 0.6]}>
        <Rounded args={[13, 0.25, 13]} radius={0.1} material={body} />
        <Perforated size={[11, 11]} kind="redondos" color="#050506" position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      </group>
    </Shell>
  )
}

/**
 * Lian Li Lancool 216: frontal de malla fina con dos ventiladores ARGB de 160 mm detrás (con aro de luz por fuera
 * y otro alrededor del buje) y uno de 140 mm detrás; módulo de conexiones arriba (encendido, reset, 2 × USB-A, USB-C
 * y jack), barra que tapa los cables junto a la placa y malla en el lateral de la cubierta de la fuente.
 */
export function Lancool216() {
  const rig = useRig()
  const look = rig.looks.pcCase
  const { w, h, d, feet: Y0 } = rig.case
  const FRONT = 1.6
  const H = h - Y0
  const ZF = d / 2 - FRONT
  const body = paint(look.body, 0.5, 0.45)
  const boardFront = rig.bp(rig.board.u1, 0)[2]
  return (
    <Shell
      body={body}
      bodyColor={look.body}
      inner={paint('#0e0f11', 0.45, 0.55)}
      frontDepth={FRONT}
      top={{ side: 1.6, rear: 1.6, front: 5.5, pattern: 'hexagonos', filterFrame: paint('#0b0c0e', 0.1, 0.6) }}
      rearVerticalSlots={2}
      shroud={{ frontCut: 12.5, vent: 'redondos', sideVent: true }}
      glassScrews
      Foot={LongFoot}
    >
      <group position={[0, Y0 + H / 2, ZF]}>
        <FrontPanel size={[w, H]} depth={FRONT} margin={{ side: 1.6, top: 1.6, bottom: 3 }} pattern="fina" color={look.frontColor} frame={body} filter={false} />
      </group>
      <IoRow
        position={[0, h, ZF - 2.8]}
        plate={{ size: [w - 3.6, 2.6], material: paint('#0b0c0e', 0.3, 0.5) }}
        items={[
          { kind: 'encendido', x: -8, radius: 0.62, led: '#ffffff' },
          { kind: 'reset', x: -6.2 },
          { kind: 'usba', x: -2.6, tongue: '#1e3a8a' },
          { kind: 'usba', x: -0.6, tongue: '#1e3a8a' },
          { kind: 'usbc', x: 1.6 },
          { kind: 'jack', x: 3.6 },
        ]}
      />
      {/* Barra que tapa los cables junto al canto delantero de la placa */}
      <Rounded args={[1.2, H * 0.62, 4.2]} radius={0.2} position={[rig.boardX + 0.2, Y0 + H * 0.56, Math.min(boardFront + 3.6, ZF - 3)]} material={paint('#15161a', 0.5, 0.45)} />
    </Shell>
  )
}

/**
 * Phanteks Eclipse G360A: malla fina de borde a borde (sin filtro, se ven los ventiladores), tres ventiladores D-RGB
 * de 120 mm de serie delante, tira D-RGB en la junta entre el cristal y la cubierta de la fuente,
 * conexiones arriba (encendido, reset, 2 × USB-A y jacks) y cristal con tornillos.
 */
export function PhanteksG360A() {
  const rig = useRig()
  const look = rig.looks.pcCase
  const { w, h, d, feet: Y0 } = rig.case
  const FRONT = 1.3
  const H = h - Y0
  const ZF = d / 2 - FRONT
  const body = paint(look.body, 0.5, 0.45)
  const light = look.light?.color ?? '#60a5fa'
  return (
    <Shell
      body={body}
      bodyColor={look.body}
      inner={paint('#0f1012', 0.45, 0.55)}
      frontDepth={FRONT}
      top={{ side: 1.4, rear: 1.4, front: 5, pattern: 'fina' }}
      shroud={{ frontCut: 12, vent: 'hexagonos' }}
      glassScrews
      Foot={RoundFoot}
    >
      <group position={[0, Y0 + H / 2, ZF]}>
        <FrontPanel size={[w, H]} depth={FRONT} margin={{ side: 1, top: 1.2, bottom: 1.6 }} pattern="fina" color={look.frontColor} frame={paint('#101113', 0.2, 0.6)} filter={false} />
      </group>
      {/* Tira D-RGB en la junta entre el cristal y la cubierta de la fuente */}
      {rig.shroudY !== null && <LightStrip size={[0.25, 0.25, d - FRONT - 2]} color={light} position={[w / 2 - 0.7, rig.shroudY + 0.15, -FRONT / 2]} />}
      <IoRow
        position={[0, h, ZF - 2.4]}
        items={[
          { kind: 'encendido', x: -6.6, radius: 0.6, color: '#18191c', led: light },
          { kind: 'reset', x: -4.8 },
          { kind: 'usba', x: -2.2, tongue: '#1e3a8a' },
          { kind: 'usba', x: 0, tongue: '#1e3a8a' },
          { kind: 'jack', x: 2.2 },
          { kind: 'jack', x: 3.6 },
        ]}
      />
    </Shell>
  )
}

/**
 * be quiet! Pure Base 500DX: frontal de dos mallas con dos tiras ARGB en la junta del centro y otra por dentro,
 * a lo largo del techo detrás del cristal; conexiones arriba (encendido, botón de luces, 2 × USB-A, USB-C y jacks;
 * sin reset), tres Pure Wings 2 de 140 mm de serie y cristal tintado con tornillos.
 */
export function BeQuiet500DX() {
  const rig = useRig()
  const look = rig.looks.pcCase
  const { w, h, d, feet: Y0 } = rig.case
  const FRONT = 1.4
  const H = h - Y0
  const ZF = d / 2 - FRONT
  const body = paint(look.body, 0.45, 0.5)
  const light = look.light?.color ?? '#f0f4ff'
  return (
    <Shell
      body={body}
      bodyColor={look.body}
      inner={paint('#101113', 0.45, 0.55)}
      frontDepth={FRONT}
      top={{ side: 1.5, rear: 1.5, front: 5.4, pattern: 'fina', filterFrame: paint('#0b0c0e', 0.1, 0.6) }}
      shroud={{ frontCut: 14 }}
      glassScrews
      Foot={LongFoot}
    >
      <group position={[0, Y0 + H / 2, ZF]}>
        <FrontPanel size={[w, H]} depth={FRONT} margin={{ side: 1.3, top: 1.4, bottom: 2 }} pattern="fina" color={look.frontColor} frame={body} />
        {/* Junta central entre las dos mallas, con una tira ARGB a cada lado */}
        <Rounded args={[1.6, H - 3.4, 0.4]} radius={0.15} position={[0, 0.3, FRONT - 0.1]} material={paint('#0d0e10', 0.3, 0.5)} />
        {[-0.45, 0.45].map((x) => (
          <LightStrip key={x} size={[0.18, H - 4, 0.2]} color={light} position={[x, 0.3, FRONT + 0.12]} />
        ))}
      </group>
      {/* Tira ARGB de dentro, a lo largo del techo detrás del cristal */}
      <LightStrip size={[0.25, 0.25, d - FRONT - 4]} color={light} position={[w / 2 - 0.9, h - 0.9, -FRONT / 2]} />
      <IoRow
        position={[0, h, ZF - 2.7]}
        plate={{ size: [w - 4, 2.4], material: paint('#0b0c0d', 0.3, 0.5) }}
        items={[
          { kind: 'encendido', x: -7, radius: 0.65, color: '#1a1b1e', led: '#f97316' },
          { kind: 'boton', x: -5.2, radius: 0.3 },
          { kind: 'usba', x: -2.8, tongue: '#1e3a8a' },
          { kind: 'usba', x: -0.6, tongue: '#1e3a8a' },
          { kind: 'usbc', x: 1.6 },
          { kind: 'jack', x: 3.6 },
          { kind: 'jack', x: 5 },
        ]}
      />
    </Shell>
  )
}
