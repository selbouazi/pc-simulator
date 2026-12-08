/// <reference lib="dom" />
import type { Cpu, Gpu } from '../../catalog/types.ts'
import { frameClock, frameStep } from './frameSequence.ts'

/**
 * Lupa de la escena de la gráfica: la CPU y la GPU dibujan la misma imagen, píxel a píxel.
 * La CPU, con pocos núcleos grandes, va de unos pocos en unos pocos; la GPU, con miles de núcleos sencillos,
 * hace una fila entera de golpe. Debajo, el camino de los datos hasta la gráfica en este montaje.
 */

export const GPU_LENS = { w: 800, h: 520 }

const W = GPU_LENS.w
const H = GPU_LENS.h
const FONT = 'Inter Variable, Arial, Helvetica, sans-serif'
const CYAN = '#38bdf8'
const MUTED = '#94a3b8'

/** Imagen que dibujan las dos: tantos píxeles de ancho y de alto. */
export const PIXELS = { cols: 24, rows: 14 }
/** Una vuelta de la carrera (s). */
export const RACE_CYCLE = 6
/** Píxeles que hace la GPU por tic: una fila entera a la vez. */
const GPU_PER_TICK = PIXELS.cols
/** Tics que tarda un núcleo de la CPU en cada píxel. */
const CPU_TICKS = 4
/** Tics por segundo de la animación. */
const TICKS = 10

/** Píxeles terminados por cada una en el instante t de la vuelta: la CPU, un píxel por núcleo cada pocos tics (cada píxel le cuesta más). */
export function pixelsDone(cores: number, t: number) {
  const ticks = Math.floor(t * TICKS)
  const total = PIXELS.cols * PIXELS.rows
  return { cpu: Math.min(total, Math.floor(ticks / CPU_TICKS) * cores), gpu: Math.min(total, ticks * GPU_PER_TICK) }
}

const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1)

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string, width = 3) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke()
  }
}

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

/** Color del píxel (c, r) del paisaje: cielo, sol, montañas y suelo, como en el monitor. */
function pixelColor(c: number, r: number) {
  const x = c / PIXELS.cols
  const y = r / PIXELS.rows
  if (Math.hypot(x - 0.68, (y - 0.48) * 0.6) < 0.07) return '#fde68a'
  const ridge = 0.62 - 0.22 * Math.abs(Math.sin(x * 7.5))
  if (y > 0.75) return '#14532d'
  if (y > ridge) return '#4c1d95'
  return y < 0.3 ? '#1d4ed8' : '#f97316'
}

/** La imagen a medio hacer: los píxeles ya calculados con su color y el resto en negro. */
function picture(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, done: number, color: string) {
  const cw = w / PIXELS.cols
  const ch = h / PIXELS.rows
  box(ctx, x - 4, y - 4, w + 8, h + 8, 6, '#05070a', 'rgba(148, 163, 184, 0.4)', 2)
  for (let i = 0; i < done; i++) {
    const c = i % PIXELS.cols
    const r = Math.floor(i / PIXELS.cols)
    ctx.fillStyle = pixelColor(c, r)
    ctx.fillRect(x + c * cw, y + r * ch, cw + 0.5, ch + 0.5)
  }
  const total = PIXELS.cols * PIXELS.rows
  if (done < total) {
    // Los píxeles en los que se está trabajando ahora mismo.
    const c = done % PIXELS.cols
    const r = Math.floor(done / PIXELS.cols)
    ctx.strokeStyle = color
    ctx.lineWidth = 2.5
    ctx.strokeRect(x + c * cw, y + r * ch, cw, ch)
  }
}

/** Núcleos dibujados: la CPU, unos pocos grandes; la GPU, una nube de puntitos. */
function coreRow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, kind: 'cpu' | 'gpu', count: number, time: number, busy: boolean) {
  if (kind === 'cpu') {
    const n = Math.min(count, 16)
    const size = Math.min(34, (w - (n - 1) * 6) / n)
    for (let i = 0; i < n; i++) {
      const on = busy && Math.floor(time * TICKS + i) % 2 === 0
      box(ctx, x + i * (size + 6), y, size, size, 6, on ? '#13304f' : '#0f172a', on ? '#60a5fa' : '#334155', 2)
    }
    return
  }
  const cols = 40
  const rows = 4
  const s = w / cols
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const on = busy && (c + r * 3 + Math.floor(time * TICKS)) % 3 !== 0
      ctx.fillStyle = on ? '#4ade80' : '#1e293b'
      ctx.fillRect(x + c * s + 1, y + r * (s + 1), s - 2, s - 1)
    }
}

