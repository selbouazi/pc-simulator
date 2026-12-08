import { getCase, getCooler, getCpu, getFan, getGpu, getMotherboard, getPsu, getRam, getSsd } from '../../catalog/index.ts'
import type { Build, Cooler, Cpu, FanPosition, Gpu, Motherboard, PcCase, Psu, RamKit, Ssd } from '../../catalog/types.ts'
import type { PartId } from '../../data/parts'
import type { Vec3 } from '../../types'
import { boardLooks, caseLooks, coolerLooks, fallbackFan, fanLooks, gpuLooks, psuLooks, ramLooks, type BoardLook, type CaseLook, type CoolerLook, type FanLook, type GpuLook, type PsuLook, type PsuSpot, type RamLook } from './looks'
import { BOARD_REAR, BOARD_THICKNESS, BOARD_TOP, boardLayout, type BoardLayout } from './boardLayout'

/**
 * El «esqueleto» del PC montado: medidas, posiciones y formas de cada pieza calculadas a partir del montaje.
 * Los modelos 3D solo dibujan lo que dice el esqueleto, y las animaciones apuntan a sus anclajes,
 * así que cualquier combinación de piezas funciona sin animaciones hechas a mano para cada una.
 *
 * Unidades en centímetros. La caja va centrada en x y z, con el suelo en y = 0, el cristal en +X
 * y el frontal en +Z. La placa se describe en su propio marco (u, v, h): ver boardLayout.
 */

/** Zócalo de la CPU en el marco de la placa (igual en todos los formatos). */
export const CPU_SPOT = { u: -12.5, v: 36, socket: 5.6, ihsU: 3.75, ihsV: 4.5 }
/** Altura (h) de la cara superior del difusor de calor de la CPU. */
export const CPU_TOP = BOARD_THICKNESS + 0.72
/** Altura (h) a la que empiezan los módulos de memoria. */
export const RAM_BOTTOM = BOARD_THICKNESS + 0.35

export interface GpuShape {
  u0: number
  u1: number
  /** Distancia del canto inferior y superior de la tarjeta a la placa (h). */
  hb: number
  ht: number
  pcbV: number
  shroudV: number
  fanSize: number
  fanU: number[]
  power: { kind: 'ninguno' | '8 pines' | '16 pines'; count: number; u: number[] }
}

export interface FinStack {
  u0: number
  u1: number
}

export interface CoolerShape {
  type: Cooler['type']
  /** Altura total sobre la placa (h). */
  top: number
  fins: FinStack[]
  /** Altura (v) de la torre de aletas. */
  finV: [number, number]
  finH0: number
  /** Ventiladores del disipador en el marco de la placa: centro y tamaño. */
  fans: { u: number; h: number; size: number }[]
  /** Solo en las líquidas: bomba sobre la CPU, radiador en el techo y tubos. */
  pump?: { top: number }
  /** Radiador en el techo (a lo largo de z) o, si `front`, de pie tras el frontal (a lo largo de y). */
  radiator?: { center: Vec3; length: number; width: number; thickness: number; fans: Vec3[]; fanSize: number; front?: boolean }
  tubes?: Vec3[][]
}

export interface FanPlacement {
  key: string
  position: Vec3
  rotation: Vec3
  size: number
  /** Vueltas por segundo de simulación; el signo indica si mete o saca aire. */
  spin: number
  ring: boolean
  direction: 'entrada' | 'salida'
  slot: FanPosition
  look: FanLook
}

export interface Box {
  x0: number
  x1: number
  y0: number
  y1: number
  z0: number
  z1: number
}

