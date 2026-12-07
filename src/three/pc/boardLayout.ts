import type { BoardSize, Motherboard } from '../../catalog/types.ts'

/**
 * Distribución de una placa base según su formato.
 *
 * Todas se describen en el mismo marco: la esquina superior trasera está en (u = -21, v = 44),
 * que es donde se atornilla en cualquier caja. Así el zócalo, el VRM y el panel trasero
 * quedan en el mismo sitio en todos los formatos y solo cambia lo que hay hacia abajo y hacia delante.
 */
export interface BoardLayout {
  size: BoardSize
  u0: number
  u1: number
  v0: number
  v1: number
  /** Posición (u) de cada ranura de memoria. */
  ramSlots: number[]
  /** Altura (v) del centro de las ranuras de memoria. */
  ramV: number
  /** Zócalos M.2, el primero es el principal (el más rápido, junto a la CPU). */
  m2: { u0: number; u1: number; v: number }[]
  /** Ranuras PCIe: la primera es la de la gráfica. */
  pcie: { u0: number; u1: number; v: number; reinforced: boolean }[]
  chipset: { u: number; v: number; size: number }
  bios: { u: number; v: number }
  battery: { u: number; v: number } | null
  sata: { u: number; v: number[] }
  atx24: { u0: number; u1: number; v0: number; v1: number }
  /** Condensadores sueltos junto al chipset. */
  caps: [[number, number], [number, number]] | null
  screws: [number, number][]
}

export const BOARD_TOP = 44
export const BOARD_REAR = -21
export const BOARD_THICKNESS = 0.16

/** Medidas oficiales de cada formato (cm): ancho (u) × alto (v). */
const FORMAT: Record<BoardSize, [number, number]> = {
  'mini-itx': [17, 17],
  matx: [24.4, 24.4],
  atx: [24.4, 30.5],
  'e-atx': [33, 30.5],
}

const RAM4 = [-5.2, -4.4, -3.6, -2.8]
const M2_LONG = { u0: -19.6, u1: -11.6 }

function grid(us: number[], vs: number[]): [number, number][] {
  return us.flatMap((u) => vs.map((v): [number, number] => [u, v]))
}

export function boardLayout(board: Pick<Motherboard, 'size' | 'ramSlots' | 'm2Slots'>): BoardLayout {
  const [width, height] = FORMAT[board.size]
  const u0 = BOARD_REAR
  const u1 = u0 + width
  const v1 = BOARD_TOP
  const v0 = v1 - height

  if (board.size === 'mini-itx') {
    return {
      size: board.size,
      u0,
      u1,
      v0,
      v1,
      ramSlots: [-7, -6.2].slice(0, Math.max(1, board.ramSlots)),
      ramV: 36.6,
      m2: [{ u0: -16.2, u1: -8.2, v: 30.9 }],
      pcie: [{ u0: -20.2, u1: -11.3, v: 28.4, reinforced: true }],
      chipset: { u: -5, v: 28.4, size: 1.8 },
      bios: { u: -7.3, v: 28 },
      battery: null,
      sata: { u: u1 - 0.9, v: [32, 33.6] },
      atx24: { u0: u1 - 1.4, u1: u1 - 0.1, v0: 36.5, v1: 42.1 },
      caps: null,
      screws: grid([u1 - 0.7, u0 + 0.7], [v1 - 0.7, v0 + 0.7]),
    }
  }

  const micro = board.size === 'matx'
  const ramSlots = board.ramSlots >= 4 ? RAM4 : [RAM4[1], RAM4[3]]
  const m2v = micro ? [28.4, 23.4] : [28.4, 19.4, 15.3]
  const pcie = micro
    ? [
        { u0: -20.2, u1: -11.3, v: 25.5, reinforced: true },
        { u0: -20.2, u1: -17.7, v: 21.5, reinforced: false },
      ]
    : [
        { u0: -20.2, u1: -11.3, v: 25.5, reinforced: true },
        { u0: -20.2, u1: -17.7, v: 21.5, reinforced: false },
        { u0: -20.2, u1: -11.3, v: 17.3, reinforced: false },
      ]
  return {
    size: board.size,
    u0,
    u1,
    v0,
    v1,
    ramSlots,
    ramV: 34,
    m2: m2v.slice(0, Math.max(1, board.m2Slots)).map((v) => ({ ...M2_LONG, v })),
    pcie,
    chipset: { u: u1 - 5.8, v: v0 + 3.5, size: 4 },
    bios: { u: u1 - 10.4, v: v0 + 1.9 },
    battery: micro ? { u: -8.5, v: 23 } : { u: u1 - 9.4, v: 22.6 },
    sata: { u: u1 - 0.6, v: (micro ? [0.8, 2.4, 4] : [1.9, 3.5, 5.1, 6.7]).map((dv) => v0 + dv) },
    atx24: { u0: u1 - 1.8, u1: u1 - 0.4, v0: 30, v1: 35.6 },
    caps: micro ? null : [[u1 - 2.2, v0 + 1], [u1 - 4.4, v0 + 1]],
    screws: grid([u1 - 0.7, -7.5, u0 + 0.7], micro ? [v1 - 0.7, v0 + 0.7] : [v1 - 0.7, 30, v0 + 0.7]),
  }
}
