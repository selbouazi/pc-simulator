import { RoundedBox } from '@react-three/drei'
import { useMemo, type ReactNode } from 'react'
import { CanvasTexture, DoubleSide, ExtrudeGeometry, MeshStandardMaterial, Path, SRGBColorSpace, Shape, type Material } from 'three'
import type { Vec3 } from '../../../types'
import { mat, paint } from '../materials'
import { createFanGrillAlpha } from '../textures'
import { perforatedMaterial, type Pattern } from './chassisMaterials'

/**
 * Piezas de chapa, plástico y conectores con las que se modela cada caja a mano:
 * paneles con perforaciones, tornillos de mano, puertos USB, botones, ranuras de expansión…
 * Medidas en centímetros, como el resto de la escena.
 */

export type HoleSpec = { x: number; y: number; w: number; h: number; r?: number } | { x: number; y: number; radius: number }

function roundedRect(target: Shape | Path, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2)
  target.moveTo(x - w / 2 + rr, y - h / 2)
  target.lineTo(x + w / 2 - rr, y - h / 2)
  target.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h / 2 + rr)
  target.lineTo(x + w / 2, y + h / 2 - rr)
  target.quadraticCurveTo(x + w / 2, y + h / 2, x + w / 2 - rr, y + h / 2)
  target.lineTo(x - w / 2 + rr, y + h / 2)
  target.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2, y + h / 2 - rr)
  target.lineTo(x - w / 2, y - h / 2 + rr)
  target.quadraticCurveTo(x - w / 2, y - h / 2, x - w / 2 + rr, y - h / 2)
}

/**
 * Chapa recortada: un rectángulo de w × h con huecos rectangulares o redondos (pasacables, hueco del ventilador,
 * del panel trasero, de la fuente…). Está en el plano XY, centrada, con el grosor hacia ±Z.
 */
export function Plate({ size, holes = [], thickness = 0.1, corner = 0.2, material, position, rotation }: { size: [number, number]; holes?: HoleSpec[]; thickness?: number; corner?: number; material: Material; position?: Vec3; rotation?: Vec3 }) {
  const key = JSON.stringify([size, holes, thickness, corner])
  const geometry = useMemo(() => {
    // La clave resume todas las medidas: solo se rehace la geometría si cambian.
    const [[w, h], list, depth, round] = JSON.parse(key) as [[number, number], HoleSpec[], number, number]
    const shape = new Shape()
    roundedRect(shape, 0, 0, w, h, round)
    for (const hole of list) {
      const path = new Path()
      if ('radius' in hole) path.absarc(hole.x, hole.y, hole.radius, 0, Math.PI * 2, true)
      else roundedRect(path, hole.x, hole.y, hole.w, hole.h, hole.r ?? 0.3)
      shape.holes.push(path)
    }
    const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 })
    g.translate(0, 0, -depth / 2)
    return g
  }, [key])
  return <mesh geometry={geometry} material={material} position={position} rotation={rotation} castShadow receiveShadow />
}

/** Plancha perforada (plano de w × h, mirando a +Z antes de girarla). */
export function Perforated({ size, kind, color, position, rotation, metalness }: { size: [number, number]; kind: Pattern; color: string; position?: Vec3; rotation?: Vec3; metalness?: number }) {
  return (
    <mesh position={position} rotation={rotation} material={perforatedMaterial(kind, size[0], size[1], color, metalness)} receiveShadow>
      <planeGeometry args={size} />
    </mesh>
  )
}

/** Caja con las aristas redondeadas (paneles, patas, botones, marcos). */
export function Rounded({ args, radius = 0.3, position, rotation, material, cast = true }: { args: Vec3; radius?: number; position?: Vec3; rotation?: Vec3; material: Material; cast?: boolean }) {
  const r = Math.min(radius, Math.min(...args) / 2 - 0.001)
  return <RoundedBox args={args} radius={Math.max(r, 0.001)} smoothness={3} position={position} rotation={rotation} material={material} castShadow={cast} receiveShadow />
}

