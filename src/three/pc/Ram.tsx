import { useMemo, type ReactNode } from 'react'
import { CanvasTexture, ExtrudeGeometry, MeshStandardMaterial, SRGBColorSpace, Shape, type Material } from 'three'
import type { RamKit } from '../../catalog/types'
import type { Vec3 } from '../../types'
import { Logo } from './cases/chassis'
import type { RamLook } from './looks'
import { mat, paint } from './materials'
import { RAM_BOTTOM as BOTTOM } from './rig'
import { useRig } from './rigContext'

/**
 * Módulos de memoria modelados a mano, kit por kit, a partir de fotos y reseñas.
 *
 * Cada módulo se dibuja en su propio marco: x sube desde el borde de los contactos hacia el canto de arriba
 * (hacia el cristal), y corre a lo largo del módulo y z es el grosor (la cara +z mira al frontal de la caja).
 */

const LENGTH = 13.3
const HALF = LENGTH / 2
/** Altura de la placa del módulo (31,25 mm en DDR4 y DDR5). */
const PCB = 3.12
/** Donde empieza el disipador: por debajo asoman la placa y los contactos. */
const X0 = 0.45

type P = [number, number]

// ------------------------------------------------------------------ piezas

/** Chapa con el contorno dado (x, y), extruida en z: el perfil de cada disipador. */
function Profile({ points, z, depth = 0.1, material }: { points: P[]; z: number; depth?: number; material: Material }) {
  const key = JSON.stringify(points)
  const geometry = useMemo(() => {
    const list = JSON.parse(key) as P[]
    const shape = new Shape()
    list.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
    const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: false })
    g.translate(0, 0, -depth / 2)
    return g
  }, [key, depth])
  return <mesh geometry={geometry} material={material} position-z={z} castShadow receiveShadow />
}

/** Las dos caras del disipador con el mismo perfil. */
function Spreader({ points, material, gap = 0.07, depth = 0.1 }: { points: P[]; material: Material; gap?: number; depth?: number }) {
  return (
    <group>
      {[-1, 1].map((s) => (
        <Profile key={s} points={points} z={s * (gap + depth / 2)} depth={depth} material={material} />
      ))}
    </group>
  )
}

/**
 * Algo pegado a una cara del módulo, en coordenadas de «leer»: a lo largo del texto (a) y hacia el canto de arriba (b).
 * El texto se lee con los contactos abajo, como en la vida real.
 */
function OnSide({ side, a, b, z, children }: { side: 1 | -1; a: number; b: number; z: number; children: ReactNode }) {
  return side > 0 ? (
    <group position={[b, -a, z]} rotation={[0, 0, -Math.PI / 2]}>
      {children}
    </group>
  ) : (
    <group position={[b, a, -z]} rotation={[0, Math.PI, Math.PI / 2]}>
      {children}
    </group>
  )
}

/** Algo en el canto de arriba del módulo (lo que se ve a través del cristal). */
function OnTop({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <group position={[x, y, 0]} rotation={[0, Math.PI / 2, Math.PI / 2]}>
      {children}
    </group>
  )
}

/** Placa del módulo con sus contactos dorados partidos por la muesca. */
function Board({ height, material, ddr5 }: { height: number; material: Material; ddr5: boolean }) {
  // La muesca de DDR5 está casi en el centro; la de DDR4, algo más desplazada.
  const notch = ddr5 ? 0.35 : 0.75
  return (
    <group>
      <mesh position={[height / 2, 0, 0]} material={material} castShadow receiveShadow>
        <boxGeometry args={[height, LENGTH, 0.1]} />
      </mesh>
      {[
        [-HALF + 0.3, notch - 0.1],
        [notch + 0.1, HALF - 0.3],
      ].map(([y0, y1]) => (
        <mesh key={y0} position={[0.17, (y0 + y1) / 2, 0]} material={mat.gold}>
          <boxGeometry args={[0.3, y1 - y0, 0.11]} />
        </mesh>
      ))}
    </group>
  )
}

// ------------------------------------------------------------------ texturas

const textures = new Map<string, MeshStandardMaterial>()
function canvasMaterial(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, options: { metalness?: number; roughness?: number } = {}) {
  if (!textures.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    draw(canvas.getContext('2d') as CanvasRenderingContext2D)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
    textures.set(key, new MeshStandardMaterial({ map, metalness: options.metalness ?? 0.1, roughness: options.roughness ?? 0.55, polygonOffset: true, polygonOffsetFactor: -2 }))
  }
  return textures.get(key) as MeshStandardMaterial
}

