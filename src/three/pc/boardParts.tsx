import { useMemo } from 'react'
import type { Material } from 'three'
import { BOARD_THICKNESS as T } from './boardLayout'
import { Logo, Rounded } from './cases/chassis'
import { mat, paint } from './materials'
import { BoardBox, OnBoard } from './primitives'
import { CPU_SPOT as CPU, type Rig } from './rig'
import { Scatter, type ScatterItem } from './Scatter'

/** Hueco negro de conectores y ranuras. */
const holeMat = paint('#040506', 0, 0.9)
const pinGold = mat.gold

type Range = [number, number]

/** Caja con las aristas redondeadas apoyada en la placa, por rangos en u, v y h. */
export function RBox({ rig, u, v, h, radius = 0.12, material }: { rig: Rig; u: Range; v: Range; h: Range; radius?: number; material: Material }) {
  return (
    <Rounded
      args={[h[1] - h[0], v[1] - v[0], u[1] - u[0]]}
      radius={radius}
      position={rig.bp((u[0] + u[1]) / 2, (v[0] + v[1]) / 2, (h[0] + h[1]) / 2)}
      material={material}
    />
  )
}

/** Ranura de memoria: cuerpo, hendidura con su muesca y pestañas (una sola en las DDR5 modernas). */
export function DimmSlot({ u, v0, v1, material, singleLatch }: { u: number; v0: number; v1: number; material: Material; singleLatch: boolean }) {
  const top = T + 0.78
  return (
    <group>
      <BoardBox u={[u - 0.3, u + 0.3]} v={[v0, v1]} h={[T, top]} material={material} />
      <BoardBox u={[u - 0.08, u + 0.08]} v={[v0 + 0.25, v1 - 0.25]} h={[top, top + 0.005]} material={holeMat} cast={false} />
      {/* Muesca que impide meter el módulo al revés */}
      <BoardBox u={[u - 0.09, u + 0.09]} v={[v0 + (v1 - v0) * 0.55, v0 + (v1 - v0) * 0.55 + 0.12]} h={[top, top + 0.01]} material={material} cast={false} />
      {/* Pestañas de retención, abiertas hacia fuera */}
      <BoardBox u={[u - 0.34, u + 0.34]} v={[v1, v1 + 0.5]} h={[T, top + 0.25]} material={material} />
      <BoardBox u={[u - 0.25, u + 0.25]} v={[v1 + 0.45, v1 + 0.75]} h={[top - 0.1, top + 0.35]} material={material} />
      {singleLatch ? (
        <BoardBox u={[u - 0.34, u + 0.34]} v={[v0 - 0.35, v0]} h={[T, top]} material={material} />
      ) : (
        <group>
          <BoardBox u={[u - 0.34, u + 0.34]} v={[v0 - 0.5, v0]} h={[T, top + 0.25]} material={material} />
          <BoardBox u={[u - 0.25, u + 0.25]} v={[v0 - 0.75, v0 - 0.45]} h={[top - 0.1, top + 0.35]} material={material} />
        </group>
      )}
    </group>
  )
}

/** Ranura PCIe: hendidura con la muesca del principio, pestaña al final y, la de la gráfica, refuerzo de metal. */
export function PcieSlot({ u0, u1, v, reinforced, material }: { u0: number; u1: number; v: number; reinforced: boolean; material: Material }) {
  const top = T + 1.05
  const short = u1 - u0 < 4
  return (
    <group>
      <BoardBox u={[u0, u1]} v={[v - 0.36, v + 0.36]} h={[T, top]} material={material} />
      <BoardBox u={[u0 + 0.2, u1 - 0.2]} v={[v - 0.07, v + 0.07]} h={[top, top + 0.005]} material={holeMat} cast={false} />
      <BoardBox u={[u0 + 1.15, u0 + 1.3]} v={[v - 0.08, v + 0.08]} h={[top, top + 0.01]} material={material} cast={false} />
      {!short && (
        // Pestaña de retención al final de la ranura.
        <group>
          <BoardBox u={[u1, u1 + 0.55]} v={[v - 0.36, v + 0.36]} h={[T, top - 0.1]} material={material} />
          <BoardBox u={[u1 + 0.4, u1 + 0.75]} v={[v - 0.3, v + 0.3]} h={[top - 0.3, top + 0.25]} material={material} />
        </group>
      )}
      {reinforced &&
        // Funda de acero que la refuerza para aguantar el peso de la gráfica.
        [-1, 1].map((s) => (
          <group key={s}>
            <BoardBox u={[u0 - 0.05, u1 + 0.05]} v={s > 0 ? [v + 0.36, v + 0.41] : [v - 0.41, v - 0.36]} h={[T + 0.15, top + 0.02]} material={mat.nickel} cast={false} />
            <BoardBox u={[u0 - 0.05, u1 + 0.05]} v={s > 0 ? [v + 0.22, v + 0.41] : [v - 0.41, v - 0.22]} h={[top, top + 0.03]} material={mat.nickel} cast={false} />
          </group>
        ))}
    </group>
  )
}

