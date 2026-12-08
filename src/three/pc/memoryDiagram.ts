/// <reference lib="dom" />
import type { RamKit, Ssd } from '../../catalog/types.ts'

/**
 * Lupas de la memoria: lo que se ve «dentro» de un chip de RAM y dentro del SSD.
 * Todo sale de la ficha de la pieza montada; el tiempo es el del simulador, a cámara lenta.
 */

export const LENS = { w: 800, h: 900 }
export type LensMode = 'ram' | 'ssd'

const W = LENS.w
const H = LENS.h
const FONT = 'Inter Variable, Arial, Helvetica, sans-serif'
const CYAN = '#38bdf8'
const AMBER = '#fbbf24'
const GREEN = '#4ade80'
const MUTED = '#94a3b8'

// ------------------------------------------------------------------ cálculos (con pruebas)

/** Filas y columnas de celdas que se dibujan en la lupa de la RAM. */
export const CELLS = { rows: 10, cols: 16 }
/** Una vuelta de refresco en la animación (s): en la RAM real son, como mucho, 64 ms. */
export const REFRESH_CYCLE = 4
/** Ritmo al que se escapa la carga: tras una vuelta entera queda algo menos de la mitad. */
const LEAK = REFRESH_CYCLE / Math.log(1 / 0.45)
/** Por debajo de esta carga el chip ya no distinguiría un 1 de un 0. */
export const READ_THRESHOLD = 0.3

/** El bit que guarda cada celda: un patrón fijo que parece aleatorio. */
export function cellBit(row: number, col: number) {
  const h = Math.sin(row * 127.1 + col * 311.7) * 43758.5453
  return h - Math.floor(h) > 0.45 ? 1 : 0
}

/** Cuánto tiempo hace que se refrescó la fila (las filas se refrescan una tras otra). */
export function sinceRefresh(row: number, time: number) {
  const offset = (row / CELLS.rows) * REFRESH_CYCLE
  return (((time - offset) % REFRESH_CYCLE) + REFRESH_CYCLE) % REFRESH_CYCLE
}

/** Carga de una celda que guarda un 1 (entre 0 y 1). Un 0 no tiene carga. */
export function cellCharge(row: number, time: number) {
  return Math.exp(-sinceRefresh(row, time) / LEAK)
}

/** Ancho de banda de un módulo (GB/s): millones de transferencias por segundo × 8 bytes del bus. */
export function moduleBandwidth(ram: RamKit) {
  return (ram.speed * 8) / 1000
}

/** Chips NAND que dibuja la lupa del SSD y bloques que reparte el controlador en cada vuelta. */
export const NAND_CHIPS = 4
export const BLOCKS = 8
/** Una vuelta del reparto (s). */
export const STRIPE_CYCLE = 4

/** A qué chip va cada bloque: uno a cada chip, por turnos, para que trabajen todos a la vez. */
export function stripeChip(block: number) {
  return block % NAND_CHIPS
}

/** Disco duro mecánico de referencia (MB/s). */
export const HDD_SPEED = 200
/** Tamaño del archivo de la carrera (MB). */
export const RACE_FILE = 10_000

/** Segundos reales que tarda en leerse el archivo de la carrera a la velocidad dada (MB/s). */
export function readSeconds(speed: number, size = RACE_FILE) {
  return size / speed
}

// ------------------------------------------------------------------ dibujo

const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1)
const smooth = (t: number) => t * t * (3 - 2 * t)
const decimal = (n: number, digits = 1) => n.toFixed(digits).replace('.', ',')

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string, line = 3) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = line
    ctx.stroke()
  }
}

/** Escribe el texto al tamaño indicado o más pequeño si no cabe en el ancho. */
function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, maxW: number, size: number, color: string, weight = 700, align: CanvasTextAlign = 'left') {
  let s = size
  ctx.font = `${weight} ${s}px ${FONT}`
  while (s > 12 && ctx.measureText(value).width > maxW) {
    s -= 2
    ctx.font = `${weight} ${s}px ${FONT}`
  }
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(value, x, y)
}

function segment(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, width = 2, dash: number[] = []) {
  ctx.beginPath()
  ctx.setLineDash(dash)
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
  ctx.setLineDash([])
}

function background(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, W, H)
  box(ctx, 4, 4, W - 8, H - 8, 28, 'rgba(10, 17, 32, 0.94)', 'rgba(71, 85, 105, 0.9)', 5)
}

function header(ctx: CanvasRenderingContext2D, title: string, subtitle: string) {
  text(ctx, title, 44, 58, W - 88, 38, '#f1f5f9', 800)
  text(ctx, subtitle, 44, 102, W - 88, 24, MUTED, 600)
}