export interface Rig {
  /** Aspecto de cada modelo elegido (looks.ts). */
  looks: { pcCase: CaseLook; gpu: GpuLook | null; board: BoardLook; cooler: CoolerLook; ram: RamLook; psu: PsuLook }
  parts: { cpu: Cpu; board: Motherboard; ram: RamKit; gpu: Gpu | null; ssds: Ssd[]; psu: Psu; cooler: Cooler; pcCase: PcCase }
  case: { w: number; h: number; d: number; feet: number; wall: number }
  boardX: number
  /** Traslación del marco de la placa al mundo en y y z (en x la placa empieza en boardX). */
  offset: Vec3
  board: BoardLayout
  /** Punto del marco de la placa (u, v, h) en coordenadas del mundo. */
  bp: (u: number, v: number, h?: number) => Vec3
  ram: { sticks: number[]; height: number }
  ssd: { m2: { ssd: Ssd; slot: number }[]; sata: { ssd: Ssd; position: Vec3 }[] }
  gpu: GpuShape | null
  cooler: CoolerShape
  /**
   * Fuente: caja que ocupa en el mundo y cómo está colocada. El modelo se dibuja con sus medidas propias
   * (`dims`: ancho, alto y fondo, tumbada) y se gira con `rotation` alrededor de `center`.
   */
  psu: Box & { size: Psu['size']; spot: PsuSpot; center: Vec3; rotation: Vec3; dims: Vec3 }
  /** Altura de la cubierta de la fuente; null si la caja no tiene. */
  shroudY: number | null
  /** Cubierta de la fuente bajo el techo (Torrent); null si no la hay. */
  topShroudY: number | null
  grommets: [number, number][]
  expansion: { x: number; y: number[] }
  fans: FanPlacement[]
  cables: { atx24: Vec3[]; eps: Vec3[]; gpu: Vec3[][] }
  anchors: Record<PartId, Vec3>
  /** El primer M.2 queda debajo de la torre de aletas (pasa en las placas pequeñas): hay que apartar el disipador para verlo. */
  ssdHidden: boolean
}

const SLOT_PITCH = 2.03

/**
 * Reutiliza objetos iguales entre montajes (distribución de la placa, función bp…): así, cambiar la velocidad
 * de un ventilador no obliga a regenerar la textura de la placa ni los miles de componentes pequeños.
 */
const shared = new Map<string, unknown>()
function reuse<T>(key: string, make: () => T): T {
  if (!shared.has(key)) shared.set(key, make())
  return shared.get(key) as T
}

/** Orientaciones del ventilador (modelado mirando a +Z) para que su cara delantera mire hacia fuera de la caja. */
const FACING: Record<FanPosition, Vec3> = {
  frontal: [0, 0, 0],
  trasera: [0, Math.PI, 0],
  techo: [-Math.PI / 2, 0, 0],
  inferior: [Math.PI / 2, 0, 0],
  lateral: [0, -Math.PI / 2, 0],
}

function gpuShape(gpu: Gpu, layout: BoardLayout, look: GpuLook | null): GpuShape {
  const length = gpu.length / 10
  const u0 = BOARD_REAR - 0.2
  const u1 = u0 + length
  const hb = 0.9
  const ht = length <= 16 ? 7.5 : length >= 30 ? 13.4 : 12
  const pcbV = layout.pcie[0].v - 0.1
  const shroudV = pcbV - gpu.slots * SLOT_PITCH
  const count = look?.fans ?? (length <= 17 ? 1 : length <= 25 ? 2 : 3)
  const fanSize = Math.min(look?.style === 'founders' ? 9 : 9.6, (length - 1.4) / count - 0.3, ht - hb - 0.8)
  const center = (u0 + u1) / 2
  const fanU = Array.from({ length: count }, (_, i) => center + (i - (count - 1) / 2) * (fanSize + 0.3))
  const kind = gpu.power.pin16 ? '16 pines' : gpu.power.pin8 > 0 ? '8 pines' : 'ninguno'
  const n = kind === '16 pines' ? 1 : gpu.power.pin8
  const cu = u1 - 5.2
  return {
    u0,
    u1,
    hb,
    ht,
    pcbV,
    shroudV,
    fanSize,
    fanU,
    power: { kind, count: n, u: Array.from({ length: n }, (_, i) => cu + (i - (n - 1) / 2) * 2.3) },
  }
}