/** Pegatina de características: la marca arriba y las cifras del kit debajo. */
function sticker(brand: string, brandColor: string, ram: RamKit, code: string) {
  return canvasMaterial(`pegatina|${brand}|${ram.id}`, 512, 128, (ctx) => {
    ctx.fillStyle = '#eceef0'
    ctx.fillRect(0, 0, 512, 128)
    ctx.fillStyle = brandColor
    ctx.font = '800 38px Arial, sans-serif'
    ctx.fillText(brand, 16, 44)
    ctx.fillStyle = '#1b1d20'
    ctx.font = '600 22px Arial, sans-serif'
    ctx.fillText(code, 16, 78)
    ctx.font = '500 19px Arial, sans-serif'
    ctx.fillText(`${ram.capacity / ram.modules}GB ${ram.type}-${ram.speed} CL${ram.cl} ${ram.profile === 'JEDEC' ? '1.2V' : ram.type === 'DDR5' ? '1.35V' : '1.35V'}`, 16, 106)
    // Código de barras
    for (let i = 0; i < 46; i++) {
      ctx.fillRect(330 + i * 3.6, 20, i % 3 ? 1.4 : 2.4, 46)
    }
    ctx.fillStyle = '#6b7280'
    ctx.font = '500 14px Arial, sans-serif'
    ctx.fillText('MADE IN TAIWAN', 360, 112)
  })
}

/** Triángulos que crecen hacia el centro (Vengeance DDR5). */
function triangles(color: string) {
  return canvasMaterial(
    `triangulos|${color}`,
    1024,
    256,
    (ctx) => {
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 1024, 256)
      const cols = 26
      for (let i = 0; i < cols; i++) {
        const cx = (i + 0.5) * (1024 / cols)
        const grow = 1 - Math.abs(cx - 512) / 512
        const size = 10 + grow * 46
        for (let row = 0; row < 3; row++) {
          const cy = 50 + row * 78
          const up = (i + row) % 2 === 0
          ctx.beginPath()
          ctx.moveTo(cx - size / 2, cy + (up ? size / 2 : -size / 2))
          ctx.lineTo(cx + size / 2, cy + (up ? size / 2 : -size / 2))
          ctx.lineTo(cx, cy + (up ? -size / 2 : size / 2))
          ctx.closePath()
          ctx.fillStyle = 'rgba(255,255,255,0.1)'
          ctx.fill()
          ctx.strokeStyle = 'rgba(255,255,255,0.16)'
          ctx.lineWidth = 2
          ctx.stroke()
        }
      }
    },
    { metalness: 0.5, roughness: 0.6 },
  )
}

/** Aluminio cepillado claro con brillo en líneas. */
function brushedLight(color: string) {
  return canvasMaterial(
    `cepillado|${color}`,
    512,
    128,
    (ctx) => {
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 512, 128)
      for (let i = 0; i < 500; i++) {
        const y = (i * 53) % 128
        ctx.strokeStyle = `rgba(255,255,255,${0.04 + ((i * 7) % 10) / 120})`
        ctx.beginPath()
        ctx.moveTo((i * 37) % 512, y)
        ctx.lineTo(((i * 37) % 512) + 80 + (i % 5) * 30, y)
        ctx.stroke()
      }
    },
    { metalness: 0.85, roughness: 0.3 },
  )
}

// ------------------------------------------------------------------ kits

interface KitProps {
  H: number
  look: RamLook
  ram: RamKit
}

/** Sin disipador: placa verde con ocho chips en una cara y la pegatina en la otra (Kingston ValueRAM, Crucial). */
function BareModule({ H, look, ram, brand, brandColor, code }: KitProps & { brand: string; brandColor: string; code: string }) {
  const pcb = paint(look.spreader, 0.1, 0.5)
  const label = sticker(brand, brandColor, ram, code)
  const chips = Array.from({ length: 8 }, (_, i) => -HALF + 0.75 + i * ((LENGTH - 1.5) / 7))
  return (
    <group>
      <Board height={H} material={pcb} ddr5={ram.type === 'DDR5'} />
      {chips.map((y) => (
        <mesh key={y} position={[1.75, y, 0.09]} material={mat.chip} castShadow>
          <boxGeometry args={[1.05, 0.92, 0.08]} />
        </mesh>
      ))}
      {/* Resistencias y condensadores diminutos junto a los contactos */}
      {Array.from({ length: 18 }, (_, i) => (
        <mesh key={i} position={[0.72, -HALF + 0.5 + i * 0.72, 0.07]} material={i % 3 ? mat.chip : mat.gold}>
          <boxGeometry args={[0.12, 0.2, 0.05]} />
        </mesh>
      ))}
      {/* Chip SPD con el perfil del módulo */}
      <mesh position={[2.75, HALF - 1.6, 0.08]} material={mat.chip}>
        <boxGeometry args={[0.35, 0.45, 0.06]} />
      </mesh>
      <OnSide side={-1} a={0} b={1.85} z={0.051}>
        <mesh material={label}>
          <planeGeometry args={[LENGTH * 0.62, 1.55]} />
        </mesh>
      </OnSide>
    </group>
  )
}

