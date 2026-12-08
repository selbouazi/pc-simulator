/// <reference lib="dom" />

/**
 * Lupa de la escena del transistor: un MOSFET en corte (fuente, puerta y drenador) que conduce cuando
 * llega tensión a la puerta, las puertas lógicas que se hacen con transistores y un sumador de 1 bit.
 */

export const TRANSISTOR_LENS = { w: 800, h: 900 }

const W = TRANSISTOR_LENS.w
const H = TRANSISTOR_LENS.h
const FONT = 'Inter Variable, Arial, Helvetica, sans-serif'
const CYAN = '#38bdf8'
const AMBER = '#fbbf24'
const GREEN = '#4ade80'
const MUTED = '#94a3b8'
const OFF = '#334155'

// ------------------------------------------------------------------ lógica (con pruebas)

/** Tensión en la puerta: el botón la pone o la quita; hasta que alguien lo pulse, se enciende y se apaga sola. */
export const gate = { on: false, at: -1 }
/** Ciclo de la demostración automática (s): la mitad sin tensión y la otra mitad con ella. */
export const GATE_DEMO = 4

export function gateOn(time: number) {
  if (gate.at >= 0) return gate.on
  return time % GATE_DEMO >= GATE_DEMO / 2
}

/** Cuánto tiempo pasa con cada pareja de entradas (s). */
export const INPUT_STEP = 1.6

/** Entradas A y B de las puertas y del sumador: recorren 00, 01, 10 y 11. */
export function logicInputs(time: number) {
  const i = Math.floor(time / INPUT_STEP) % 4
  return { a: (i >> 1) as 0 | 1, b: (i & 1) as 0 | 1, row: i }
}

export const NOT = (a: number) => (a ? 0 : 1)
export const AND = (a: number, b: number) => (a && b ? 1 : 0)
export const OR = (a: number, b: number) => (a || b ? 1 : 0)
export const XOR = (a: number, b: number) => (a !== b ? 1 : 0)

/** Sumador de 1 bit: la suma sale de una XOR y el acarreo de una AND. */
export function halfAdder(a: number, b: number) {
  return { sum: XOR(a, b), carry: AND(a, b) }
}

// ------------------------------------------------------------------ dibujo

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

function wire(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, width = 4) {
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

/** Un bit: círculo encendido (1) o apagado (0) con su cifra. */
function bit(ctx: CanvasRenderingContext2D, x: number, y: number, value: number, r = 17) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = value ? GREEN : '#0f172a'
  ctx.fill()
  ctx.strokeStyle = value ? GREEN : '#64748b'
  ctx.lineWidth = 2.5
  ctx.stroke()
  text(ctx, String(value), x, y + 1, r * 2, r * 1.2, value ? '#052e16' : '#cbd5e1', 800, 'center')
}

/** El transistor en corte: sustrato, fuente y drenador, óxido y puerta; con tensión, el canal y los electrones. */
function mosfet(ctx: CanvasRenderingContext2D, time: number, level: number) {
  const x0 = 60
  const x1 = W - 60
  const top = 280
  const bottom = 460
  // Sustrato de silicio (tipo p)
  box(ctx, x0, top, x1 - x0, bottom - top, 10, '#3b2a4f', '#6b5b8a', 2)
  text(ctx, 'Silicio (sustrato p)', W / 2, bottom - 26, 300, 20, '#c4b5fd', 600, 'center')
  // Fuente y drenador (tipo n)
  const well = { w: 170, h: 90 }
  box(ctx, x0 + 20, top, well.w, well.h, 12, '#1e3a5f', '#60a5fa', 2)
  box(ctx, x1 - 20 - well.w, top, well.w, well.h, 12, '#1e3a5f', '#60a5fa', 2)
  text(ctx, 'n', x0 + 20 + well.w / 2, top + well.h / 2 + 4, 60, 26, '#93c5fd', 800, 'center')
  text(ctx, 'n', x1 - 20 - well.w / 2, top + well.h / 2 + 4, 60, 26, '#93c5fd', 800, 'center')
  // Óxido y puerta
  const gx0 = x0 + 20 + well.w - 14
  const gx1 = x1 - 20 - well.w + 14
  box(ctx, gx0, top - 14, gx1 - gx0, 14, 2, '#e2e8f0')
  box(ctx, gx0 + 6, top - 64, gx1 - gx0 - 12, 50, 6, level > 0.5 ? '#854d0e' : '#475569', level > 0.5 ? AMBER : '#94a3b8', 3)
  // Canal: aparece bajo el óxido cuando hay tensión en la puerta.
  if (level > 0.01) {
    ctx.globalAlpha = level
    box(ctx, gx0 - 10, top + 2, gx1 - gx0 + 20, 26, 8, 'rgba(56, 189, 248, 0.45)', CYAN, 2)
    ctx.globalAlpha = 1
    text(ctx, 'canal', W / 2, top + 46, 120, 18, CYAN, 700, 'center')
  }
  // Terminales
  const sx = x0 + 20 + well.w / 2
  const dx = x1 - 20 - well.w / 2
  wire(ctx, sx, top, sx, 180, '#cbd5e1')
  wire(ctx, dx, top, dx, 180, '#cbd5e1')
  wire(ctx, W / 2, top - 64, W / 2, 180, level > 0.5 ? AMBER : '#cbd5e1')
  text(ctx, 'Fuente', sx, 160, 160, 22, '#e2e8f0', 700, 'center')
  text(ctx, 'Puerta', W / 2, 160, 160, 22, level > 0.5 ? AMBER : '#e2e8f0', 800, 'center')
  text(ctx, 'Drenador', dx, 160, 160, 22, '#e2e8f0', 700, 'center')
  text(ctx, level > 0.5 ? '1 V' : '0 V', W / 2 + 26, 205, 80, 20, level > 0.5 ? AMBER : MUTED, 800)
  // Electrones: sin canal se quedan en la fuente; con canal la cruzan hasta el drenador.
  for (let i = 0; i < 14; i++) {
    let x: number
    let y: number
    if (level > 0.5) {
      const p = (time * 0.45 + i / 14) % 1
      x = sx + (dx - sx) * p
      y = top + (p < 0.15 || p > 0.85 ? 40 : 15) + Math.sin(time * 5 + i) * 3
    } else {
      x = sx - 50 + ((i * 37) % 100)
      y = top + 22 + ((i * 23) % 50) + Math.sin(time * 2 + i) * 3
    }
    ctx.beginPath()
    ctx.arc(x, y, 5, 0, Math.PI * 2)
    ctx.fillStyle = '#7dd3fc'
    ctx.fill()
  }
  // Resultado
  const on = level > 0.5
  box(ctx, W / 2 - 230, 485, 460, 46, 12, on ? 'rgba(74, 222, 128, 0.15)' : 'rgba(148, 163, 184, 0.1)', on ? GREEN : '#64748b', 2)
  text(ctx, on ? 'Pasa corriente de fuente a drenador: 1' : 'No pasa corriente: 0', W / 2, 508, 440, 22, on ? GREEN : '#cbd5e1', 800, 'center')
}