function coolerShape(cooler: Cooler, ramTop: number): Omit<CoolerShape, 'radiator' | 'tubes'> {
  const sizes = cooler.fans.flatMap((fan) => Array.from({ length: fan.count }, () => fan.size / 10))
  const { u, v } = CPU_SPOT
  const top = (cooler.height ?? 60) / 10

  if (cooler.type === 'liquida') {
    return { type: cooler.type, top: CPU_TOP + 3.4, fins: [], finV: [v - 3, v + 3], finH0: CPU_TOP, fans: [], pump: { top: CPU_TOP + 3.4 } }
  }
  if (cooler.type === 'bajo-perfil') {
    const size = sizes[0] ?? 9.2
    // Aletas radiales bajo un ventilador que sopla hacia la placa.
    return {
      type: cooler.type,
      top,
      fins: [{ u0: u - size / 2 + 0.3, u1: u + size / 2 - 0.3 }],
      finV: [v - size / 2 + 0.3, v + size / 2 - 0.3],
      finH0: CPU_TOP + 0.6,
      fans: [{ u, h: top - size * 0.105, size }],
    }
  }

  const main = sizes[0] ?? 12
  const finV: [number, number] = [v - main / 2 - 0.1, v + main / 2 + 0.1]
  const finH0 = 3.3
  const raise = (fanU: number, size: number) => {
    // El ventilador que cae sobre la memoria se sube para no chocar con ella (como en la vida real).
    const overRam = fanU + 1.3 > -5.6
    const h = top - size / 2 - 0.2
    return overRam ? Math.max(h, ramTop + 0.3 + size / 2) : h
  }
  if (cooler.type === 'torre') {
    const fins = [{ u0: u - 2.5, u1: u + 2.5 }]
    const fans = sizes.map((size, i) => {
      const fu = i === 0 ? fins[0].u1 + 1.3 : fins[0].u0 - 1.3
      return { u: fu, h: raise(fu, size), size }
    })
    return { type: cooler.type, top, fins, finV, finH0, fans }
  }
  const fins = [
    { u0: u - 5.9, u1: u - 1.3 },
    { u0: u + 1.3, u1: u + 5.9 },
  ]
  const spots = [u, fins[1].u1 + 1.3]
  const fans = sizes.slice(0, 2).map((size, i) => ({ u: spots[i], h: raise(spots[i], size), size }))
  return { type: cooler.type, top, fins, finV, finH0, fans }
}

/** Cámara de detrás de la bandeja en las cajas de doble cámara (cm): ahí van la fuente y los cables. */
const REAR_CHAMBER = 9.8
/** Cara de arriba del suelo de la caja (patas + chapa). */
const FLOOR = 1