/** Corsair Vengeance LPX: disipador bajo de aluminio negro con el canto superior doblado, «VENGEANCE LPX» en blanco y amarillo. */
function VengeanceLpx({ H, look, ram }: KitProps) {
  const body = paint(look.spreader, 0.6, 0.45)
  const facet = paint('#1b1c1f', 0.6, 0.38)
  const profile: P[] = [
    [X0, -HALF + 0.1],
    [X0, HALF - 0.1],
    [H - 0.55, HALF - 0.1],
    [H, HALF - 0.75],
    [H, -HALF + 0.75],
    [H - 0.55, -HALF + 0.1],
  ]
  return (
    <group>
      <Board height={PCB} material={mat.pcbBlack} ddr5={false} />
      <Spreader points={profile} material={body} />
      {/* Canto superior doblado que une las dos chapas */}
      <mesh position={[H - 0.05, 0, 0]} material={body}>
        <boxGeometry args={[0.1, LENGTH - 1.5, 0.34]} />
      </mesh>
      {/* Facetas en ángulo de la cara con el logo */}
      <Profile points={[[X0 + 0.5, -HALF + 1.2], [X0 + 0.5, HALF - 1.2], [H - 0.7, HALF - 2], [H - 0.7, -HALF + 2]]} z={0.19} depth={0.04} material={facet} />
      <OnSide side={1} a={-0.9} b={1.75} z={0.22}>
        <Logo text="VENGEANCE" width={5.4} spacing={0.08} weight={800} color="#e5e7eb" />
      </OnSide>
      <OnSide side={1} a={2.9} b={1.75} z={0.22}>
        <Logo text="LPX" width={1.5} weight={800} italic color={look.accent} />
      </OnSide>
      <OnSide side={-1} a={0} b={1.8} z={0.18}>
        <mesh material={sticker('CORSAIR', '#111214', ram, `CMK${ram.capacity}GX4M2E${ram.speed}C${ram.cl}`)}>
          <planeGeometry args={[LENGTH * 0.55, 1.45]} />
        </mesh>
      </OnSide>
      <OnTop x={H + 0.005} y={0}>
        <Logo text="CORSAIR" width={1.5} spacing={0.18} weight={700} color="#e5e7eb" />
      </OnTop>
    </group>
  )
}

/** G.Skill Ripjaws V: perfil en forma de aleta (bajo en un extremo, alto en el resto) y una placa superpuesta con el logo. */
function RipjawsV({ H, look, ram }: KitProps) {
  const body = paint(look.spreader, 0.55, 0.4)
  const plate = paint('#8f0d15', 0.55, 0.42)
  const profile: P[] = [
    [X0, -HALF + 0.1],
    [X0, HALF - 0.1],
    [H - 0.3, HALF - 0.1],
    [H, HALF - 0.45],
    [H, -HALF + 4.4],
    [H - 1.05, -HALF + 3.1],
    [H - 1.05, -HALF + 0.1],
  ]
  return (
    <group>
      <Board height={PCB} material={mat.pcbBlack} ddr5={false} />
      <Spreader points={profile} material={body} />
      {/* Placa en relieve, abajo a la izquierda, con «RIPJAWS V» */}
      {[-1, 1].map((s) => (
        <Profile
          key={s}
          points={[
            [X0 + 0.35, -HALF + 0.35],
            [X0 + 0.35, HALF - 3.2],
            [H - 1.55, HALF - 4],
            [H - 1.55, -HALF + 0.35],
          ]}
          z={s * 0.2}
          depth={0.06}
          material={plate}
        />
      ))}
      <OnSide side={1} a={-1.5} b={1.75} z={0.235}>
        <Logo text="RIPJAWS V" width={4.6} spacing={0.06} weight={800} italic color="#111214" />
      </OnSide>
      <OnSide side={1} a={-4.7} b={1.75} z={0.235}>
        <Logo text="G.SKILL" width={1.4} weight={700} color="#f4f4f5" />
      </OnSide>
      <OnSide side={-1} a={0} b={2.3} z={0.18}>
        <mesh material={sticker('G.SKILL', '#b3121c', ram, `F4-${ram.speed}C${ram.cl}D-${ram.capacity}GVKC`)}>
          <planeGeometry args={[LENGTH * 0.5, 1.4]} />
        </mesh>
      </OnSide>
      <mesh position={[H - 0.05, 2.3, 0]} material={body}>
        <boxGeometry args={[0.1, LENGTH - 5.1, 0.34]} />
      </mesh>
      <OnTop x={H + 0.005} y={2.3}>
        <Logo text="G.SKILL" width={1.4} weight={800} color="#f4f4f5" />
      </OnTop>
    </group>
  )
}

