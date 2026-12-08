import type { ReactNode } from 'react'
import type { Ssd as SsdData } from '../../catalog/types.ts'
import type { Vec3 } from '../../types'
import { Logo, Rounded } from './cases/chassis'
import type { Badge } from './looks'
import { mat, paint } from './materials'
import { BoardBox, OnBoard } from './primitives'
import { useRig } from './rigContext'

const M2_H = 0.55
const M2_WIDTH = 2.2
const gb = (value: number) => (value >= 1000 ? `${value / 1000} TB` : `${value} GB`)

/** Aspecto de cada SSD: color de la pegatina (o de la carcasa), franja de color, marca y modelo. */
interface SsdLook {
  /** Fondo de la pegatina. */
  sticker: string
  /** Franja de color a lo largo de la pegatina. */
  band?: string
  brand: Badge
  model: Badge
  /** Texto pequeño bajo el modelo. */
  sub?: string
  /** Carcasa de los SATA. */
  body?: string
}

const SAMSUNG: Badge = { text: 'SAMSUNG', color: '#f3f4f6', weight: 800, spacing: 0.12 }

const ssdLooks: Record<string, SsdLook> = {
  'ssd-01': { sticker: '#1c1d20', band: '#5b5e63', body: '#141518', brand: { text: 'Kingston', color: '#f3f4f6', weight: 800, italic: true }, model: { text: 'A400', color: '#e5e7eb', weight: 300, spacing: 0.05 }, sub: 'SOLID STATE DRIVE' },
  'ssd-02': { sticker: '#141820', band: '#2f6fd6', body: '#2a2d32', brand: { text: 'Crucial', color: '#f3f4f6', weight: 700, font: 'Georgia, serif' }, model: { text: 'MX500', color: '#f3f4f6', weight: 800 }, sub: 'SSD · 3D NAND' },
  'ssd-03': { sticker: '#1f5fae', band: '#0f2f5c', brand: { text: 'WD', color: '#ffffff', weight: 900 }, model: { text: 'Blue SN580', color: '#ffffff', weight: 600 }, sub: 'NVMe SSD' },
  'ssd-04': { sticker: '#121316', band: '#2a8fd8', brand: SAMSUNG, model: { text: '970 EVO Plus', color: '#e5e7eb', weight: 600 }, sub: 'NVMe M.2' },
  'ssd-05': { sticker: '#0b0c0e', band: '#3a3d42', brand: SAMSUNG, model: { text: '990 PRO', color: '#f3f4f6', weight: 700, spacing: 0.08 }, sub: 'NVMe M.2 SSD' },
  'ssd-06': { sticker: '#151618', band: '#8b9097', brand: { text: 'Crucial', color: '#c9ccd1', weight: 700, font: 'Georgia, serif' }, model: { text: 'T705', color: '#e5e7eb', weight: 800, spacing: 0.06 }, sub: 'PCIe Gen5 NVMe' },
  // Ampliación del catálogo
  'ssd-07': { sticker: '#121316', band: '#2a8fd8', body: '#1e2024', brand: SAMSUNG, model: { text: '870 EVO', color: '#e5e7eb', weight: 600 }, sub: 'SATA SSD' },
  'ssd-08': { sticker: '#141820', band: '#2f6fd6', body: '#24272c', brand: { text: 'Crucial', color: '#f3f4f6', weight: 700, font: 'Georgia, serif' }, model: { text: 'BX500', color: '#f3f4f6', weight: 800 }, sub: 'SSD · 3D NAND' },
  'ssd-09': { sticker: '#1f5fae', band: '#0f2f5c', body: '#1a1c20', brand: { text: 'WD', color: '#ffffff', weight: 900 }, model: { text: 'Blue SA510', color: '#ffffff', weight: 600 }, sub: 'SATA SSD' },
  'ssd-10': { sticker: '#1c1d20', band: '#5b5e63', brand: { text: 'Kingston', color: '#f3f4f6', weight: 800, italic: true }, model: { text: 'NV2', color: '#e5e7eb', weight: 300, spacing: 0.05 }, sub: 'NVMe PCIe 4.0' },
  'ssd-11': { sticker: '#141820', band: '#2f6fd6', brand: { text: 'Crucial', color: '#f3f4f6', weight: 700, font: 'Georgia, serif' }, model: { text: 'P3 Plus', color: '#f3f4f6', weight: 800 }, sub: 'PCIe Gen4 NVMe' },
  'ssd-12': { sticker: '#0e0f11', band: '#3a3d42', brand: { text: 'WD_BLACK', color: '#ffffff', weight: 900 }, model: { text: 'SN850X', color: '#e5e7eb', weight: 700 }, sub: 'NVMe SSD' },
  'ssd-13': { sticker: '#121316', band: '#2a8fd8', brand: SAMSUNG, model: { text: '980', color: '#e5e7eb', weight: 600 }, sub: 'NVMe M.2' },
  'ssd-14': { sticker: '#1c1d20', band: '#c7cbd1', brand: { text: 'Kingston', color: '#f3f4f6', weight: 800, italic: true }, model: { text: 'KC3000', color: '#e5e7eb', weight: 600, spacing: 0.05 }, sub: 'NVMe PCIe 4.0' },
  'ssd-15': { sticker: '#121316', band: '#f59e0b', brand: { text: 'Lexar', color: '#f3f4f6', weight: 800 }, model: { text: 'NM790', color: '#e5e7eb', weight: 700 }, sub: 'PCIe 4.0 NVMe' },
  'ssd-16': { sticker: '#141517', band: '#dc2626', body: '#1f2125', brand: { text: 'SEAGATE', color: '#e5e7eb', weight: 800, spacing: 0.1 }, model: { text: 'FireCuda 530', color: '#ef4444', weight: 700 }, sub: 'NVMe PCIe Gen4' },
  'ssd-17': { sticker: '#0b0c0e', band: '#3a3d42', brand: SAMSUNG, model: { text: '9100 PRO', color: '#f3f4f6', weight: 700, spacing: 0.08 }, sub: 'PCIe 5.0 NVMe' },
  'ssd-18': { sticker: '#151618', band: '#facc15', body: '#1c1d20', brand: { text: 'CORSAIR', color: '#e5e7eb', weight: 800, spacing: 0.12 }, model: { text: 'MP700 PRO', color: '#e5e7eb', weight: 800, spacing: 0.06 }, sub: 'PCIe Gen5 NVMe' },
}