/** Tornillo de mano moleteado, con su eje. Por defecto sale hacia +Z; en la pared trasera se gira hacia -Z. */
export function ThumbScrew({ position, rotation = [Math.PI / 2, 0, 0], color = '#1b1c1f' }: { position: Vec3; rotation?: Vec3; color?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position-y={0.32} material={paint(color, 0.7, 0.35)} castShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.42, 18]} />
      </mesh>
      <mesh position-y={0.55} material={paint(color, 0.7, 0.3)}>
        <cylinderGeometry args={[0.36, 0.42, 0.06, 18]} />
      </mesh>
      <mesh position-y={0.06} material={mat.nickel}>
        <cylinderGeometry args={[0.16, 0.16, 0.12, 10]} />
      </mesh>
    </group>
  )
}

/** Tornillo pequeño de cabeza redonda. Mira a +Z por defecto. */
export function PanScrew({ position, rotation = [Math.PI / 2, 0, 0] }: { position: Vec3; rotation?: Vec3 }) {
  return (
    <mesh position={position} rotation={rotation} material={mat.nickel}>
      <cylinderGeometry args={[0.24, 0.27, 0.1, 14]} />
    </mesh>
  )
}

/** Agujero oscuro en la chapa (pasacables, huecos): una lámina negra con las esquinas redondeadas. */
export function Hole({ size, position, rotation, rubber = false }: { size: [number, number]; position: Vec3; rotation?: Vec3; rubber?: boolean }) {
  return (
    <group position={position} rotation={rotation}>
      <Rounded args={[size[0], size[1], 0.04]} radius={Math.min(size[0], size[1]) * 0.35} material={paint('#030304', 0, 1)} cast={false} />
      {rubber && <Rounded args={[size[0] + 0.25, size[1] + 0.25, 0.03]} radius={Math.min(size[0], size[1]) * 0.4} position={[0, 0, -0.02]} material={mat.rubber} cast={false} />}
    </group>
  )
}

// ------------------------------------------------------------------ panel de conexiones

/** Puerto USB-A: marco metálico con la lengüeta de plástico dentro. Mira a +Z. */
export function UsbA({ position, rotation, tongue = '#1e3a8a' }: { position: Vec3; rotation?: Vec3; tongue?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh material={mat.nickel}>
        <boxGeometry args={[1.3, 0.5, 0.06]} />
      </mesh>
      <mesh position-z={0.01} material={paint('#050506', 0, 1)}>
        <planeGeometry args={[1.2, 0.42]} />
      </mesh>
      <mesh position={[0, 0.08, 0.02]} material={paint(tongue, 0.1, 0.5)}>
        <planeGeometry args={[1.05, 0.14]} />
      </mesh>
    </group>
  )
}

/** Puerto USB-C (óvalo). Mira a +Z. */
export function UsbC({ position, rotation }: { position: Vec3; rotation?: Vec3 }) {
  return (
    <group position={position} rotation={rotation}>
      <Rounded args={[0.9, 0.32, 0.06]} radius={0.15} material={mat.nickel} cast={false} />
      <Rounded args={[0.78, 0.2, 0.06]} radius={0.09} position={[0, 0, 0.012]} material={paint('#050506', 0, 1)} cast={false} />
    </group>
  )
}

/** Jack de audio de 3,5 mm. Mira a +Z. */
export function Jack({ position, rotation, ring = '#27272a' }: { position: Vec3; rotation?: Vec3; ring?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh rotation-x={Math.PI / 2} material={paint(ring, 0.6, 0.4)}>
        <cylinderGeometry args={[0.3, 0.3, 0.06, 20]} />
      </mesh>
      <mesh position-z={0.035} material={paint('#050506', 0, 1)}>
        <circleGeometry args={[0.17, 20]} />
      </mesh>
    </group>
  )
}

/** Botón redondo (encendido o reset), opcionalmente con aro de luz. Mira a +Z. */
export function Button({ position, rotation, radius, color, led }: { position: Vec3; rotation?: Vec3; radius: number; color: string; led?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh rotation-x={Math.PI / 2} position-z={0.06} material={paint(color, 0.85, 0.28)} castShadow>
        <cylinderGeometry args={[radius, radius, 0.14, 40]} />
      </mesh>
      {led && (
        <mesh position-z={0.02} material={paint(led, 0, 0, 2.4)}>
          <ringGeometry args={[radius + 0.02, radius + 0.12, 40]} />
        </mesh>
      )}
    </group>
  )
}