/** Dónde va la fuente según la caja, de canto o de pie cuando la caja lo pide. */
function psuPlacement(psu: Psu, spot: PsuSpot, w: number, h: number, d: number): Rig['psu'] {
  const [W, H, D] = psu.size === 'SFX' ? [12.5, 6.35, 10] : [15, 8.6, psu.watts >= 1000 ? 16 : 14]
  // Medidas que ocupa en el mundo (x, y, z) y giro, según cómo esté puesta.
  let size: Vec3 = [W, H, D]
  let rotation: Vec3 = [0, 0, 0]
  let x0: number
  let y0: number
  let z0: number
  switch (spot) {
    case 'arriba-detras':
      // Bajo el techo y detrás, con la toma de red en la trasera.
      x0 = -w / 2 + 2.5
      y0 = h - 1 - H
      z0 = -d / 2 + 0.6
      break
    case 'arriba-delante':
      // Bajo el techo, delante, donde no estorba a la gráfica.
      x0 = -w / 2 + 3
      y0 = h - 1.2 - H
      z0 = d / 2 - 1.2 - D
      break
    case 'delante-vertical':
      // De pie contra el frontal, con el ventilador mirando a la malla y los conectores hacia arriba.
      size = [W, D, H]
      rotation = [-Math.PI / 2, 0, 0]
      x0 = -w / 2 + 2.5
      y0 = h - 4.6 - D
      z0 = d / 2 - 2.6 - H
      break
    case 'camara-trasera':
      // De canto detrás de la bandeja, con el ventilador hacia el lateral de atrás (que tiene rejilla).
      size = [H, W, D]
      rotation = [0, 0, -Math.PI / 2]
      x0 = -w / 2 + 0.6
      y0 = FLOOR + 0.2
      z0 = -d / 2 + 1.2
      break
    case 'abajo-de-lado':
      // De canto en el suelo, pegada al lateral, con el ventilador hacia las ranuras de fuera.
      size = [H, W, D]
      rotation = [0, 0, Math.PI / 2]
      x0 = w / 2 - 1.2 - H
      y0 = FLOOR
      z0 = -d / 2 + 1.2
      break
    default:
      x0 = -w / 2 + 2.5
      y0 = FLOOR - 0.1
      z0 = -d / 2 + 0.6
  }
  const box = { x0, x1: x0 + size[0], y0, y1: y0 + size[1], z0, z1: z0 + size[2] }
  const center: Vec3 = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, (box.z0 + box.z1) / 2]
  return { ...box, size: psu.size, spot, center, rotation, dims: [W, H, D] }
}

function placeFans(build: Build, w: number, h: number, d: number, boardX: number, boardTop: number): FanPlacement[] {
  const used: Partial<Record<FanPosition, number>> = {}
  const groups = new Map<FanPosition, number>()
  for (const mount of build.fans) groups.set(mount.position, (groups.get(mount.position) ?? 0) + 1)

  return build.fans.map((mount, index) => {
    const fan = getFan(mount.fan)
    const s = fan.size / 10
    const depth = s * 0.21
    const i = used[mount.position] ?? 0
    used[mount.position] = i + 1
    const n = groups.get(mount.position) ?? 1
    const pitch = s + 0.6

    let position: Vec3
    switch (mount.position) {
      case 'frontal': {
        const lo = 2
        const hi = h - 2.5
        const step = n > 1 ? Math.min(pitch, (hi - lo - s) / (n - 1)) : 0
        const mid = (lo + hi) / 2
        position = [0, mid + ((n - 1) / 2 - i) * step, d / 2 - 2.4]
        break
      }
      case 'trasera':
        // Junto al panel trasero de la placa: su canto de arriba casi a la altura del de la placa.
        position = [boardX + 8.7, Math.min(h - 1.6, boardTop + 1) - s / 2 - i * pitch, -d / 2 + 1.5]
        break
      case 'techo':
        position = [2, h - 0.3 - depth / 2, -d / 2 + 3 + s / 2 + i * pitch]
        break
      case 'inferior':
        position = [1, 1.1 + depth / 2, d / 2 - 3 - s / 2 - i * pitch]
        break
      case 'lateral':
        position = [w / 2 - 0.8 - depth / 2, h - 6 - s / 2 - i * pitch, d / 2 - 4 - s / 2]
        break
    }
    const turns = (0.25 + (1.35 * fan.rpm * mount.speed) / 100 / 1800) * (mount.speed > 0 ? 1 : 0)
    return {
      key: `${index}-${mount.position}-${mount.fan}`,
      position,
      rotation: FACING[mount.position],
      size: s,
      spin: mount.direction === 'entrada' ? turns : -turns,
      ring: mount.position === 'frontal',
      direction: mount.direction,
      slot: mount.position,
      look: fanLooks[mount.fan] ?? fallbackFan,
    }
  })
}

