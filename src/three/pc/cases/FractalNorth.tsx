import { mat, paint } from '../materials'
import { useRig } from '../rigContext'
import { Button, CableHooks, DriveCage, Jack, Perforated, Plate, Rounded, UsbA, UsbC } from './chassis'
import { darkGlass, woodMaterial } from './chassisMaterials'
import { Shell } from './Shell'

/** Grosor del frontal: marco de chapa con los listones de madera delante de la malla. */
const FRONT = 1.2

/** Pata del modelo. */
function FootNorth({ x, z, height }: { x: number; z: number; height: number }) {
  return (
    <group position={[x, 0, z]}>
      {/* Pata de latón (en la versión gris carbón) con su taco de goma */}
      <mesh position-y={height / 2 + 0.1} material={paint('#b8924f', 1, 0.32)} castShadow>
        <cylinderGeometry args={[1.1, 0.8, height - 0.2, 24]} />
      </mesh>
      <mesh position-y={0.05} material={mat.rubber}>
        <cylinderGeometry args={[0.85, 0.85, 0.1, 20]} />
      </mesh>
    </group>
  )
}

/**
 * Fractal North: cuerpo gris carbón, frontal con listones verticales de nogal macizo sobre una malla,
 * techo de malla con filtro que se saca tirando de una lengüeta de piel sintética, conexiones arriba
 * (botón de latón, tira de luz, 2 × USB-A, USB-C y jacks de auriculares y micrófono), cristal oscuro, patas de latón y dos Aspect 14 de serie delante.
 * Por dentro, gris oscuro: cubierta de acero con rejilla sobre la fuente, pasacables pequeños a lo largo del canto
 * de abajo de la placa (sin gomas), ganchos grandes para los cables y dos bandejas de disco delante, bajo la cubierta.
 */
export function FractalNorth() {
  const rig = useRig()
  const look = rig.looks.pcCase
  const { w, h, d, feet: Y0 } = rig.case
  const H = h - Y0
  const ZF = d / 2 - FRONT
  const body = paint(look.body, 0.5, 0.5)
  const inner = paint('#161616', 0.45, 0.6)
  const frame = paint('#1e1e1e', 0.6, 0.42)
  const wood = woodMaterial(look.frontColor)
  const brass = paint('#c9a35a', 1, 0.3)

  // Ventana del frontal: marco fino a los lados, más ancho abajo, y los listones dentro.
  const winW = w - 2
  const winH = H - 3.4
  const winY = 0.5
  const count = Math.round(winW / 1.42)
  const pitch = winW / count
  const ioZ = ZF - 2.6

  return (
    <Shell
      body={body}
      bodyColor={look.body}
      inner={inner}
      frontDepth={FRONT}
      top={{ side: 1.4, rear: 1.2, front: 5.4, pattern: 'hexagonos' }}
      shroud={{ frontCut: 14, vent: 'redondos', frontWall: 'abierta', cutouts: [0.22, 0.42, 0.62].map((at) => ({ x: 2.6, at, w: 2.6, l: 3.4 })) }}
      glass={darkGlass}
      Foot={FootNorth}
    >
      {/* Frontal: marco de chapa, malla negra y listones de nogal */}
      <group position={[0, Y0 + H / 2, ZF]}>
        <Plate size={[w, H]} holes={[{ x: 0, y: winY, w: winW, h: winH, r: 0.15 }]} thickness={0.3} corner={0.25} material={frame} position={[0, 0, 0.15]} />
        {[-1, 1].map((s) => (
          <Rounded key={s} args={[0.25, H, FRONT]} radius={0.1} position={[(s * (w - 0.25)) / 2, 0, FRONT / 2]} material={frame} />
        ))}
        <Perforated size={[winW, winH]} kind="fina" color="#0a0a0a" position={[0, winY, 0.32]} metalness={0.3} />
        {Array.from({ length: count }, (_, i) => (
          <Rounded
            key={i}
            args={[pitch * 0.62, winH - 0.1, FRONT - 0.4]}
            radius={0.12}
            position={[-winW / 2 + pitch * (i + 0.5), winY, 0.4 + (FRONT - 0.4) / 2]}
            material={wood}
          />
        ))}
        {/* Peana inferior del marco, un poco más saliente */}
        <Rounded args={[w, 1.4, FRONT + 0.1]} radius={0.15} position={[0, -H / 2 + 0.7, (FRONT + 0.1) / 2]} material={frame} />
      </group>

      {/* Conexiones del techo: botón de latón con su «F», tira de luz, USB y jacks, casi a ras de la chapa */}
      <group position={[0, h, ioZ]}>
        <Rounded args={[w - 3, 0.06, 2.6]} radius={0.03} position={[0, 0.005, 0]} material={paint('#141414', 0.4, 0.5)} cast={false} />
        <Button position={[-6.9, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} radius={0.85} color="#c9a35a" />
        {/* La «F» grabada en el botón */}
        <group position={[-6.9, 0.17, 0]} rotation-x={-Math.PI / 2}>
          <mesh position={[-0.1, 0, 0]} material={paint('#7a5f2c', 0.9, 0.5)}>
            <planeGeometry args={[0.1, 0.6]} />
          </mesh>
          <mesh position={[0.06, 0.25, 0]} material={paint('#7a5f2c', 0.9, 0.5)}>
            <planeGeometry args={[0.32, 0.1]} />
          </mesh>
          <mesh position={[0.03, 0.02, 0]} material={paint('#7a5f2c', 0.9, 0.5)}>
            <planeGeometry args={[0.26, 0.09]} />
          </mesh>
        </group>
        {/* Tira de luz blanca a lo largo del panel */}
        <mesh position={[0.6, 0.045, 1.05]} material={paint('#fff6e0', 0, 0, 1.6)}>
          <boxGeometry args={[w - 7.5, 0.03, 0.08]} />
        </mesh>
        <UsbA position={[-3.8, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} tongue="#111111" />
        <UsbA position={[-1.8, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} tongue="#111111" />
        <UsbC position={[0.4, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        <Jack position={[2.4, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} ring="#c9a35a" />
        <Jack position={[3.8, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} ring="#c9a35a" />
      </group>

      <DriveCage position={[1, Y0 + 0.1, ZF - 10]} trays={2} material={inner} />
      <CableHooks from={[0, (rig.shroudY ?? 10) + 4, -d / 2 + 5]} to={[0, h - 5, -d / 2 + 5]} count={5} x={rig.boardX - 0.6} />
      {/* Lengüeta de piel sintética para sacar el filtro del techo */}
      <Rounded args={[3.2, 0.12, 2.4]} radius={0.05} position={[0, h + 0.07, -d / 2 + 0.5]} material={paint('#5a3a22', 0, 0.75)} />
      <mesh position={[0, h + 0.14, -d / 2 + 0.2]} material={brass}>
        <boxGeometry args={[1.2, 0.04, 0.3]} />
      </mesh>
    </Shell>
  )
}