/** Conector de alimentación (24 pines, 8 pines): carcasa con los agujeros cuadrados y la pestaña del cierre. */
export function PowerHeader({ rig, u, v, h, cols, rows, latch }: { rig: Rig; u: Range; v: Range; h: number; cols: number; rows: number; latch: 'u0' | 'u1' | 'v1' }) {
  const holes = useMemo<ScatterItem[]>(() => {
    const items: ScatterItem[] = []
    const du = (u[1] - u[0]) / cols
    const dv = (v[1] - v[0]) / rows
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) items.push({ position: rig.bp(u[0] + (i + 0.5) * du, v[0] + (j + 0.5) * dv, T + h + 0.004) })
    return items
  }, [rig, u, v, h, cols, rows])
  const size = Math.min((u[1] - u[0]) / cols, (v[1] - v[0]) / rows) * 0.62
  const mid = (u[0] + u[1]) / 2
  return (
    <group>
      <BoardBox u={u} v={v} h={[T, T + h]} material={mat.slot} />
      <Scatter items={holes} material={holeMat}>
        <boxGeometry args={[0.01, size, size]} />
      </Scatter>
      {latch === 'v1' ? (
        <BoardBox u={[mid - 0.25, mid + 0.25]} v={[v[1], v[1] + 0.25]} h={[T + h * 0.4, T + h - 0.1]} material={mat.slot} />
      ) : (
        <BoardBox u={latch === 'u1' ? [u[1], u[1] + 0.25] : [u[0] - 0.25, u[0]]} v={[(v[0] + v[1]) / 2 - 0.3, (v[0] + v[1]) / 2 + 0.3]} h={[T + h * 0.4, T + h - 0.1]} material={mat.slot} />
      )}
    </group>
  )
}

/** Cabezal de pines (ventiladores, USB, panel frontal…), con o sin carcasa. */
export function PinHeader({ rig, u, v, cols, rows, shroud, along = 'u' }: { rig: Rig; u: number; v: number; cols: number; rows: number; shroud?: Material; along?: 'u' | 'v' }) {
  const pitch = 0.254
  const lu = (along === 'u' ? cols : rows) * pitch
  const lv = (along === 'u' ? rows : cols) * pitch
  const pins = useMemo<ScatterItem[]>(() => {
    const items: ScatterItem[] = []
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const a = (i - (cols - 1) / 2) * pitch
        const b = (j - (rows - 1) / 2) * pitch
        items.push({ position: rig.bp(u + (along === 'u' ? a : b), v + (along === 'u' ? b : a), T + 0.45) })
      }
    return items
  }, [rig, u, v, cols, rows, along])
  return (
    <group>
      {shroud ? (
        <group>
          <BoardBox u={[u - lu / 2 - 0.08, u + lu / 2 + 0.08]} v={[v - lv / 2 - 0.08, v + lv / 2 + 0.08]} h={[T, T + 0.62]} material={shroud} />
          <BoardBox u={[u - lu / 2, u + lu / 2]} v={[v - lv / 2, v + lv / 2]} h={[T + 0.62, T + 0.625]} material={holeMat} cast={false} />
        </group>
      ) : (
        <BoardBox u={[u - lu / 2, u + lu / 2]} v={[v - lv / 2, v + lv / 2]} h={[T, T + 0.25]} material={mat.slot} />
      )}
      <Scatter items={pins} material={pinGold}>
        <boxGeometry args={[0.6, 0.064, 0.064]} />
      </Scatter>
    </group>
  )
}