export function computeRig(build: Build): Rig {
  const cpu = getCpu(build.cpu)
  const board = getMotherboard(build.motherboard)
  const ram = getRam(build.ram)
  const gpu = build.gpu ? getGpu(build.gpu) : null
  const ssds = build.ssds.map(getSsd)
  const psu = getPsu(build.psu)
  const cooler = getCooler(build.cooler)
  const pcCase = getCase(build.pcCase)

  const w = pcCase.dimensions.width / 10
  const h = pcCase.dimensions.height / 10
  const d = pcCase.dimensions.depth / 10
  const caseLook = caseLooks[pcCase.id] ?? caseLooks['case-05']
  const spot = caseLook.psuSpot ?? 'abajo'

  // La placa se atornilla atrás, a 1 cm de la bandeja, y a la altura que marca cada caja.
  // En las de doble cámara la bandeja está más adentro: detrás queda la cámara de la fuente.
  const boardX = -w / 2 + 1 + (spot === 'camara-trasera' ? REAR_CHAMBER : 0)
  const offset: Vec3 = [0, h - caseLook.topGap - BOARD_TOP, -d / 2 + 1.5 - BOARD_REAR]
  const bp = reuse(`bp|${boardX}|${offset[1]}|${offset[2]}`, () => (u: number, v: number, hh = 0): Vec3 => [boardX + hh, v + offset[1], u + offset[2]])
  const layout = reuse(`placa|${board.size}|${board.ramSlots}|${board.m2Slots}`, () => boardLayout(board))

  const ramHeight = ram.height / 10
  const slots = layout.ramSlots
  const order = slots.length >= 4 ? [1, 3, 0, 2] : [0, 1]
  const sticks = order.slice(0, Math.min(ram.modules, slots.length)).map((i) => slots[i]).sort((a, b) => a - b)
  const ramTop = RAM_BOTTOM + ramHeight

  const psuShape = psuPlacement(psu, spot, w, h, d)
  const shroudY = spot !== 'abajo' || !caseLook.shroud ? null : psuShape.y1 + caseLook.shroud.gap
  const topShroudY = spot === 'arriba-detras' && caseLook.shroud ? psuShape.y0 - caseLook.shroud.gap : null

  // SSD: los NVMe ocupan los M.2 en orden; los SATA van sobre la cubierta de la fuente (o en el suelo).
  const nvme = ssds.filter((ssd) => ssd.form === 'M.2')
  const sataDrives = ssds.filter((ssd) => ssd.form === '2.5')
  const sataBase = (shroudY ?? 0.9) + 0.4
  const ssdLayout = {
    m2: nvme.slice(0, layout.m2.length).map((ssd, slot) => ({ ssd, slot })),
    sata: sataDrives.map((ssd, i): { ssd: Ssd; position: Vec3 } => ({ ssd, position: [w / 2 - 6, sataBase + i * 0.8, d / 2 - 9] })),
  }

  const gpuS = gpu ? gpuShape(gpu, layout, gpuLooks[gpu.id] ?? null) : null
  const coolerBase = coolerShape(cooler, ramTop)
  const coolerS: CoolerShape = { ...coolerBase }
  if (cooler.type === 'liquida' && cooler.radiator) {
    const fanSize = (cooler.fans[0]?.size ?? 120) / 10
    const length = cooler.radiator / 10 + 3.4
    const thickness = coolerLooks[cooler.id]?.radiatorThickness ?? 2.7
    const count = cooler.fans.reduce((sum, fan) => sum + fan.count, 0)
    const pump = bp(CPU_SPOT.u + 1.6, CPU_SPOT.v + 1.2, CPU_TOP + 2.4)
    const x = 2
    if (topShroudY !== null) {
      // Con la fuente bajo el techo, el radiador va de pie tras los ventiladores del frontal.
      const zc = d / 2 - 6.6 - thickness / 2
      const y = Math.min(h / 2 + 1, topShroudY - 0.5 - length / 2)
      const fanZ = zc - thickness / 2 - fanSize * 0.105
      coolerS.radiator = {
        center: [x, y, zc],
        length,
        width: fanSize + 0.6,
        thickness,
        fanSize,
        front: true,
        fans: Array.from({ length: count }, (_, i): Vec3 => [x, y + (i - (count - 1) / 2) * (fanSize + 0.2), fanZ]),
      }
      coolerS.tubes = [0, 1].map((k) => {
        const start: Vec3 = [pump[0], pump[1] + k * 1.4, pump[2]]
        const e: Vec3 = [x - 3.5, y + length / 2 - 2 - k * 1.6, zc - thickness / 2 - 0.4]
        return [start, [start[0] + 4, start[1] + 1, start[2] + 2], [e[0], e[1], e[2] - 6], e]
      })
    } else {
      const y = h - 0.4 - thickness / 2
      const zc = -d / 2 + 2.5 + length / 2
      const fanY = y - thickness / 2 - fanSize * 0.105
      coolerS.radiator = {
        center: [x, y, zc],
        length,
        width: fanSize + 0.6,
        thickness,
        fanSize,
        fans: Array.from({ length: count }, (_, i): Vec3 => [x, fanY, zc + (i - (count - 1) / 2) * (fanSize + 0.2)]),
      }
      const end = (dz: number): Vec3 => [x - 3.5, y - thickness / 2 - 0.4, zc + length / 2 - 2 + dz]
      coolerS.tubes = [0, 1].map((k) => {
        const dz = k * 1.6
        const start: Vec3 = [pump[0], pump[1] + k * 1.4, pump[2]]
        const e = end(dz)
        return [start, [start[0] + 4, start[1] + 1.5, start[2] + 1], [e[0], e[1] - 4, e[2] - 3], e]
      })
    }
  }

  const pcieY = bp(0, layout.pcie[0].v)[1]
  const expansion = {
    x: boardX + 5.9,
    y: Array.from({ length: pcCase.expansionSlots }, (_, i) => pcieY - 1.12 - i * SLOT_PITCH),
  }

  // Cables: 24 pines por el canto delantero de la placa, 8 pines de la CPU por arriba y los de la gráfica hasta la fuente.
  const a = layout.atx24
  const au = (a.u0 + a.u1) / 2
  const av = (a.v0 + a.v1) / 2
  const atx24: Vec3[] = [bp(au, av, 1.6), bp(au + 1.3, av, 3.3), bp(au + 4.1, av - 0.2, 2.9), bp(au + 5.1, av - 0.4, 0.2), bp(au + 5.1, av - 0.4, -1.1)]
  const eps: Vec3[] = [bp(-19.7, 43.1, 1.5), bp(-19.4, 43.4, 3.1), bp(-17, 44.9, 2.9), bp(-15, 45.2, 0.1), bp(-15, 45.2, -1.1)]
  const grommets: [number, number][] = []
  const gpuCables: Vec3[][] = []
  if (gpuS) {
    for (const cu of gpuS.power.u) {
      const p0 = bp(cu, gpuS.pcbV + 0.7, gpuS.ht + 0.8)
      const p1: Vec3 = [p0[0] + 1.9, p0[1] - 1.7, p0[2] + 0.5]
      const gx = Math.min(w / 2 - 5, p1[0] + 1)
      if (shroudY !== null) {
        grommets.push([gx, p0[2] + 1.6])
        gpuCables.push([p0, p1, [Math.min(w / 2 - 4.3, p1[0] + 1.6), (p1[1] + shroudY) / 2, p0[2] + 1.2], [gx, shroudY + 0.7, p0[2] + 1.6], [gx, shroudY - 1.9, p0[2] + 1.6]])
      } else if (spot === 'camara-trasera') {
        // Cruza la bandeja por un pasacables y baja por detrás hasta la fuente.
        const tray = boardX - 0.45
        gpuCables.push([p0, p1, [tray + 1.2, p1[1] - 1, p1[2] + 1], [tray - 1.2, p1[1] - 1.5, p1[2] + 1], [psuShape.x1 - 1.5, psuShape.y1 - 1, p1[2] + 1]])
      } else {
        // Hasta los conectores de la fuente: por encima si está abajo, por debajo si está arriba.
        const below = psuShape.center[1] < p1[1]
        const end: Vec3 = below
          ? [psuShape.x1 - 1, psuShape.y1 + 0.4, Math.min(psuShape.z1 - 1.5, p1[2])]
          : [(psuShape.x0 + psuShape.x1) / 2, psuShape.y0 - 0.4, psuShape.z0 + 1.5]
        gpuCables.push([p0, p1, [p1[0] + 0.5, (p1[1] + end[1]) / 2, (p1[2] + end[2]) / 2], end])
      }
    }
  }
  if (shroudY !== null) grommets.push([-w / 2 + 4.5, 4.5])

  const fans = placeFans(build, w, h, d, boardX, bp(0, layout.v1)[1])
  const firstFan = fans.find((fan) => fan.slot === 'trasera') ?? fans[0]
  const ssdAnchor = ssdLayout.m2.length
    ? bp(layout.m2[0].u0 + 4, layout.m2[0].v + 0.8, 0.7)
    : ssdLayout.sata.length
      ? ([ssdLayout.sata[0].position[0], ssdLayout.sata[0].position[1] + 0.6, ssdLayout.sata[0].position[2]] as Vec3)
      : bp(layout.m2[0].u0 + 4, layout.m2[0].v + 0.8, 0.7)

  const ssdHidden = ssdLayout.m2.length > 0 && coolerS.fins.length > 0 && layout.m2[0].v > coolerS.finV[0] + 0.5

  const anchors: Record<PartId, Vec3> = {
    placa: bp(layout.chipset.u - 3.5, layout.chipset.v - 0.5, 0.3),
    cpu: bp(CPU_SPOT.u, CPU_SPOT.v + 2.5, 0.9),
    disipador:
      cooler.type === 'liquida'
        ? bp(CPU_SPOT.u, CPU_SPOT.v + 3.2, coolerS.top)
        : bp(CPU_SPOT.u, coolerS.finV[1] + 0.3, coolerS.top - 1),
    ram: bp(sticks.reduce((sum, u) => sum + u, 0) / Math.max(1, sticks.length), layout.ramV + 7.5, ramTop + 0.2),
    ssd: ssdAnchor,
    gpu: gpuS ? bp(gpuS.u0 + 13.2, gpuS.pcbV + 0.6, gpuS.ht + 0.5) : bp(-8, 26, 12.5),
    // En la cámara trasera, el anclaje está en la cara que da al lateral de atrás (desde ahí se ve).
    fuente: spot === 'camara-trasera' ? [psuShape.x0, psuShape.y1 - 2, psuShape.z0 + 6.9] : [psuShape.x1, psuShape.y1 + 0.1, psuShape.z0 + 6.9],
    ventiladores: firstFan ? [firstFan.position[0], firstFan.position[1] - firstFan.size / 2 - 0.4, firstFan.position[2]] : [0, h / 2, -d / 2 + 1.5],
  }

  return {
    looks: {
      pcCase: caseLook,
      gpu: gpu ? (gpuLooks[gpu.id] ?? gpuLooks['gpu-06']) : null,
      board: boardLooks[board.id] ?? boardLooks['mb-09'],
      cooler: coolerLooks[cooler.id] ?? coolerLooks['cool-04'],
      ram: ramLooks[ram.id] ?? ramLooks['ram-07'],
      psu: psuLooks[psu.id] ?? psuLooks['psu-03'],
    },
    parts: { cpu, board, ram, gpu, ssds, psu, cooler, pcCase },
    case: { w, h, d, feet: 0.8, wall: 0.15 },
    boardX,
    offset,
    board: layout,
    bp,
    ram: { sticks, height: ramHeight },
    ssd: ssdLayout,
    gpu: gpuS,
    cooler: coolerS,
    psu: psuShape,
    shroudY,
    topShroudY,
    grommets,
    expansion,
    fans,
    cables: { atx24, eps, gpu: gpuCables },
    anchors,
    ssdHidden,
  }
}