// ------------------------------------------------------------------ trasera

/**
 * Ranuras de expansión en la pared trasera: marco, tapas con rendijas, sus tornillos de mano
 * y, si las hay, ranuras verticales al lado (para montar la gráfica en vertical).
 */
export function ExpansionSlots({ x, yTop, z, count, vertical = 0, body }: { x: number; yTop: number; z: number; count: number; vertical?: number; body: Material }) {
  const pitch = 2.03
  const covers = Array.from({ length: count }, (_, i) => yTop - i * pitch)
  return (
    <group>
      {/* Marco de chapa alrededor de las ranuras */}
      <mesh position={[x, yTop - ((count - 1) * pitch) / 2, z - 0.03]} material={body}>
        <boxGeometry args={[13.4, count * pitch + 1.4, 0.06]} />
      </mesh>
      {covers.map((y) => (
        <group key={y}>
          <mesh position={[x - 0.4, y, z - 0.08]} material={mat.brushed}>
            <boxGeometry args={[11, 1.6, 0.05]} />
          </mesh>
          <Perforated size={[8.4, 0.9]} kind="ranuras" color="#24282e" position={[x - 0.9, y, z - 0.11]} rotation={[0, Math.PI, 0]} />
          <ThumbScrew position={[x + 5.7, y, z - 0.08]} rotation={[-Math.PI / 2, 0, 0]} />
        </group>
      ))}
      {Array.from({ length: vertical }, (_, i) => (
        <group key={i} position={[x + 8.6 + i * 2.03, yTop - ((count - 1) * pitch) / 2, z - 0.08]}>
          <mesh material={mat.brushed}>
            <boxGeometry args={[1.6, count * pitch - 1, 0.05]} />
          </mesh>
          <Perforated size={[0.9, count * pitch - 3]} kind="ranuras" color="#24282e" position={[0, 0, -0.03]} rotation={[0, Math.PI, 0]} />
        </group>
      ))}
    </group>
  )
}

/** Hueco de un ventilador en la chapa: rejilla de agujeros redondos dentro de un círculo. Mira a +Z. */
export function FanGrill({ size, position, rotation, color }: { size: number; position: Vec3; rotation?: Vec3; color: string }) {
  const material = useMemo(() => new MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.45, alphaMap: createFanGrillAlpha(), alphaTest: 0.5, side: DoubleSide }), [color])
  return (
    <mesh position={position} rotation={rotation} material={material}>
      <planeGeometry args={[size, size]} />
    </mesh>
  )
}

/** Grupo que se coloca en una esquina de la caja; solo ayuda a leer el JSX de cada modelo. */
export function At({ position, rotation, children }: { position: Vec3; rotation?: Vec3; children: ReactNode }) {
  return (
    <group position={position} rotation={rotation}>
      {children}
    </group>
  )
}

// ------------------------------------------------------------------ piezas compuestas

export type IoItem =
  | { kind: 'encendido'; x: number; radius?: number; color?: string; led?: string; z?: number }
  | { kind: 'reset' | 'boton'; x: number; radius?: number; color?: string; z?: number }
  | { kind: 'cuadrado'; x: number; side: number; color?: string; led?: string; z?: number }
  | { kind: 'usba'; x: number; tongue?: string; z?: number; vertical?: boolean }
  | { kind: 'usbc'; x: number; z?: number; vertical?: boolean }
  | { kind: 'jack'; x: number; ring?: string; z?: number }
  | { kind: 'testigo'; x: number; color?: string; z?: number }

/**
 * Panel de conexiones: botones, USB, jacks y testigos en fila sobre una placa oscura.
 * Mira a +Y (para el techo); para un frontal se gira [π/2, 0, 0].
 */