/** Puertos SATA en ángulo recto, de dos en dos, con la boca mirando al frontal. */
export function SataPair({ u, v }: { u: number; v: number }) {
  return (
    <group>
      <BoardBox u={[u - 0.55, u + 0.5]} v={[v, v + 0.95]} h={[T, T + 1.3]} material={mat.slot} />
      {[0.33, 0.95].map((dh) => (
        <BoardBox key={dh} u={[u + 0.5, u + 0.52]} v={[v + 0.12, v + 0.83]} h={[T + dh - 0.12, T + dh + 0.12]} material={holeMat} cast={false} />
      ))}
    </group>
  )
}

/** Chip con su rótulo (controlador de red, de audio, Super I/O…). */
export function Chip({ rig, u, v, size, text, height = 0.12 }: { rig: Rig; u: number; v: number; size: number; text?: string; height?: number }) {
  return (
    <group>
      <BoardBox u={[u - size / 2, u + size / 2]} v={[v - size / 2, v + size / 2]} h={[T, T + height]} material={mat.chip} />
      {text && (
        <OnBoard at={rig.bp(u, v, T + height + 0.003)}>
          <Logo text={text} width={size * 0.78} color="#9aa1a9" weight={600} />
        </OnBoard>
      )}
    </group>
  )
}

/** Condensadores sólidos de aluminio: cuerpo metálico y tapa con la cruz grabada. */
export function Caps({ rig, items, color, radius = 0.28, height = 0.9 }: { rig: Rig; items: [number, number][]; color: string; radius?: number; height?: number }) {
  const bodies = useMemo<ScatterItem[]>(() => items.map(([u, v]) => ({ position: rig.bp(u, v, T + height / 2), rotation: [0, 0, Math.PI / 2] })), [rig, items, height])
  const tops = useMemo<ScatterItem[]>(() => items.map(([u, v]) => ({ position: rig.bp(u, v, T + height + 0.005), rotation: [0, 0, Math.PI / 2] })), [rig, items, height])
  return (
    <group>
      <Scatter items={bodies} material={paint(color, 0.85, 0.3)} cast>
        <cylinderGeometry args={[radius, radius, height, 18]} />
      </Scatter>
      <Scatter items={tops} material={paint('#b9bec4', 1, 0.25)}>
        <cylinderGeometry args={[radius * 0.86, radius * 0.86, 0.01, 18]} />
      </Scatter>
    </group>
  )
}

/** Bobinas de la etapa de alimentación: cuerpo de ferrita gris con la tapa algo más oscura. */
export function Chokes({ items }: { items: ScatterItem[] }) {
  return (
    <group>
      <Scatter items={items} material={paint('#555b63', 0.7, 0.45)} cast>
        <boxGeometry args={[0.72, 0.74, 0.74]} />
      </Scatter>
      <Scatter items={items.map((item) => ({ ...item, position: [item.position[0] + 0.365, item.position[1], item.position[2]] as [number, number, number] }))} material={paint('#2c3036', 0.6, 0.5)}>
        <boxGeometry args={[0.01, 0.6, 0.6]} />
      </Scatter>
    </group>
  )
}

