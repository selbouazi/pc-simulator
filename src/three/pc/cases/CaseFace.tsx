import { MeshPhysicalMaterial, type Material } from 'three'
import type { CaseFace as Face, CaseLook } from '../looks'
import { paint } from '../materials'
import { CorsairSails, FanGrill, FrontPanel, Logo, Perforated, Plate, Rounded } from './chassis'

/** Cristal templado del frontal: tintado y fijo (el del lateral se desvanece con el recorrido, este no). */
const frontGlass = new MeshPhysicalMaterial({ color: '#0d1014', transparent: true, opacity: 0.32, roughness: 0.04, metalness: 0.1, depthWrite: false })

/** Rótulo de la marca, con las velas de Corsair si las lleva. */
function FaceLogo({ face, y, z }: { face: Face; y: number; z: number }) {
  const logo = face.logo
  if (!logo) return null
  const width = logo.width ?? 3.6
  return (
    <group position={[0, y, z]}>
      {logo.sails && <CorsairSails position={[-width / 2 - 0.9, 0, 0]} color={logo.color} />}
      <Logo text={logo.text} width={width} spacing={logo.spacing} weight={logo.weight} italic={logo.italic} color={logo.color ?? '#e5e7eb'} position={[logo.sails ? 0.5 : 0, 0, 0]} />
    </group>
  )
}

/** Rendijas verticales a los dos lados: por ahí entra el aire en los frontales lisos. */
function SideSlots({ w, h, depth }: { w: number; h: number; depth: number }) {
  return (
    <group>
      {[-1, 1].map((s) => (
        <Perforated key={s} size={[0.9, h - 3]} kind="ranuras" color="#050506" position={[s * (w / 2 - 0.55), 0, depth - 0.05]} />
      ))}
    </group>
  )
}

/**
 * Frontal de una caja según su ficha (looks.ts): malla con su dibujo, cristal, puerta lisa o la Y de la Torrent.
 * El grupo va en el canto delantero del chasis: su cara de atrás en z = 0 y la de delante en z = depth.
 */
export function CaseFace({ face, look, w, h, depth, frame }: { face: Face; look: CaseLook; w: number; h: number; depth: number; frame: Material }) {
  const color = face.color ?? look.frontColor
  const logoY = -h / 2 + 1.2

  if (face.kind === 'cristal') {
    const band = face.topBand ?? 0
    const glassH = h - band - 0.6
    return (
      <group>
        {/* Marco fino y cristal tintado: detrás se ven los ventiladores y la placa */}
        <Plate size={[w, h]} holes={[{ x: 0, y: -band / 2, w: w - 0.8, h: glassH, r: 0.2 }]} thickness={0.2} corner={0.3} material={frame} position={[0, 0, depth - 0.1]} />
        <mesh position={[0, -band / 2, depth - 0.05]} material={frontGlass} renderOrder={11}>
          <boxGeometry args={[w - 0.8, glassH, 0.4]} />
        </mesh>
        {band > 0 && <Rounded args={[w, band, 0.5]} radius={0.1} position={[0, h / 2 - band / 2, depth - 0.25]} material={paint('#b9bec5', 0.9, 0.28)} />}
        {face.bevel && (
          // Cristal en ángulo en la esquina que une el frontal con el lateral.
          <mesh position={[w / 2 - 1.4, -band / 2, depth - 1.4]} rotation-y={Math.PI / 4} material={frontGlass} renderOrder={11}>
            <boxGeometry args={[4, glassH, 0.3]} />
          </mesh>
        )}
        <FaceLogo face={face} y={band > 0 ? h / 2 - band / 2 : logoY} z={depth + 0.03} />
      </group>
    )
  }

  if (face.kind === 'puerta') {
    // Puerta maciza de aluminio cepillado, separada del chasis por las rendijas de entrada de aire.
    return (
      <group>
        <Rounded args={[w - 2.4, h - 0.3, 0.45]} radius={0.15} position={[0, 0, depth - 0.22]} material={paint(color, 0.85, 0.32)} />
        {face.sideSlots && <SideSlots w={w} h={h} depth={depth - 0.2} />}
        {[-1, 1].map((s) => (
          <Rounded key={s} args={[0.25, h, depth]} radius={0.08} position={[(s * (w - 0.25)) / 2, 0, depth / 2]} material={frame} />
        ))}
        <FaceLogo face={face} y={logoY + 0.4} z={depth + 0.02} />
      </group>
    )
  }

  if (face.kind === 'y') {
    // Malla en toda la cara y, delante, la pieza maciza en Y: un tronco que se abre en dos brazos hacia arriba.
    const fork = h * 0.25
    const arm = Math.hypot(w / 2 - 1.2, h / 2 - fork) + 1
    const angle = Math.atan2(w / 2 - 1.2, h / 2 - fork)
    const solid = paint(color, 0.5, 0.45)
    return (
      <group>
        <FrontPanel size={[w, h]} depth={depth} margin={{ side: 0.6, top: 0.6, bottom: 0.6 }} pattern={face.pattern ?? 'fina'} color="#0b0c0e" frame={frame} />
        <Rounded args={[3, h / 2 + fork, 0.6]} radius={0.25} position={[0, (-h / 2 + fork) / 2, depth + 0.2]} material={solid} />
        {[-1, 1].map((s) => (
          <Rounded
            key={s}
            args={[3, arm, 0.6]}
            radius={0.25}
            position={[(s * (w / 2 - 1.2)) / 2, (fork + h / 2) / 2, depth + 0.2]}
            rotation={[0, 0, -s * angle]}
            material={solid}
          />
        ))}
        <FaceLogo face={face} y={logoY + 0.6} z={depth + 0.52} />
      </group>
    )
  }

  // Malla: marco con su ventana perforada; la Core V1 lleva además la rejilla redonda de su ventilador de 200 mm.
  const margin = face.margin ?? { side: 1, top: 1, bottom: 2.4 }
  const winH = h - margin.top - margin.bottom
  const winY = (margin.bottom - margin.top) / 2
  return (
    <group>
      <FrontPanel size={[w, h]} depth={depth} margin={margin} pattern={face.pattern ?? 'fina'} color={color} frame={frame} />
      {face.sideSlots && <SideSlots w={w} h={h} depth={depth} />}
      {face.fanGrill && <FanGrill size={Math.min(face.fanGrill, w - 2 * margin.side - 0.4, winH - 0.4)} color={look.body} position={[0, winY, depth + 0.02]} />}
      <FaceLogo face={face} y={-h / 2 + margin.bottom / 2} z={depth + 0.02} />
    </group>
  )
}

