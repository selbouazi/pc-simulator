import { paint } from '../materials'
import { useRig } from '../rigContext'
import { DriveCage, FrontPanel, Hole, IoRow, LightStrip, Logo, Perforated, Plate, Rounded } from './chassis'
import { LongFoot, RoundFoot } from './feet'
import { Shell } from './Shell'

/**
 * NZXT H5 Flow: líneas limpias, frontal de acero con agujeros redondos y una franja lisa abajo con el logo,
 * techo perforado con las conexiones delante (encendido, USB-A, USB-C y jack), lateral de cristal solo arriba
 * (abajo, una franja de chapa) y sin tornillos a la vista. Por dentro, la placa casi toca el techo, la cubierta
 * de la fuente es lisa con dos pasacables, delante lleva el ventilador inclinado que sopla hacia la gráfica
 * en lugar de la jaula de discos, y la barra que tapa los cables junto al canto de la placa.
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
      shroud={{
        frontCut: 15,
        frontWall: 'abierta',
        cutouts: [
          { x: 3.2, at: 0.4, w: 3.2, l: 4.5 },
          { x: 3.2, at: 0.75, w: 3.2, l: 4.5 },
        ],
      }}
      band={{ height: shroudY - Y0 + 0.6 }}
      Foot={LongFoot}
    >
      <group position={[0, Y0 + H / 2, ZF]}>
        <FrontPanel size={[w, H]} depth={FRONT} margin={{ side: 0.9, top: 0.9, bottom: 3.2 }} pattern="redondos" color={look.frontColor} frame={body} corner={0.6} />
        <Logo text="NZXT" width={3.2} spacing={0.12} weight={800} color="#cfd2d6" position={[0, -H / 2 + 1.6, FRONT + 0.02]} />
      </group>
      {/* Barra que tapa los pasacables junto al canto delantero de la placa (se le puede colgar un depósito) */}
      <Rounded args={[1, H * 0.55, 3.4]} radius={0.3} position={[rig.boardX + 0.1, shroudY + H * 0.3, Math.min(rig.bp(rig.board.u1, 0)[2] + 2.8, ZF - 3)]} material={paint('#0f1012', 0.45, 0.5)} />
      <IoRow
        position={[0, h, ZF - 2.3]}
        items={[
          { kind: 'encendido', x: 6.8, radius: 0.55, color: '#202124', led: '#ffffff' },
          { kind: 'usba', x: 3.6, tongue: '#111111' },
          { kind: 'usbc', x: 1.4 },
          { kind: 'jack', x: -0.6 },
        ]}
      />
      {/* Soporte inclinado para un ventilador de 120 mm en la parte delantera de la cubierta, mirando a la gráfica */}
      <group position={[w / 2 - 7.5, shroudY - 1.5, d / 2 - 9]} rotation={[0, 0, 0.6]}>
        <Rounded args={[13, 0.25, 13]} radius={0.1} material={body} />
        <Perforated size={[11, 11]} kind="redondos" color="#050506" position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      </group>
    </Shell>
  )
}