/** Zócalo: marco con la placa de carga y su palanca (Intel y AM5) o zócalo blanco de pines con la palanca y los ganchos (AM4). */
export function Socket({ rig, kind }: { rig: Rig; kind: string }) {
  const amd = kind.startsWith('AM')
  const plate = mat.nickel
  if (kind === 'AM4') {
    return (
      <group>
        <BoardBox u={[CPU.u - 2.6, CPU.u + 2.6]} v={[CPU.v - 2.9, CPU.v + 2.6]} h={[T, T + 0.45]} material={paint('#e6e1d3', 0, 0.6)} />
        <BoardBox u={[CPU.u + 2.6, CPU.u + 2.85]} v={[CPU.v - 3.2, CPU.v + 2.4]} h={[T + 0.1, T + 0.35]} material={plate} />
        <Retention rig={rig} />
      </group>
    )
  }
  return (
    <group>
      <BoardBox u={[CPU.u - 2.75, CPU.u + 2.75]} v={[CPU.v - 2.9, CPU.v + 2.9]} h={[T, T + 0.28]} material={mat.slot} />
      {/* Placa de carga con la ventana por la que asoma el procesador */}
      <BoardBox u={[CPU.u - 2.6, CPU.u + 2.6]} v={[CPU.v + 2.3, CPU.v + 2.8]} h={[T + 0.28, T + 0.4]} material={plate} />
      <BoardBox u={[CPU.u - 2.6, CPU.u + 2.6]} v={[CPU.v - 2.8, CPU.v - 2.3]} h={[T + 0.28, T + 0.4]} material={plate} />
      <BoardBox u={[CPU.u - 2.6, CPU.u - 1.95]} v={[CPU.v - 2.3, CPU.v + 2.3]} h={[T + 0.28, T + 0.38]} material={plate} />
      <BoardBox u={[CPU.u + 1.95, CPU.u + 2.6]} v={[CPU.v - 2.3, CPU.v + 2.3]} h={[T + 0.28, T + 0.38]} material={plate} />
      {/* Palanca y su gancho */}
      <BoardBox u={[CPU.u + 2.9, CPU.u + 3.08]} v={[CPU.v - 3, CPU.v + 2.6]} h={[T + 0.2, T + 0.38]} material={plate} />
      <BoardBox u={[CPU.u + 2.6, CPU.u + 3.08]} v={[CPU.v - 3.1, CPU.v - 2.9]} h={[T + 0.2, T + 0.38]} material={plate} />
      {amd ? (
        <Retention rig={rig} />
      ) : (
        // Agujeros de anclaje del disipador a 75 mm.
        [-1, 1].flatMap((su) =>
          [-1, 1].map((sv) => (
            <mesh key={`${su}${sv}`} position={rig.bp(CPU.u + su * 3.75, CPU.v + sv * 3.75, T + 0.01)} rotation-z={Math.PI / 2} material={mat.gold}>
              <cylinderGeometry args={[0.38, 0.38, 0.02, 20]} />
            </mesh>
          )),
        )
      )}
    </group>
  )
}

/** Soportes negros de plástico arriba y abajo del zócalo de AMD (donde se enganchan los disipadores de serie). */
function Retention({ rig }: { rig: Rig }) {
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          <RBox rig={rig} u={[CPU.u - 3.6, CPU.u + 3.6]} v={s > 0 ? [CPU.v + 3.4, CPU.v + 4.2] : [CPU.v - 4.2, CPU.v - 3.4]} h={[T, T + 0.9]} radius={0.15} material={mat.plastic} />
          {[-1, 1].map((k) => (
            <BoardBox key={k} u={[CPU.u + k * 2.6 - 0.35, CPU.u + k * 2.6 + 0.35]} v={s > 0 ? [CPU.v + 3.2, CPU.v + 3.45] : [CPU.v - 3.45, CPU.v - 3.2]} h={[T + 0.5, T + 1.2]} material={mat.plastic} />
          ))}
        </group>
      ))}
    </group>
  )
}

/** Puertos del panel trasero a la vista (sin tapa): carcasas metálicas de los USB, red y vídeo, y el bloque de audio. */
export function RearPorts({ kind }: { kind: 'basica' | 'media' }) {
  // Cada bloque: alto en v, altura en h, material y, si es audio, los colores de las clavijas.
  const stacks: { dv: number; h: number; m: Material; jacks?: string[] }[] =
    kind === 'basica'
      ? [
          { dv: 1.4, h: 1.5, m: paint('#7b4fa8', 0.1, 0.5) },
          { dv: 1.5, h: 1.6, m: mat.nickel },
          { dv: 1.8, h: 1.25, m: paint('#2f4ea8', 0.1, 0.5) },
          { dv: 1.5, h: 0.75, m: mat.nickel },
          { dv: 1.5, h: 1.6, m: mat.nickel },
          { dv: 1.6, h: 3, m: mat.nickel },
          { dv: 1.4, h: 2.6, m: mat.plastic, jacks: ['#5ec0ff', '#7ee06e', '#ff7aa8'] },
        ]
      : [
          { dv: 1.5, h: 1.6, m: mat.nickel },
          { dv: 1.5, h: 0.75, m: mat.nickel },
          { dv: 1.3, h: 0.75, m: mat.nickel },
          { dv: 1.5, h: 1.6, m: mat.nickel },
          { dv: 1.6, h: 3, m: mat.nickel },
          { dv: 1.5, h: 1.6, m: mat.nickel },
          { dv: 1.4, h: 2.6, m: mat.plastic, jacks: ['#5ec0ff', '#7ee06e', '#ff7aa8'] },
        ]
  let v = 42.2
  return (
    <group>
      {stacks.map((s, i) => {
        const v1 = v
        const v0 = v - s.dv + 0.15
        v -= s.dv + 0.12
        return (
          <group key={i}>
            <BoardBox u={[-21.5, -19.3]} v={[v0, v1]} h={[T, T + s.h]} material={s.m} />
            {s.jacks?.map((color, j) => (
              <BoardBox key={color} u={[-21.55, -21.45]} v={[v0 + 0.2, v1 - 0.2]} h={[T + 0.25 + j * 0.8, T + 0.75 + j * 0.8]} material={paint(color, 0.1, 0.5)} cast={false} />
            ))}
          </group>
        )
      })}
    </group>
  )
}