const fallback: SsdLook = { sticker: '#16181b', brand: { text: 'SSD', color: '#e5e7eb', weight: 800 }, model: { text: 'NVMe', color: '#e5e7eb', weight: 600 } }

function BadgeText({ badge, width, position }: { badge: Badge; width: number; position?: Vec3 }) {
  return <Logo text={badge.text} width={width} color={badge.color} font={badge.font} weight={badge.weight} italic={badge.italic} spacing={badge.spacing} position={position} />
}

/**
 * Pegatina del fabricante, en su propio plano (X a lo largo, Y a lo ancho, mirando a +Z):
 * fondo de color, franja, marca, modelo, texto pequeño y capacidad.
 */
function Sticker({ look, ssd, length, width }: { look: SsdLook; ssd: SsdData; length: number; width: number }) {
  const k = width / 2
  return (
    <group>
      <mesh material={paint(look.sticker, 0.1, 0.55)}>
        <planeGeometry args={[length, width]} />
      </mesh>
      {look.band && (
        <mesh position={[0, -width / 2 + 0.16 * k, 0.003]} material={paint(look.band, 0.2, 0.45)}>
          <planeGeometry args={[length, 0.12 * k]} />
        </mesh>
      )}
      <group position-z={0.006}>
        <BadgeText badge={look.brand} width={Math.min(length * 0.3, look.brand.text.length * 0.4 * k)} position={[-length / 2 + length * 0.2, width * 0.22, 0]} />
        <BadgeText badge={look.model} width={Math.min(length * 0.42, look.model.text.length * 0.24 * k)} position={[length * 0.06, -width * 0.02, 0]} />
        {look.sub && <Logo text={look.sub} width={Math.min(length * 0.4, look.sub.length * 0.13 * k)} color="#9ca3af" weight={600} spacing={0.08} position={[length * 0.02, -width * 0.24, 0]} />}
        <Logo text={gb(ssd.capacity)} width={0.75 * k} color="#f3f4f6" weight={800} position={[length / 2 - 0.75 * k, width * 0.24, 0]} />
      </group>
    </group>
  )
}