/** Una puerta lógica con sus entradas y su salida. */
function logicGate(ctx: CanvasRenderingContext2D, x: number, y: number, name: string, inputs: number[], out: number) {
  const w = 220
  box(ctx, x, y, w, 104, 14, 'rgba(148, 163, 184, 0.08)', 'rgba(148, 163, 184, 0.45)', 2)
  text(ctx, name, x + w / 2, y + 24, w - 20, 24, '#e2e8f0', 800, 'center')
  inputs.forEach((value, i) => {
    const iy = y + (inputs.length === 1 ? 70 : 58 + i * 30)
    bit(ctx, x + 30, iy, value, 13)
  })
  wire(ctx, x + 50, y + 70, x + w - 52, y + 70, out ? GREEN : OFF, 3)
  bit(ctx, x + w - 32, y + 70, out, 17)
}

function adder(ctx: CanvasRenderingContext2D, a: number, b: number, row: number) {
  const y0 = 712
  text(ctx, 'Sumador de 1 bit (XOR da la suma, AND el acarreo)', W / 2, y0, W - 80, 22, '#f1f5f9', 800, 'center')
  const { sum, carry } = halfAdder(a, b)
  const cx = 60
  const cy = y0 + 50
  bit(ctx, cx + 20, cy + 20, a)
  text(ctx, '+', cx + 60, cy + 20, 30, 30, MUTED, 800, 'center')
  bit(ctx, cx + 100, cy + 20, b)
  text(ctx, '=', cx + 142, cy + 20, 30, 30, MUTED, 800, 'center')
  bit(ctx, cx + 190, cy + 20, carry)
  bit(ctx, cx + 262, cy + 20, sum)
  text(ctx, 'acarreo', cx + 190, cy + 60, 72, 16, MUTED, 600, 'center')
  text(ctx, 'suma', cx + 262, cy + 60, 72, 16, MUTED, 600, 'center')
  text(ctx, `${a} + ${b} = ${a + b} (en binario, ${carry}${sum})`, cx, cy + 100, 330, 20, '#e2e8f0', 600)
  // Tabla de verdad con la fila actual encendida.
  const tx = 430
  const ty = y0 + 30
  const cols = ['A', 'B', 'Acarreo', 'Suma']
  const cw = [50, 50, 100, 80]
  let x = tx
  cols.forEach((label, i) => {
    text(ctx, label, x + cw[i] / 2, ty, cw[i], 18, MUTED, 700, 'center')
    x += cw[i]
  })
  for (let r = 0; r < 4; r++) {
    const ra = r >> 1
    const rb = r & 1
    const res = halfAdder(ra, rb)
    const y = ty + 30 + r * 30
    if (r === row) box(ctx, tx - 6, y - 14, cw.reduce((s, v) => s + v, 0) + 12, 28, 8, 'rgba(74, 222, 128, 0.18)', GREEN, 1.5)
    x = tx
    ;[ra, rb, res.carry, res.sum].forEach((value, i) => {
      text(ctx, String(value), x + cw[i] / 2, y, cw[i], 20, r === row ? '#f1f5f9' : '#cbd5e1', r === row ? 800 : 600, 'center')
      x += cw[i]
    })
  }
}

/** Dibuja la lupa del transistor. `level` es la tensión de la puerta, ya suavizada (0–1). */
export function drawTransistorLens(ctx: CanvasRenderingContext2D, time: number, level: number) {
  ctx.clearRect(0, 0, W, H)
  box(ctx, 4, 4, W - 8, H - 8, 28, 'rgba(10, 17, 32, 0.94)', 'rgba(71, 85, 105, 0.9)', 5)
  text(ctx, 'Un transistor por dentro', 44, 58, W - 88, 38, '#f1f5f9', 800)
  text(ctx, 'MOSFET simplificado: un interruptor que se abre con tensión', 44, 100, W - 88, 22, MUTED, 600)
  mosfet(ctx, time, clamp01(level))

  const { a, b, row } = logicInputs(time)
  text(ctx, 'Con transistores se hacen puertas lógicas', W / 2, 568, W - 80, 22, '#f1f5f9', 800, 'center')
  logicGate(ctx, 30, 590, 'NOT', [a], NOT(a))
  logicGate(ctx, 290, 590, 'AND', [a, b], AND(a, b))
  logicGate(ctx, 550, 590, 'OR', [a, b], OR(a, b))
  adder(ctx, a, b, row)
}
