/// <reference lib="dom" />
import type { Cooler, Cpu, Gpu } from '../../catalog/types.ts'
import { AMBIENT, CPU_LIMIT, LOADS, type Load } from './thermal.ts'

/**
 * Lupa de la escena del calor: termómetros de la CPU y la gráfica, la velocidad de los ventiladores
 * y la potencia que acaba convertida en calor, con la carga que se haya elegido.
 */

export const HEAT_LENS = { w: 800, h: 520 }

const W = HEAT_LENS.w
const H = HEAT_LENS.h
const FONT = 'Inter Variable, Arial, Helvetica, sans-serif'
const MUTED = '#94a3b8'

export interface HeatReading {
  load: Load
  cpu: number
  gpu: number
  throttling: boolean
  power: number
  boost: number
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, stroke?: string, width = 3) {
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

/** Color de una temperatura: el mismo degradado que el mapa térmico de la torre. */
export function tempColor(temp: number) {
  const t = Math.min(Math.max((temp - 30) / 65, 0), 1)
  const mix = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k))
  const [r, g, b] = t < 0.5 ? mix([59, 130, 246], [250, 204, 21], t * 2) : mix([250, 204, 21], [239, 68, 68], (t - 0.5) * 2)
  return `rgb(${r}, ${g}, ${b})`
}

/** Termómetro horizontal de 25 a 105 °C, con la marca del límite. */
function thermometer(ctx: CanvasRenderingContext2D, y: number, label: string, temp: number, limit: boolean) {
  const x = 250
  const w = 400
  const span = (v: number) => x + ((v - AMBIENT) / (105 - AMBIENT)) * w
  text(ctx, label, 40, y, 200, 24, '#e2e8f0', 700)
  box(ctx, x, y - 16, w, 32, 16, 'rgba(2, 6, 23, 0.85)')
  const grad = ctx.createLinearGradient(x, 0, x + w, 0)
  grad.addColorStop(0, tempColor(30))
  grad.addColorStop(0.5, tempColor(62))
  grad.addColorStop(1, tempColor(95))
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y - 16, Math.max(32, span(temp) - x), 32, 16)
  ctx.clip()
  ctx.fillStyle = grad
  ctx.fillRect(x, y - 16, w, 32)
  ctx.restore()
  if (limit) {
    const lx = span(CPU_LIMIT)
    ctx.strokeStyle = '#fca5a5'
    ctx.lineWidth = 3
    ctx.setLineDash([6, 5])
    ctx.beginPath()
    ctx.moveTo(lx, y - 26)
    ctx.lineTo(lx, y + 26)
    ctx.stroke()
    ctx.setLineDash([])
  }
  text(ctx, `${Math.round(temp)} °C`, W - 40, y, 110, 28, tempColor(temp), 800, 'right')
}

/** Ventilador dibujado que gira a la velocidad que lleve. */
function fanIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = '#64748b'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.rotate(angle)
  ctx.fillStyle = '#93c5fd'
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5)
    ctx.beginPath()
    ctx.ellipse(r * 0.48, 0, r * 0.42, r * 0.16, 0.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function drawHeatLens(ctx: CanvasRenderingContext2D, parts: { cpu: Cpu; gpu: Gpu | null; cooler: Cooler }, reading: HeatReading, fanAngle: number) {
  ctx.clearRect(0, 0, W, H)
  box(ctx, 4, 4, W - 8, H - 8, 26, 'rgba(10, 17, 32, 0.94)', 'rgba(71, 85, 105, 0.9)', 5)
  text(ctx, `Temperaturas · ${LOADS[reading.load].label}`, 40, 48, W - 80, 32, '#f1f5f9', 800)
  text(ctx, `Disipador: ${parts.cooler.name} (saca unos ${parts.cooler.capacity} W)`, 40, 88, W - 80, 20, MUTED, 600)

  thermometer(ctx, 150, 'CPU', reading.cpu, true)
  if (parts.gpu) thermometer(ctx, 215, 'Gráfica', reading.gpu, false)
  else text(ctx, 'La gráfica integrada calienta dentro de la propia CPU.', 40, 215, W - 80, 20, MUTED, 600)
  if (reading.throttling) {
    box(ctx, 40, 252, W - 80, 40, 10, 'rgba(127, 29, 29, 0.6)', '#ef4444', 2)
    text(ctx, 'Al límite: la CPU baja su velocidad para no pasar de 100 °C', W / 2, 272, W - 110, 20, '#fecaca', 800, 'center')
  } else {
    text(ctx, 'La línea discontinua marca el límite: 100 °C', 250, 272, 420, 18, '#fca5a5', 600)
  }

  // Ventiladores y potencia
  fanIcon(ctx, 85, 365, 42, fanAngle)
  text(ctx, 'Ventiladores', 145, 345, 240, 22, '#e2e8f0', 700)
  text(ctx, `${Math.round(reading.boost * 1000)} rpm aprox.`, 145, 380, 240, 24, '#93c5fd', 800)
  text(ctx, 'Calor que hay que sacar', 430, 345, 330, 22, '#e2e8f0', 700)
  text(ctx, `≈ ${Math.round(reading.power)} W`, 430, 380, 330, 30, tempColor(40 + reading.power / 6), 800)

  // Leyenda del mapa térmico
  const ly = H - 50
  const lx = 40
  const lw = W - 80
  const grad = ctx.createLinearGradient(lx, 0, lx + lw, 0)
  grad.addColorStop(0, tempColor(30))
  grad.addColorStop(0.5, tempColor(62))
  grad.addColorStop(1, tempColor(95))
  box(ctx, lx, ly - 8, lw, 16, 8, grad)
  text(ctx, 'Frío', lx, ly - 26, 120, 18, MUTED, 600)
  text(ctx, 'Mapa térmico de la torre', W / 2, ly - 26, 300, 18, MUTED, 600, 'center')
  text(ctx, 'Caliente', lx + lw, ly - 26, 120, 18, MUTED, 600, 'right')
}