/** Barra de velocidad con su rótulo y su cifra. */
function speedBar(ctx: CanvasRenderingContext2D, y: number, label: string, value: string, fill: number, color: string) {
  text(ctx, label, 44, y, 250, 22, '#e2e8f0', 600)
  box(ctx, 300, y - 13, 340, 26, 13, 'rgba(2, 6, 23, 0.8)')
  if (fill > 0) box(ctx, 300, y - 13, Math.max(26, 340 * fill), 26, 13, color)
  text(ctx, value, W - 44, y, 120, 22, color, 800, 'right')
}

// ---------------------------------------------------------- RAM

/** La RAM: un módulo, la lupa sobre uno de sus chips con las celdas que pierden carga y el refresco que pasa fila a fila. */
function drawRam(ctx: CanvasRenderingContext2D, ram: RamKit, time: number) {
  const size = ram.capacity / ram.modules
  header(ctx, 'Dentro de un chip de RAM', `${ram.modules} × ${size} GB ${ram.type}-${ram.speed} · ${ram.name}`)

  // Módulo con sus chips; el tercero lleva la lupa.
  const mx = 60
  const my = 140
  const mw = W - 120
  const mh = 84
  box(ctx, mx, my, mw, mh, 8, '#14532d', '#22c55e', 2)
  for (let i = 0; i < 40; i++) box(ctx, mx + 12 + i * ((mw - 24) / 40), my + mh - 12, (mw - 24) / 40 - 3, 10, 1, '#d4a72c')
  const chipW = (mw - 60) / 8
  const zoomChip = 2
  for (let i = 0; i < 8; i++) {
    const cx = mx + 30 + i * chipW
    box(ctx, cx + 4, my + 12, chipW - 8, mh - 34, 4, '#0b0f17', i === zoomChip ? CYAN : '#334155', i === zoomChip ? 3 : 1.5)
  }

  // Rejilla de celdas: cada una, un condensador que guarda un bit.
  const gx = 60
  const gy = 300
  const gw = W - 120
  const gh = 380
  const cx0 = mx + 30 + zoomChip * chipW + 4
  segment(ctx, cx0, my + mh - 22, gx, gy - 8, 'rgba(56, 189, 248, 0.5)', 2, [8, 6])
  segment(ctx, cx0 + chipW - 8, my + mh - 22, gx + gw, gy - 8, 'rgba(56, 189, 248, 0.5)', 2, [8, 6])
  box(ctx, gx - 8, gy - 8, gw + 16, gh + 16, 14, 'rgba(56, 189, 248, 0.05)', 'rgba(56, 189, 248, 0.5)', 2)

  const cw = gw / CELLS.cols
  const ch = gh / CELLS.rows
  const refreshRow = Math.floor(((time % REFRESH_CYCLE) / REFRESH_CYCLE) * CELLS.rows)
  // Cada 2,5 s se lee una fila entera y sus bits salen hacia la CPU.
  const READ = 2.5
  const readIndex = Math.floor(time / READ)
  const readRow = Math.floor(((Math.sin(readIndex * 12.9898) * 43758.5453) % 1 + 1) % 1 * CELLS.rows)
  const readT = (time % READ) / READ

  for (let r = 0; r < CELLS.rows; r++) {
    const y = gy + r * ch
    if (r === refreshRow) box(ctx, gx - 4, y + 1, gw + 8, ch - 2, 6, 'rgba(251, 191, 36, 0.18)', AMBER, 2)
    if (r === readRow && readT < 0.6) box(ctx, gx - 4, y + 1, gw + 8, ch - 2, 6, 'rgba(74, 222, 128, 0.16)', GREEN, 2)
    const charge = cellCharge(r, time)
    for (let c = 0; c < CELLS.cols; c++) {
      const x = gx + c * cw
      const pad = Math.min(cw, ch) * 0.2
      const bw = cw - pad * 2
      const bh = ch - pad * 2
      box(ctx, x + pad, y + pad, bw, bh, 4, 'rgba(2, 6, 23, 0.85)', 'rgba(148, 163, 184, 0.35)', 1.5)
      if (cellBit(r, c)) {
        const fh = bh * charge
        const low = charge < 0.55
        box(ctx, x + pad, y + pad + bh - fh, bw, fh, 4, low ? 'rgba(56, 189, 248, 0.45)' : CYAN)
      }
    }
  }
  // Bits de la fila leída camino de la CPU.
  if (readT < 0.85) {
    const y = gy + readRow * ch + ch / 2
    for (let c = 0; c < CELLS.cols; c += 2) {
      const p = clamp01(readT * 1.6 - c * 0.02)
      const x = gx + c * cw + cw / 2 + p * (gw - c * cw + 30)
      if (x > gx + gw + 4) continue
      ctx.globalAlpha = 1 - p
      box(ctx, x - 6, y - 6, 12, 12, 6, GREEN)
      ctx.globalAlpha = 1
    }
  }
  text(ctx, 'Lectura → CPU', gx + gw, gy - 26, 260, 20, GREEN, 700, 'right')
  text(ctx, 'Refresco', gx, gy - 26, 200, 20, AMBER, 700)

  // Leyenda
  const ly = 722
  box(ctx, 44, ly - 13, 22, 26, 4, CYAN)
  text(ctx, '1: condensador con carga', 76, ly, 300, 22, '#e2e8f0', 600)
  box(ctx, 420, ly - 13, 22, 26, 4, 'rgba(2, 6, 23, 0.85)', 'rgba(148, 163, 184, 0.5)', 1.5)
  text(ctx, '0: sin carga', 452, ly, 300, 22, '#e2e8f0', 600)
  text(ctx, 'La carga se escapa: cada fila se recarga, como mucho, cada 64 ms.', 44, ly + 40, W - 88, 21, MUTED, 600)

  // Velocidad comparada con un SSD rápido.
  const gbs = moduleBandwidth(ram)
  speedBar(ctx, 815, `Este módulo (${ram.type})`, `${decimal(gbs)} GB/s`, 1, CYAN)
  speedBar(ctx, 855, 'Un SSD NVMe rápido', '7 GB/s', 7 / gbs, MUTED)
}