/** Kingston FURY Beast DDR5: negro, bajo, con una esquina recortada y una faceta en ángulo con «FURY» en plata. */
function FuryBeast({ H, look, ram }: KitProps) {
  const body = paint(look.spreader, 0.6, 0.42)
  const facet = paint('#202125', 0.65, 0.35)
  const profile: P[] = [
    [X0, -HALF + 0.1],
    [X0, HALF - 0.1],
    [H, HALF - 0.1],
    [H, -HALF + 2.4],
    [H - 0.4, -HALF + 1.7],
    [H - 0.4, -HALF + 0.1],
  ]
  return (
    <group>
      <Board height={PCB} material={mat.pcbBlack} ddr5 />
      <Spreader points={profile} material={body} />
      <mesh position={[H - 0.05, 1, 0]} material={body}>
        <boxGeometry args={[0.1, LENGTH - 2.6, 0.34]} />
      </mesh>
      <Profile points={[[X0 + 0.35, -1.6], [X0 + 0.35, HALF - 0.4], [H - 0.35, HALF - 0.4], [H - 0.35, -0.2]]} z={0.19} depth={0.04} material={facet} />
      <OnSide side={1} a={2.8} b={1.95} z={0.215}>
        <Logo text="FURY" width={2.9} spacing={0.06} weight={900} italic color={look.accent} />
      </OnSide>
      <OnSide side={1} a={-3.6} b={1.4} z={0.175}>
        <Logo text="BEAST DDR5" width={2.6} spacing={0.1} weight={700} color="#e5e7eb" />
      </OnSide>
      <OnSide side={-1} a={0} b={1.9} z={0.18}>
        <mesh material={sticker('Kingston FURY', '#111214', ram, `KF5${String(ram.speed).slice(0, 2)}C${ram.cl}BBK2-${ram.capacity}`)}>
          <planeGeometry args={[LENGTH * 0.55, 1.4]} />
        </mesh>
      </OnSide>
    </group>
  )
}

/** Corsair Vengeance DDR5: negro mate, triángulos que crecen hacia el centro y una placa de aluminio cepillado con «VENGEANCE». */
function VengeanceDdr5({ H, look, ram }: KitProps) {
  const body = paint(look.spreader, 0.55, 0.55)
  const pattern = triangles(look.spreader)
  const brushed = brushedLight('#7d838b')
  const profile: P[] = [
    [X0, -HALF + 0.1],
    [X0, HALF - 0.1],
    [H - 0.25, HALF - 0.1],
    [H, HALF - 0.35],
    [H, -HALF + 0.35],
    [H - 0.25, -HALF + 0.1],
  ]
  const faceH = H - X0 - 0.2
  return (
    <group>
      <Board height={PCB} material={mat.pcbBlack} ddr5 />
      <Spreader points={profile} material={body} />
      <mesh position={[H - 0.05, 0, 0]} material={body}>
        <boxGeometry args={[0.1, LENGTH - 0.7, 0.34]} />
      </mesh>
      {[1, -1].map((s) => (
        <OnSide key={s} side={s as 1 | -1} a={0} b={X0 + 0.1 + faceH / 2} z={0.171}>
          <mesh material={pattern}>
            <planeGeometry args={[LENGTH - 0.4, faceH]} />
          </mesh>
        </OnSide>
      ))}
      {/* Placa cepillada del centro con el nombre */}
      <OnSide side={1} a={0} b={2.05} z={0.19}>
        <mesh material={brushed}>
          <planeGeometry args={[5.4, 1.1]} />
        </mesh>
        <group position-z={0.01}>
          <Logo text="VENGEANCE" width={4.2} spacing={0.12} weight={800} color="#f4f4f5" />
        </group>
        <mesh position={[0, -0.47, 0.01]} material={paint(look.accent, 0.2, 0.5, 0.2)}>
          <planeGeometry args={[1.2, 0.06]} />
        </mesh>
      </OnSide>
      <OnSide side={-1} a={0} b={1.9} z={0.19}>
        <mesh material={sticker('CORSAIR', '#111214', ram, `CMK${ram.capacity}GX5M2B${ram.speed}C${ram.cl}`)}>
          <planeGeometry args={[LENGTH * 0.55, 1.4]} />
        </mesh>
      </OnSide>
      <OnTop x={H + 0.005} y={0}>
        <Logo text="CORSAIR" width={1.5} spacing={0.18} weight={700} color="#f4f4f5" />
      </OnTop>
    </group>
  )
}