export type SinkFinish = 'aletas' | 'cortes' | 'lineas' | 'rayas' | 'aristas'

/**
 * Disipador de la placa con el acabado de la marca: aletas de aluminio (gamas básicas), cortes en diagonal (Strix),
 * líneas grabadas (PRO, Prime), franjas amarillas (TUF) o placas en ángulo (Tomahawk).
 */
export function Heatsink({ rig, u, v, top, finish, material, accent }: { rig: Rig; u: Range; v: Range; top: number; finish: SinkFinish; material: Material; accent: Material }) {
  const alongV = v[1] - v[0] > u[1] - u[0]
  const length = alongV ? v[1] - v[0] : u[1] - u[0]
  const fins = useMemo<ScatterItem[]>(() => {
    if (finish !== 'aletas') return []
    const count = Math.max(3, Math.floor(length / 0.32))
    const pitch = length / count
    const base = T + (top - T) * 0.35
    return Array.from({ length: count }, (_, i) => {
      const t = (alongV ? v[0] : u[0]) + (i + 0.5) * pitch
      return { position: alongV ? rig.bp((u[0] + u[1]) / 2, t, (base + top) / 2) : rig.bp(t, (v[0] + v[1]) / 2, (base + top) / 2) }
    })
  }, [rig, u, v, top, finish, length, alongV])
  const cu = (u[0] + u[1]) / 2
  const cv = (v[0] + v[1]) / 2
  const wu = u[1] - u[0]
  const wv = v[1] - v[0]

  if (finish === 'aletas') {
    const base = T + (top - T) * 0.35
    return (
      <group>
        <BoardBox u={u} v={v} h={[T, base]} material={material} />
        <Scatter items={fins} material={material} cast>
          <boxGeometry args={[top - base, alongV ? 0.14 : wv, alongV ? wu : 0.14]} />
        </Scatter>
      </group>
    )
  }
  return (
    <group>
      <RBox rig={rig} u={u} v={v} h={[T, top]} radius={0.18} material={material} />
      <OnBoard at={rig.bp(cu, cv, top + 0.004)}>
        {finish === 'cortes' &&
          Array.from({ length: Math.max(2, Math.floor(length / 1.6)) }, (_, i) => {
            const t = (i - (Math.max(2, Math.floor(length / 1.6)) - 1) / 2) * 1.6
            return (
              <mesh key={t} position={alongV ? [0, t, 0] : [-t, 0, 0]} rotation-z={0.7} material={holeMat}>
                <planeGeometry args={[0.12, Math.min(wu, wv) * 1.3]} />
              </mesh>
            )
          })}
        {finish === 'lineas' &&
          [-0.3, 0, 0.3].map((o) => (
            <mesh key={o} position={alongV ? [o * wu, 0, 0] : [0, o * wv, 0]} material={accent}>
              <planeGeometry args={alongV ? [0.04, wv - 0.5] : [wu - 0.5, 0.04]} />
            </mesh>
          ))}
        {finish === 'rayas' &&
          [0.32, 0.4].map((o) => (
            <mesh key={o} position={alongV ? [0, o * wv, 0] : [-o * wu, 0, 0]} rotation-z={0.5} material={accent}>
              <planeGeometry args={alongV ? [wu * 1.05, 0.22] : [0.22, wv * 1.05]} />
            </mesh>
          ))}
        {finish === 'aristas' && (
          <mesh position={alongV ? [0, wv * 0.18, 0] : [-wu * 0.18, 0, 0]} rotation-z={0.35} material={accent}>
            <planeGeometry args={alongV ? [wu * 0.55, wv * 0.42] : [wu * 0.42, wv * 0.55]} />
          </mesh>
        )}
      </OnBoard>
    </group>
  )
}
