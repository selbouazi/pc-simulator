import { mat, paint } from '../materials'
import { useRig } from '../rigContext'
import { Button, Jack, Perforated, Plate, Rounded, UsbA, UsbC } from './chassis'
import { Shell } from './Shell'

/** Grosor del frontal desmontable de acero. */
const FRONT = 1.0

/** Pata del modelo. */
function Foot4000D({ x, z, height }: { x: number; z: number; height: number }) {
  return (
    <group>
      <Rounded args={[3.6, height - 0.15, 6]} radius={0.25} position={[x, (height - 0.15) / 2 + 0.15, z]} material={paint('#121315', 0.2, 0.7)} />
      <Rounded args={[3.2, 0.15, 5.6]} radius={0.06} position={[x, 0.075, z]} material={mat.rubber} cast={false} />
    </group>
  )
}

/**
 * Corsair 4000D Airflow: frontal de acero con perforación triangular dentro de un marco liso y filtro detrás,
 * techo perforado con filtro magnético, conexiones arriba delante (encendido, reset, USB-A, USB-C y jack),
 * 7 + 2 ranuras de expansión, cubierta de la fuente con hueco para radiador y lateral de cristal con tornillos.
 */
export function Corsair4000D() {
  const rig = useRig()
  const look = rig.looks.pcCase
  const { w, h, d, feet: Y0 } = rig.case
  const H = h - Y0
  const ZF = d / 2 - FRONT
  const body = paint(look.body, 0.55, 0.42)
  const inner = paint('#0e0f11', 0.45, 0.55)
  const frontBody = paint(look.frontColor, 0.55, 0.4)

  // Ventana perforada del frontal: marco liso de 1,4 cm a los lados y 2 cm arriba y abajo.
  const winW = w - 2.8
  const winH = H - 4.2
  const ioZ = ZF - 3

  return (
    <Shell
      body={body}
      bodyColor={look.body}
      inner={inner}
      frontDepth={FRONT}
      top={{ side: 2.2, rear: 2.2, front: 6, pattern: 'redondos', filterFrame: paint('#0b0c0e', 0.1, 0.6) }}
      rearVerticalSlots={2}
      shroud={{ frontCut: 13.5, sideVent: true }}
      glassScrews
      Foot={Foot4000D}
    >
      {/* Frontal desmontable */}
      <group position={[0, Y0 + H / 2, ZF]}>
        <Plate size={[w, H]} holes={[{ x: 0, y: 0.2, w: winW, h: winH, r: 0.5 }]} thickness={0.22} corner={0.35} material={frontBody} position={[0, 0, FRONT - 0.11]} />
        <Perforated size={[winW, winH]} kind="triangulos" color={look.frontColor} position={[0, 0.2, FRONT - 0.16]} />
        {/* Filtro de polvo de nailon detrás de la chapa */}
        <Perforated size={[winW, winH]} kind="fina" color="#08090a" position={[0, 0.2, FRONT - 0.55]} metalness={0.1} />
        {/* Cantos que se doblan hacia el chasis */}
        {[-1, 1].map((s) => (
          <Rounded key={s} args={[0.2, H, FRONT]} radius={0.08} position={[(s * (w - 0.2)) / 2, 0, FRONT / 2]} material={frontBody} />
        ))}
        {[-1, 1].map((s) => (
          <Rounded key={s} args={[w, 0.2, FRONT]} radius={0.08} position={[0, (s * (H - 0.2)) / 2, FRONT / 2]} material={frontBody} />
        ))}
        {/* Rendija entre el frontal y el chasis */}
        <Plate size={[w - 0.1, H - 0.1]} holes={[{ x: 0, y: 0, w: w - 1.2, h: H - 1.2, r: 0.3 }]} thickness={0.04} material={paint('#020203', 0, 1)} position={[0, 0, 0.02]} />
        {/* Raíles de los ventiladores frontales a cada lado */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (w / 2 - 1.6), 0, -0.25]} material={inner}>
            <boxGeometry args={[0.8, H - 2, 0.5]} />
          </mesh>
        ))}
      </group>

      {/* Panel de conexiones del techo, delante: encendido, reset, USB-A, USB-C y jack de auriculares */}
      <group position={[0, h, ioZ]}>
        <Rounded args={[w - 4.4, 0.08, 2.4]} radius={0.04} position={[0, 0.01, 0]} material={paint('#0c0d0f', 0.3, 0.5)} cast={false} />
        <Button position={[-6.6, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} radius={0.72} color="#1c1d20" led="#ffffff" />
        <Button position={[-4.4, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} radius={0.28} color="#1c1d20" />
        <UsbA position={[-1.6, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        <UsbC position={[1.2, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        <Jack position={[3.6, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        {/* Testigo del disco */}
        <mesh position={[5.4, 0.07, 0]} rotation-x={-Math.PI / 2} material={paint('#ffffff', 0, 0, 2)}>
          <circleGeometry args={[0.1, 12]} />
        </mesh>
      </group>

      {/* Filtro deslizante de la fuente que asoma por detrás de la base */}
      <Rounded args={[w * 0.55, 0.3, 1.2]} radius={0.12} position={[rig.psu.x0 + (rig.psu.x1 - rig.psu.x0) / 2, Y0 - 0.1, -d / 2 + 0.4]} material={paint('#0b0c0e', 0.1, 0.6)} />
    </Shell>
  )
}