/** Camino de los datos de la escena hasta quien la dibuja; se enciende mientras viajan. */
function route(ctx: CanvasRenderingContext2D, cpu: Cpu, gpu: Gpu | null, time: number) {
  const steps = gpu
    ? ['RAM', 'CPU', `PCIe ${gpu.pcie.gen}.0 x${gpu.pcie.lanes}`, `VRAM ${gpu.vram} GB ${gpu.vramType}`, 'GPU']
    : ['RAM compartida', 'Controlador de memoria', cpu.igpu ? `iGPU (${cpu.igpu.name})` : 'iGPU']
  const moving = frameStep(frameClock(time)) === 'datos'
  const y = H - 52
  const gap = 34
  ctx.font = `700 19px ${FONT}`
  const widths = steps.map((s) => Math.max(70, ctx.measureText(s).width + 26))
  let total = widths.reduce((a, b) => a + b, 0) + gap * (steps.length - 1)
  const k = total > W - 60 ? (W - 60) / total : 1
  total *= k
  let x = (W - total) / 2
  const active = moving ? Math.floor(clamp01((frameClock(time) % 1.4) / 1.4) * steps.length) : -1
  steps.forEach((label, i) => {
    const w = widths[i] * k
    const on = i === active
    box(ctx, x, y - 20, w, 40, 10, on ? 'rgba(56, 189, 248, 0.3)' : 'rgba(148, 163, 184, 0.1)', on ? CYAN : 'rgba(148, 163, 184, 0.45)', 2)
    text(ctx, label, x + w / 2, y, w - 12, 19, on ? '#e0f2fe' : '#e2e8f0', 700, 'center')
    if (i < steps.length - 1) text(ctx, '→', x + w + (gap * k) / 2, y, gap, 22, MUTED, 800, 'center')
    x += w + gap * k
  })
  text(ctx, gpu ? 'Camino de los datos hasta la gráfica dedicada' : 'La iGPU usa la misma RAM que la CPU', W / 2, y - 40, W - 60, 18, MUTED, 600, 'center')
}

export function drawGpuLens(ctx: CanvasRenderingContext2D, cpu: Cpu, gpu: Gpu | null, time: number) {
  ctx.clearRect(0, 0, W, H)
  box(ctx, 4, 4, W - 8, H - 8, 26, 'rgba(10, 17, 32, 0.94)', 'rgba(71, 85, 105, 0.9)', 5)
  const t = time % RACE_CYCLE
  const done = pixelsDone(cpu.cores, t)
  const total = PIXELS.cols * PIXELS.rows
  const colW = 340
  const pw = colW
  const ph = pw * (PIXELS.rows / PIXELS.cols)
  const left = 30
  const right = W - 30 - colW

  text(ctx, `CPU · ${cpu.cores} núcleos grandes`, left, 40, colW, 24, '#93c5fd', 800)
  coreRow(ctx, left, 62, colW, 'cpu', cpu.cores, time, done.cpu < total)
  picture(ctx, left, 112, pw, ph, done.cpu, CYAN)
  text(ctx, `${Math.round((done.cpu / total) * 100)} % del fotograma`, left, 112 + ph + 26, colW, 20, MUTED, 600)

  const gpuName = gpu ? gpu.name.replace(/^(NVIDIA|AMD|Intel) (GeForce |Radeon )?/, '') : 'iGPU'
  text(ctx, `GPU · ${gpu ? 'miles' : 'cientos'} de núcleos (${gpuName})`, right, 40, colW, 24, '#86efac', 800)
  coreRow(ctx, right, 62, colW, 'gpu', 0, time, done.gpu < total)
  picture(ctx, right, 112, pw, ph, done.gpu, '#4ade80')
  text(ctx, done.gpu >= total ? '¡Listo! Toda una fila a la vez' : `${Math.round((done.gpu / total) * 100)} % del fotograma`, right, 112 + ph + 26, colW, 20, done.gpu >= total ? '#4ade80' : MUTED, 700)

  route(ctx, cpu, gpu, time)
}