export function IoRow({ items, plate, position, rotation }: { items: IoItem[]; plate?: { size: [number, number]; material: Material }; position: Vec3; rotation?: Vec3 }) {
  const up: Vec3 = [-Math.PI / 2, 0, 0]
  const upTurned: Vec3 = [-Math.PI / 2, 0, Math.PI / 2]
  return (
    <group position={position} rotation={rotation}>
      {plate && <Rounded args={[plate.size[0], 0.07, plate.size[1]]} radius={0.035} position={[0, 0.005, 0]} material={plate.material} cast={false} />}
      {items.map((item) => {
        const at = (lift: number): Vec3 => [item.x, lift, item.z ?? 0]
        const key = `${item.kind}${item.x}${item.z ?? 0}`
        switch (item.kind) {
          case 'encendido':
            return <Button key={key} position={at(0.02)} rotation={up} radius={item.radius ?? 0.7} color={item.color ?? '#1c1d20'} led={item.led} />
          case 'reset':
          case 'boton':
            return <Button key={key} position={at(0.02)} rotation={up} radius={item.radius ?? 0.28} color={item.color ?? '#1c1d20'} />
          case 'cuadrado':
            return (
              <group key={key} position={at(0.02)}>
                <Rounded args={[item.side, 0.16, item.side]} radius={0.06} position-y={0.08} material={paint(item.color ?? '#1c1d20', 0.7, 0.35)} />
                {item.led && <Rounded args={[item.side + 0.18, 0.05, item.side + 0.18]} radius={0.05} material={paint(item.led, 0, 0, 2.2)} cast={false} />}
              </group>
            )
          case 'usba':
            return <UsbA key={key} position={at(0.05)} rotation={item.vertical ? upTurned : up} tongue={item.tongue} />
          case 'usbc':
            return <UsbC key={key} position={at(0.05)} rotation={item.vertical ? upTurned : up} />
          case 'jack':
            return <Jack key={key} position={at(0.05)} rotation={up} ring={item.ring} />
          case 'testigo':
            return (
              <mesh key={key} position={at(0.06)} rotation={up} material={paint(item.color ?? '#ffffff', 0, 0, 2)}>
                <circleGeometry args={[0.1, 12]} />
              </mesh>
            )
        }
      })}
    </group>
  )
}

/**
 * Frontal desmontable de w × h: marco liso (márgenes a los lados, arriba y abajo), chapa perforada en la ventana,
 * filtro de polvo detrás, cantos doblados hacia el chasis y la rendija que lo separa.
 * Su cara de atrás queda en z = 0 y la de delante en z = depth.
 */
export function FrontPanel({
  size: [w, h],
  depth,
  margin,
  pattern,
  color,
  frame,
  filter = true,
  corner = 0.35,
}: {
  size: [number, number]
  depth: number
  margin: { side: number; top: number; bottom: number }
  pattern: Pattern
  color: string
  frame: Material
  filter?: boolean
  corner?: number
}) {
  const winW = w - 2 * margin.side
  const winH = h - margin.top - margin.bottom
  const winY = (margin.bottom - margin.top) / 2
  return (
    <group>
      <Plate size={[w, h]} holes={[{ x: 0, y: winY, w: winW, h: winH, r: 0.5 }]} thickness={0.22} corner={corner} material={frame} position={[0, 0, depth - 0.11]} />
      <Perforated size={[winW, winH]} kind={pattern} color={color} position={[0, winY, depth - 0.16]} />
      {filter && <Perforated size={[winW, winH]} kind="fina" color="#08090a" position={[0, winY, Math.max(0.1, depth - 0.55)]} metalness={0.1} />}
      {[-1, 1].map((s) => (
        <Rounded key={`x${s}`} args={[0.2, h, depth]} radius={0.08} position={[(s * (w - 0.2)) / 2, 0, depth / 2]} material={frame} />
      ))}
      {[-1, 1].map((s) => (
        <Rounded key={`y${s}`} args={[w, 0.2, depth]} radius={0.08} position={[0, (s * (h - 0.2)) / 2, depth / 2]} material={frame} />
      ))}
      <Plate size={[w - 0.1, h - 0.1]} holes={[{ x: 0, y: 0, w: w - 1.2, h: h - 1.2, r: 0.3 }]} thickness={0.04} material={paint('#020203', 0, 1)} position={[0, 0, 0.02]} />
    </group>
  )
}

/** Tira de luz (LED difuso). */
export function LightStrip({ size, color, position, rotation, intensity = 2 }: { size: Vec3; color: string; position: Vec3; rotation?: Vec3; intensity?: number }) {
  return <Rounded args={size} radius={Math.min(...size) * 0.45} position={position} rotation={rotation} material={paint(color, 0, 0, intensity)} cast={false} />
}