// ---------------------------------------------------------- SSD

function link(ssd: Ssd) {
  return ssd.interface === 'NVMe' ? `PCIe ${ssd.pcieGen ?? 4}.0 x4` : 'SATA III'
}

const capacity = (gb: number) => (gb >= 1000 ? `${decimal(gb / 1000, gb % 1000 ? 1 : 0)} TB` : `${gb} GB`)
const BLOCK_COLORS = ['#38bdf8', '#fbbf24', '#4ade80', '#f472b6']

/** El SSD: el controlador reparte los bloques entre los chips NAND, las celdas guardan electrones y una carrera contra un disco duro. */
function drawSsd(ctx: CanvasRenderingContext2D, ssd: Ssd, time: number) {
  header(ctx, 'Dentro del SSD', `${ssd.name} · ${capacity(ssd.capacity)} · ${link(ssd)}`)

  // Controlador y chips NAND unidos por sus canales.
  const ctrl = { x: 270, y: 168, w: 260, h: 70 }
  const chipY = 330
  const chipW = 150
  const chipH = 110
  const gap = (W - 88 - NAND_CHIPS * chipW) / (NAND_CHIPS - 1)
  const chipX = (i: number) => 44 + i * (chipW + gap)
  text(ctx, `Datos desde la CPU (${link(ssd)})`, W / 2, 138, W - 88, 20, MUTED, 600, 'center')
  for (let i = 0; i < NAND_CHIPS; i++) segment(ctx, W / 2, ctrl.y + ctrl.h, chipX(i) + chipW / 2, chipY, 'rgba(148, 163, 184, 0.45)', 3)
  box(ctx, ctrl.x, ctrl.y, ctrl.w, ctrl.h, 12, '#1e293b', CYAN, 3)
  text(ctx, 'Controlador', W / 2, ctrl.y + ctrl.h / 2, ctrl.w - 20, 26, '#e2e8f0', 800, 'center')

  // Reparto: los bloques bajan de cuatro en cuatro, uno a cada chip a la vez.
  const t = (time % STRIPE_CYCLE) / STRIPE_CYCLE
  const waves = BLOCKS / NAND_CHIPS
  for (let i = 0; i < NAND_CHIPS; i++) {
    const x = chipX(i)
    box(ctx, x, chipY, chipW, chipH, 8, '#0b0f17', '#475569', 2)
    text(ctx, `NAND ${i + 1}`, x + chipW / 2, chipY + 22, chipW - 16, 18, MUTED, 700, 'center')
  }
  for (let b = 0; b < BLOCKS; b++) {
    const wave = Math.floor(b / NAND_CHIPS)
    const start = wave * (0.8 / waves)
    const p = clamp01((t - start) / (0.8 / waves))
    const chip = stripeChip(b)
    const color = BLOCK_COLORS[chip]
    if (p >= 1) {
      // Ya guardado: se apila dentro de su chip.
      const x = chipX(chip) + 20 + wave * 58
      box(ctx, x, chipY + 50, 50, 44, 6, color)
      text(ctx, String(b + 1), x + 25, chipY + 72, 40, 20, '#0b0f17', 800, 'center')
      continue
    }
    if (p <= 0) continue
    const s = smooth(p)
    // Entra por arriba en el controlador, se esconde dentro mientras decide el chip y baja por su canal.
    if (s > 0.35 && s < 0.45) continue
    const toX = chipX(chip) + chipW / 2
    const toY = chipY + 72
    const below = ctrl.y + ctrl.h + 20
    const k = (s - 0.45) / 0.55
    const x = s < 0.4 ? W / 2 : W / 2 + (toX - W / 2) * k
    const y = s < 0.4 ? 120 + (ctrl.y - 20 - 120) * (s / 0.35) : below + (toY - below) * k
    box(ctx, x - 22, y - 18, 44, 36, 6, color)
    text(ctx, String(b + 1), x, y, 36, 18, '#0b0f17', 800, 'center')
  }
  text(ctx, 'Cada bloque a un chip distinto: los cuatro escriben a la vez.', W / 2, chipY + chipH + 30, W - 88, 21, MUTED, 600, 'center')

  // Celdas flash apiladas: los electrones quedan atrapados aunque no haya corriente.
  const sy = 505
  const layers = 9
  const sx = 60
  const sw = 300
  const lh = 18
  box(ctx, sx - 12, sy - 12, sw + 24, layers * lh + 24, 10, 'rgba(148, 163, 184, 0.06)', 'rgba(148, 163, 184, 0.4)', 2)
  for (let l = 0; l < layers; l++) {
    const y = sy + l * lh
    segment(ctx, sx, y + lh / 2, sx + sw, y + lh / 2, 'rgba(148, 163, 184, 0.35)', 2)
    for (let c = 0; c < 6; c++) {
      const x = sx + 25 + c * 50
      box(ctx, x - 12, y + 2, 24, lh - 4, 4, '#1e293b', '#64748b', 1.5)
      if (cellBit(l, c + 3)) {
        for (let e = 0; e < 3; e++) {
          const jitter = Math.sin(time * 3 + l * 1.7 + c * 2.3 + e * 2.1) * 1.5
          ctx.beginPath()
          ctx.arc(x - 7 + e * 7, y + lh / 2 + jitter, 2.6, 0, Math.PI * 2)
          ctx.fillStyle = AMBER
          ctx.fill()
        }
      }
    }
  }
  text(ctx, 'Celdas apiladas en capas', 400, sy + 14, 360, 24, '#e2e8f0', 700)
  text(ctx, '(cientos en un chip real)', 400, sy + 46, 360, 20, MUTED, 600)
  ctx.beginPath()
  ctx.arc(412, sy + 88, 5, 0, Math.PI * 2)
  ctx.fillStyle = AMBER
  ctx.fill()
  text(ctx, 'Electrones atrapados: el dato', 426, sy + 88, 340, 20, '#e2e8f0', 600)
  text(ctx, 'sigue ahí al apagar el PC.', 426, sy + 116, 340, 20, '#e2e8f0', 600)

  // Carrera: leer el mismo archivo con este SSD y con un disco duro.
  const ry = 735
  const real = { ssd: readSeconds(ssd.read), hdd: readSeconds(HDD_SPEED) }
  const RACE = 8
  const raceT = time % RACE
  // El SSD acaba en 2 s de animación; el disco duro avanza a su ritmo, proporcionalmente más lento.
  const scale = 2 / real.ssd
  text(ctx, `Leer un juego de ${RACE_FILE / 1000} GB`, 44, ry, 380, 24, '#f1f5f9', 800)
  const ssdFill = clamp01(raceT / (real.ssd * scale))
  const hddFill = clamp01(raceT / (real.hdd * scale))
  speedBar(ctx, ry + 50, `SSD (${ssd.read.toLocaleString('es-ES')} MB/s)`, `${decimal(real.ssd)} s`, ssdFill, CYAN)
  speedBar(ctx, ry + 95, `Disco duro (${HDD_SPEED} MB/s)`, `${Math.round(real.hdd)} s`, hddFill, '#f87171')
  if (ssdFill >= 1) text(ctx, `El SSD, ${Math.round(real.hdd / real.ssd)} veces más rápido`, W - 44, ry, 340, 22, CYAN, 800, 'right')
}

/** Dibuja la lupa entera en el lienzo. */
export function drawMemoryLens(ctx: CanvasRenderingContext2D, mode: LensMode, part: RamKit | Ssd, time: number) {
  background(ctx)
  if (mode === 'ram') drawRam(ctx, part as RamKit, time)
  else drawSsd(ctx, part as Ssd, time)
}