/** Disipador del T705: bloque negro de aletas a los lados, placa lisa en el centro con su logo y una franja gris. */
function FinnedHeatsink({ u0, u1, v0, v1, h0, look }: { u0: number; u1: number; v0: number; v1: number; h0: number; look: SsdLook }) {
  const { bp } = useRig()
  const body = paint('#16171a', 0.75, 0.42)
  const top = h0 + 0.75
  const fins: ReactNode[] = []
  for (let i = 0; i < 4; i++) {
    const a = v0 + 0.05 + i * 0.16
    const b = v1 - 0.05 - i * 0.16
    fins.push(<BoardBox key={`a${i}`} u={[u0, u1]} v={[a, a + 0.09]} h={[h0 + 0.2, top]} material={body} />)
    fins.push(<BoardBox key={`b${i}`} u={[u0, u1]} v={[b - 0.09, b]} h={[h0 + 0.2, top]} material={body} />)
  }
  return (
    <group>
      <BoardBox u={[u0, u1]} v={[v0, v1]} h={[h0, h0 + 0.2]} material={body} />
      {fins}
      <BoardBox u={[u0 + 0.15, u1 - 0.15]} v={[v0 + 0.7, v1 - 0.7]} h={[h0 + 0.2, top + 0.04]} material={paint('#1e1f23', 0.6, 0.35)} />
      <BoardBox u={[u0 + 0.15, u1 - 0.15]} v={[v0 + 0.62, v0 + 0.7]} h={[h0 + 0.2, top + 0.045]} material={paint(look.band ?? '#8b9097', 0.8, 0.3)} />
      <OnBoard at={bp((u0 + u1) / 2, (v0 + v1) / 2, top + 0.05)}>
        <BadgeText badge={look.model} width={2.2} position={[0.9, 0, 0]} />
        <BadgeText badge={look.brand} width={1.5} position={[-2.2, 0, 0]} />
      </OnBoard>
    </group>
  )
}