/**
 * Lian Li Lancool 216: frontal de malla fina con dos ventiladores ARGB de 160 mm detrás (con aro de luz por fuera
 * y otro alrededor del buje) y uno de 140 mm detrás; módulo de conexiones arriba (encendido, reset, 2 × USB-A, USB-C
 * y jack). El lateral es cristal arriba y una franja perforada abajo, a la altura de la cubierta. Por dentro,
 * la placa va baja (deja sitio a un radiador de 360 en el techo), la cubierta lleva dos placas para un ventilador
 * o un SSD cada una, y junto al canto de la placa hay una chapa abatible con dos pasacables de goma.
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
  const shroudY = rig.shroudY ?? 10
  return (
    <Shell
      body={body}
      bodyColor={look.body}
      inner={paint('#0e0f11', 0.45, 0.55)}
      frontDepth={FRONT}
      top={{ side: 1.6, rear: 1.6, front: 5.5, pattern: 'hexagonos', filterFrame: paint('#0b0c0e', 0.1, 0.6) }}
      rearVerticalSlots={2}
      shroud={{ frontCut: 12.5, cutouts: [{ x: 3, at: 0.12, w: 4, l: 2.4 }] }}
      band={{ height: shroudY - Y0 + 0.4, pattern: 'fina' }}
      glassScrews
      Foot={LongFoot}
    >
      <group position={[0, Y0 + H / 2, ZF]}>
        <FrontPanel size={[w, H]} depth={FRONT} margin={{ side: 1.6, top: 1.6, bottom: 3 }} pattern="fina" color={look.frontColor} frame={body} filter={false} />
        <Logo text="LIAN LI" width={4.2} spacing={0.18} weight={700} color="#d4d4d8" position={[0, -H / 2 + 1.5, FRONT + 0.02]} />
      </group>
      {/* Dos placas sobre la cubierta: cada una lleva un ventilador de 120 mm o un SSD */}
      {[0.32, 0.62].map((at) => (
        <group key={at} position={[1.2, shroudY + 0.1, -d / 2 + 1 + at * (d - 14)]}>
          <Plate size={[12.4, 12.4]} holes={[{ x: 0, y: 0, radius: 5.6 }]} thickness={0.1} corner={0.4} material={paint('#18191c', 0.5, 0.45)} rotation={[-Math.PI / 2, 0, 0]} />
          <Perforated size={[11.4, 11.4]} kind="redondos" color="#050506" position-y={-0.06} rotation={[-Math.PI / 2, 0, 0]} />
        </group>
      ))}
      <DriveCage position={[1.2, Y0 + 0.1, ZF - 9]} trays={2} material={paint('#18191c', 0.5, 0.45)} />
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
      {/* Chapa abatible junto al canto delantero de la placa, con dos pasacables de goma */}
      <group position={[rig.boardX - 0.3, shroudY + H * 0.36, Math.min(boardFront + 3.4, ZF - 3)]}>
        <Plate size={[4.6, H * 0.6]} holes={[-1, 1].map((s) => ({ x: 0, y: (s * H) / 7, w: 2.6, h: 6.4, r: 1 }))} thickness={0.12} corner={0.3} material={paint('#15161a', 0.5, 0.45)} rotation={[0, Math.PI / 2, 0]} />
        {[-1, 1].map((s) => (
          <Hole key={s} size={[2.6, 6.4]} position={[0.07, (s * H) / 7, 0]} rotation={[0, Math.PI / 2, 0]} rubber />
        ))}
      </group>
    </Shell>
  )
}