/**
 * Logotipo o rótulo de la marca dibujado en una textura (con las fuentes del sistema, sin descargar nada).
 * Plano de `width` cm de ancho mirando a +Z; el alto sale de la proporción del texto.
 */
export function Logo({
  text,
  width,
  color = '#e5e7eb',
  weight = 700,
  font = 'Arial, Helvetica, sans-serif',
  spacing = 0,
  italic = false,
  glow = 0,
  position,
  rotation,
}: {
  text: string
  width: number
  color?: string
  weight?: number
  font?: string
  /** Separación entre letras, en fracción del alto. */
  spacing?: number
  italic?: boolean
  /** Brillo propio (logotipos iluminados). */
  glow?: number
  position?: Vec3
  rotation?: Vec3
}) {
  const { material, aspect } = useMemo(() => {
    const size = 96
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
    const style = `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`
    ctx.font = style
    const gap = spacing * size
    const chars = [...text]
    const textW = chars.reduce((sum, ch) => sum + ctx.measureText(ch).width, 0) + gap * (chars.length - 1)
    canvas.width = Math.ceil(textW + size * 0.2)
    canvas.height = Math.ceil(size * 1.25)
    ctx.font = style
    ctx.fillStyle = '#ffffff'
    ctx.textBaseline = 'middle'
    let x = size * 0.1
    for (const ch of chars) {
      ctx.fillText(ch, x, canvas.height / 2)
      x += ctx.measureText(ch).width + gap
    }
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
    const m = new MeshStandardMaterial({ color, alphaMap: map, transparent: true, depthWrite: false, metalness: 0.3, roughness: 0.45, emissive: color, emissiveIntensity: glow, polygonOffset: true, polygonOffsetFactor: -2 })
    return { material: m, aspect: canvas.height / canvas.width }
  }, [text, color, weight, font, spacing, italic, glow])
  return (
    <mesh position={position} rotation={rotation} material={material}>
      <planeGeometry args={[width, width * aspect]} />
    </mesh>
  )
}

/** Jaula de discos de 3,5″ con sus bandejas (bajo la cubierta, delante). */
export function DriveCage({ position, trays, material }: { position: Vec3; trays: number; material: Material }) {
  const h = trays * 3 + 0.6
  return (
    <group position={position}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 5.4, h / 2, 0]} material={material}>
          <boxGeometry args={[0.1, h, 14.5]} />
        </mesh>
      ))}
      <mesh position={[0, h, 0]} material={material}>
        <boxGeometry args={[10.9, 0.1, 14.5]} />
      </mesh>
      {Array.from({ length: trays }, (_, i) => (
        <group key={i} position={[0, 0.5 + i * 3 + 1.3, 0]}>
          <Rounded args={[10.6, 2.6, 14.6]} radius={0.15} material={paint('#1b1c1f', 0.1, 0.7)} />
          <Rounded args={[8, 1, 0.3]} radius={0.12} position={[0, 0, 7.4]} material={paint('#26272b', 0.1, 0.6)} />
        </group>
      ))}
    </group>
  )
}

/** Fila de ganchos de chapa para atar cables (a lo largo de la bandeja). */
export function CableHooks({ from, to, count, x }: { from: Vec3; to: Vec3; count: number; x: number }) {
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const t = count === 1 ? 0.5 : i / (count - 1)
        return (
          <mesh key={i} position={[x, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t]} material={mat.brushed}>
            <torusGeometry args={[0.35, 0.07, 6, 12, Math.PI]} />
          </mesh>
        )
      })}
    </group>
  )
}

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

/** Las tres velas del logo de Corsair (en el plano XY, mirando a +Z). */
export function CorsairSails({ position, scale = 1, color = '#e5e7eb' }: { position?: Vec3; scale?: number; color?: string }) {
  return (
    <group position={position} scale={scale}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[i * 0.28 - 0.28, 0.02 * i, 0]} material={paint(color, 0.3, 0.45)}>
          <shapeGeometry args={[sail(0.5 + i * 0.08)]} />
        </mesh>
      ))}
    </group>
  )
}