/** SSD NVMe M.2 2280: placa con sus contactos (con la muesca de la llave M), chips, tornillo y la pegatina o el disipador del modelo. */
function M2Drive({ ssd, slot }: { ssd: SsdData; slot: number }) {
  const { bp, board } = useRig()
  const look = ssdLooks[ssd.id] ?? fallback
  const m = board.m2[slot]
  const h0 = M2_H
  const h1 = M2_H + 0.08
  const v0 = m.v - M2_WIDTH / 2
  const v1 = m.v + M2_WIDTH / 2
  // La muesca de la llave M queda a un cuarto del ancho.
  const notch = v0 + M2_WIDTH * 0.3
  const stickerU0 = m.u0 + 0.55
  const stickerU1 = m.u1 - 0.75
  return (
    <group>
      <BoardBox u={[m.u0, m.u1]} v={[v0, v1]} h={[h0, h1]} material={mat.pcbBlack} />
      <BoardBox u={[m.u1 - 0.4, m.u1 + 0.3]} v={[v0 + 0.1, notch - 0.06]} h={[h0 - 0.01, h1 + 0.01]} material={mat.gold} cast={false} />
      <BoardBox u={[m.u1 - 0.4, m.u1 + 0.3]} v={[notch + 0.06, v1 - 0.1]} h={[h0 - 0.01, h1 + 0.01]} material={mat.gold} cast={false} />
      {/* Medialuna dorada del tornillo y su cabeza */}
      <mesh position={bp(m.u0 + 0.1, m.v, h1 + 0.005)} rotation-z={Math.PI / 2} material={mat.gold}>
        <cylinderGeometry args={[0.38, 0.38, 0.01, 20]} />
      </mesh>
      <mesh position={bp(m.u0 + 0.1, m.v, h1 + 0.06)} rotation-z={Math.PI / 2} material={mat.nickel}>
        <cylinderGeometry args={[0.26, 0.26, 0.1, 16]} />
      </mesh>
      {/* Componentes pequeños cerca del conector */}
      {[-0.6, -0.2, 0.2, 0.6].map((dv) => (
        <BoardBox key={dv} u={[m.u1 - 0.7, m.u1 - 0.55]} v={[m.v + dv - 0.08, m.v + dv + 0.08]} h={[h1, h1 + 0.05]} material={mat.smd} cast={false} />
      ))}
      {ssd.heatsink ? (
        <FinnedHeatsink u0={m.u0 + 0.5} u1={m.u1 - 0.75} v0={v0 - 0.05} v1={v1 + 0.05} h0={h1 + 0.02} look={look} />
      ) : (
        <group>
          {/* Controlador, DRAM y NAND bajo la pegatina */}
          <BoardBox u={[m.u1 - 2.4, m.u1 - 1]} v={[v0 + 0.4, v1 - 0.4]} h={[h1, h1 + 0.1]} material={mat.chip} />
          {[m.u0 + 0.8, m.u0 + 2.8].map((u) => (
            <BoardBox key={u} u={[u, u + 1.6]} v={[v0 + 0.3, v1 - 0.3]} h={[h1, h1 + 0.1]} material={mat.chip} />
          ))}
          <BoardBox u={[stickerU0, stickerU1]} v={[v0 + 0.05, v1 - 0.05]} h={[h1 + 0.1, h1 + 0.11]} material={paint(look.sticker, 0.1, 0.55)} cast={false} />
          <OnBoard at={bp((stickerU0 + stickerU1) / 2, m.v, h1 + 0.115)}>
            <Sticker look={look} ssd={ssd} length={stickerU1 - stickerU0} width={M2_WIDTH - 0.1} />
          </OnBoard>
        </group>
      )}
    </group>
  )
}

/** SSD SATA de 2,5": carcasa de aristas suaves tumbada, pegatina arriba y los conectores de datos y corriente detrás. */
function SataDrive({ ssd, position }: { ssd: SsdData; position: Vec3 }) {
  const look = ssdLooks[ssd.id] ?? fallback
  return (
    <group position={position}>
      <Rounded args={[7, 0.7, 10]} radius={0.12} material={paint(look.body ?? '#24282e', 0.7, 0.4)} />
      {/* Junta entre las dos mitades de la carcasa */}
      <mesh material={mat.rubber}>
        <boxGeometry args={[7.01, 0.04, 9.9]} />
      </mesh>
      <group position-y={0.355} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <Sticker look={look} ssd={ssd} length={9} width={6.2} />
      </group>
      {/* Conector de datos (7 pines) y de corriente (15 pines) */}
      {[
        [-1.9, 1.3],
        [0.9, 2.3],
      ].map(([x, w]) => (
        <group key={x} position={[x, -0.05, -5.02]}>
          <mesh material={mat.slot}>
            <boxGeometry args={[w, 0.4, 0.12]} />
          </mesh>
          <mesh position-z={-0.065} material={mat.gold}>
            <boxGeometry args={[w - 0.2, 0.08, 0.01]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Todos los discos del montaje: los NVMe en los M.2 de la placa y los SATA sobre la cubierta de la fuente. */
export function Ssd() {
  const { ssd } = useRig()
  return (
    <group>
      {ssd.m2.map(({ ssd: drive, slot }) => (
        <M2Drive key={`${drive.id}-${slot}`} ssd={drive} slot={slot} />
      ))}
      {ssd.sata.map(({ ssd: drive, position }, i) => (
        <SataDrive key={`${drive.id}-${i}`} ssd={drive} position={position} />
      ))}
    </group>
  )
}