/**
 * Phanteks Eclipse G360A: malla fina de borde a borde (sin filtro, se ven los ventiladores), tres ventiladores D-RGB
 * de 120 mm de serie delante, conexiones arriba (encendido, 2 botones de luces, 2 × USB-A y jacks; sin reset).
 * El cristal solo cubre lo que hay encima de la cubierta de la fuente: abajo la cubierta es la propia pared
 * de la caja, y en la junta va una tira D-RGB. Por dentro es sencilla: cubierta baja y lisa, sin un solo
 * pasacables, huecos sin goma en la bandeja y una jaula de dos discos delante.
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
      shroud={{ frontCut: 12, cutouts: [], frontWall: 'liso' }}
      band={{ height: (rig.shroudY ?? 10) - Y0 + 0.2 }}
      glassScrews
      Foot={RoundFoot}
    >
      <group position={[0, Y0 + H / 2, ZF]}>
        <FrontPanel size={[w, H]} depth={FRONT} margin={{ side: 1, top: 1.2, bottom: 1.6 }} pattern="fina" color={look.frontColor} frame={paint('#101113', 0.2, 0.6)} filter={false} />
        <Logo text="PHANTEKS" width={4.4} spacing={0.14} weight={700} color="#d1d5db" position={[0, -H / 2 + 0.8, FRONT + 0.02]} />
      </group>
      <DriveCage position={[1, Y0 + 0.1, ZF - 9]} trays={2} material={paint('#141517', 0.5, 0.45)} />
      {/* Tira D-RGB en la junta entre el cristal y la cubierta de la fuente */}
      {rig.shroudY !== null && <LightStrip size={[0.25, 0.25, d - FRONT - 2]} color={light} position={[w / 2 - 0.7, rig.shroudY + 0.15, -FRONT / 2]} />}
      <IoRow
        position={[0, h, ZF - 2.4]}
        items={[
          { kind: 'encendido', x: -6.6, radius: 0.6, color: '#18191c', led: light },
          { kind: 'boton', x: -4.9, radius: 0.28 },
          { kind: 'boton', x: -3.9, radius: 0.28 },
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
 * a lo largo del techo detrás del cristal; «be quiet!» escrito abajo del frontal y el logo en el techo;
 * conexiones arriba (encendido, botón de luces, 2 × USB-A, USB-C y jacks; sin reset), tres Pure Wings 2 de 140 mm
 * de serie (delante, detrás y en el techo) y cristal sujeto con un tornillo en cada esquina. Por dentro: cubierta
 * con muchos pasacables pequeños, el soporte de dos SSD delante de la placa (su tapa central hace de canal
 * para los cables) y la jaula de discos delante, bajo la cubierta.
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
  const shroudY = rig.shroudY ?? 10
  return (
    <Shell
      body={body}
      bodyColor={look.body}
      inner={paint('#101113', 0.45, 0.55)}
      frontDepth={FRONT}
      top={{ side: 1.5, rear: 1.5, front: 5.4, pattern: 'fina', filterFrame: paint('#0b0c0e', 0.1, 0.6) }}
      shroud={{
        frontCut: 14,
        frontWall: 'liso',
        cutouts: [0.14, 0.34, 0.54, 0.74].map((at) => ({ x: 2.8, at, w: 3, l: 2.6 })),
      }}
      glassScrews="esquinas"
      Foot={LongFoot}
    >
      <group position={[0, Y0 + H / 2, ZF]}>
        <FrontPanel size={[w, H]} depth={FRONT} margin={{ side: 1.3, top: 1.4, bottom: 2.6 }} pattern="fina" color={look.frontColor} frame={body} />
        <Logo text="be quiet!" width={5.2} weight={800} color="#f4f4f5" position={[0, -H / 2 + 1.3, FRONT + 0.02]} />
        {/* Junta central entre las dos mallas, con una tira ARGB a cada lado */}
        <Rounded args={[1.6, H - 3.4, 0.4]} radius={0.15} position={[0, 0.3, FRONT - 0.1]} material={paint('#0d0e10', 0.3, 0.5)} />
        {[-0.45, 0.45].map((x) => (
          <LightStrip key={x} size={[0.18, H - 4, 0.2]} color={light} position={[x, 0.3, FRONT + 0.12]} />
        ))}
      </group>
      {/* Logo en el techo, detrás de la rejilla */}
      <Logo text="be quiet!" width={4.6} weight={800} color="#e4e4e7" position={[0, h + 0.02, -d / 2 + 0.75]} rotation={[-Math.PI / 2, 0, 0]} />
      {/* Soporte de dos SSD delante de la placa: la tapa del centro esconde los cables que suben */}
      <group position={[rig.boardX + 0.3, shroudY + (h - shroudY) * 0.46, Math.min(rig.bp(rig.board.u1, 0)[2] + 3.6, ZF - 3.4)]}>
        <Rounded args={[0.4, (h - shroudY) * 0.78, 6.4]} radius={0.12} material={paint('#141518', 0.5, 0.45)} />
        <Rounded args={[0.6, (h - shroudY) * 0.62, 2.6]} radius={0.25} position-x={0.3} material={paint('#0c0d0f', 0.1, 0.6)} />
      </group>
      <DriveCage position={[1.2, Y0 + 0.1, ZF - 9]} trays={2} material={paint('#141518', 0.5, 0.45)} />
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