/**
 * G.Skill Trident Z5 RGB: aluminio plateado con alas que suben en los extremos, una franja de aluminio cepillado negro
 * a lo largo con «TRIDENT Z5» en la esquina y, entre las dos chapas, la barra difusora de la luz con «G.SKILL» encima.
 */
function TridentZ5({ H, look, ram }: KitProps) {
  const body = paint(look.spreader, 0.85, 0.28)
  const band = brushedLight('#1c1d20')
  const lightColor = look.light ?? '#a5b4fc'
  const diffuser = useMemo(() => paint(lightColor, 0, 0.35, 0.75), [lightColor])
  const profile: P[] = [
    [X0, -HALF + 0.1],
    [X0, HALF - 0.1],
    [H, HALF - 0.1],
    [H, HALF - 0.6],
    [H - 0.75, HALF - 2.6],
    [H - 0.75, -HALF + 2.6],
    [H, -HALF + 0.6],
    [H, -HALF + 0.1],
  ]
  return (
    <group>
      <Board height={PCB} material={mat.pcbBlack} ddr5 />
      <Spreader points={profile} material={body} />
      {/* Barra difusora entre las dos chapas */}
      <mesh position={[H - 0.55, 0, 0]} material={diffuser}>
        <boxGeometry args={[0.9, LENGTH - 0.5, 0.14]} />
      </mesh>
      {/* Franja negra cepillada con los cantos en diagonal */}
      {[-1, 1].map((s) => (
        <Profile
          key={s}
          points={[
            [1.15, -HALF + 0.6],
            [1.15, HALF - 0.6],
            [2.55, HALF - 1.4],
            [2.55, -HALF + 1.4],
          ]}
          z={s * 0.195}
          depth={0.05}
          material={paint('#1c1d20', 0.8, 0.32)}
        />
      ))}
      <OnSide side={1} a={0} b={1.85} z={0.222}>
        <mesh material={band}>
          <planeGeometry args={[LENGTH - 2.8, 1.3]} />
        </mesh>
      </OnSide>
      <OnSide side={1} a={3.4} b={1.85} z={0.228}>
        <Logo text="TRIDENT Z5" width={3} spacing={0.1} weight={700} color={look.spreader} />
      </OnSide>
      <OnSide side={-1} a={0} b={1.85} z={0.222}>
        <mesh material={sticker('G.SKILL', '#111214', ram, `F5-${ram.speed}J${ram.cl}${ram.cl + 8}G${ram.capacity / 2}GX2-TZ5RS`)}>
          <planeGeometry args={[LENGTH * 0.5, 1.2]} />
        </mesh>
      </OnSide>
      <OnTop x={H - 0.09} y={0}>
        <Logo text="G.SKILL" width={1.4} weight={800} color="#ffffff" glow={0.4} />
      </OnTop>
    </group>
  )
}

function Kit(props: KitProps) {
  switch (props.look.model) {
    case 'valueram':
      return <BareModule {...props} brand="Kingston" brandColor="#d71920" code={`KVR${String(props.ram.speed).slice(0, 2)}N${props.ram.cl}S8/${props.ram.capacity / props.ram.modules}`} />
    case 'crucial':
      return <BareModule {...props} brand="crucial" brandColor="#0a5fa8" code={`CT${props.ram.capacity / props.ram.modules}G4DFRA${String(props.ram.speed).slice(0, 2)}A`} />
    case 'vengeance-lpx':
      return <VengeanceLpx {...props} />
    case 'ripjaws-v':
      return <RipjawsV {...props} />
    case 'fury-beast':
      return <FuryBeast {...props} />
    case 'vengeance':
      return <VengeanceDdr5 {...props} />
    case 'trident-z5':
      return <TridentZ5 {...props} />
  }
}

/** Módulos del kit elegido, en las ranuras que tocan y con su altura real. */
export function Ram() {
  const rig = useRig()
  const { bp, ram: layout, board, parts } = rig
  return (
    <group>
      {layout.sticks.map((u) => {
        const at: Vec3 = bp(u, board.ramV, BOTTOM)
        return (
          <group key={u} position={at}>
            <Kit H={layout.height} look={rig.looks.ram} ram={parts.ram} />
          </group>
        )
      })}
    </group>
  )
}
