import { cpuTopology, type Topology } from '../../catalog/topology.ts'
import type { Cpu } from '../../catalog/types.ts'

/**
 * Esquema del chip que se ve al levantar la tapa de la CPU: sus núcleos con los hilos que llevan
 * y, en la escena del núcleo, el ciclo de instrucción de uno de ellos. Todo sale de la ficha de la CPU.
 */

export const DIAGRAM = { w: 800, h: 960 }
export type DiagramMode = 'chip' | 'nucleo'

const W = DIAGRAM.w
const H = DIAGRAM.h
const FONT = 'Inter Variable, Arial, Helvetica, sans-serif'
const THREAD = ['#38bdf8', '#fbbf24']
const P_COLOR = { fill: '#13304f', stroke: '#60a5fa' }
const E_COLOR = { fill: '#123a2e', stroke: '#4ade80' }
const BOX = { fill: 'rgba(148, 163, 184, 0.08)', stroke: 'rgba(148, 163, 184, 0.45)' }
/** Duración de un tic de reloj en la animación del núcleo (s). */
const TICK = 0.7
const OPS = ['LOAD', 'ADD', 'MUL', 'CMP', 'STORE', 'SUB', 'JMP']
const STAGES: [string, string][] = [
  ['Buscar', 'Fetch'],
  ['Decodificar', 'Decode'],
  ['Ejecutar', 'ALU / FPU'],
  ['Memoria', 'Memory'],
  ['Guardar', 'Write-back'],
]

const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1)
const smooth = (t: number) => t * t * (3 - 2 * t)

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

/** Reparte n baldosas en un rectángulo con el mayor tamaño posible. */
function grid(n: number, w: number, h: number, aspect: number) {
  let best = { cols: 1, rows: n, size: 0 }
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols)
    const size = Math.min(w / cols / aspect, h / rows)
    if (size > best.size) best = { cols, rows, size }
  }
  return { cols: best.cols, rows: best.rows, tw: w / best.cols, th: h / best.rows }
}

const shortName = (cpu: Cpu) => cpu.name.replace(/^(Intel|AMD) /, '')

function background(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#0a1120'
  ctx.fillRect(0, 0, W, H)
  // Retícula tenue del silicio
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)'
  ctx.lineWidth = 1
  for (let x = 0; x < W; x += 20) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, H)
    ctx.stroke()
  }
  for (let y = 0; y < H; y += 20) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
    ctx.stroke()
  }
  ctx.strokeStyle = '#475569'
  ctx.lineWidth = 6
  ctx.strokeRect(3, 3, W - 6, H - 6)
}

/** Un núcleo con sus carriles de hilo; por cada carril pasan instrucciones. */
function core(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, kind: 'P' | 'E', threads: number, seed: number, time: number) {
  const pad = Math.max(3, Math.min(w, h) * 0.06)
  const color = kind === 'P' ? P_COLOR : E_COLOR
  box(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, Math.min(w, h) * 0.12, color.fill, color.stroke, 2.5)
  const ix = x + pad * 2.4
  const iw = w - pad * 4.8
  const labelH = h * 0.34
  if (h > 34) text(ctx, kind, ix, y + pad + labelH * 0.55, iw, Math.min(labelH * 0.8, 30), color.stroke, 800)
  const top = y + pad + (h > 34 ? labelH : pad)
  const bottom = y + h - pad * 2.4
  const laneH = (bottom - top) / threads
  for (let t = 0; t < threads; t++) {
    const ly = top + t * laneH + laneH * 0.15
    const lh = laneH * 0.7
    box(ctx, ix, ly, iw, lh, lh / 2, 'rgba(2, 6, 23, 0.7)')
    // Dos instrucciones por carril, cada núcleo a su ritmo.
    const speed = 0.35 + ((seed * 7 + t * 3) % 5) * 0.06
    for (let k = 0; k < 2; k++) {
      const p = (time * speed + seed * 0.37 + k * 0.5 + t * 0.23) % 1
      const cw = Math.max(iw * 0.2, 6)
      box(ctx, ix + p * (iw - cw), ly + lh * 0.15, cw, lh * 0.7, lh * 0.35, THREAD[t])
    }
  }
}

function cores(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, topo: Topology, time: number, seed0 = 0) {
  const { pCores, eCores, threadsPerP } = topo
  const pWeight = pCores
  const eWeight = eCores * 0.45
  const pH = eCores ? h * Math.max(0.38, pWeight / (pWeight + eWeight)) : h
  const g = grid(pCores, w, pH, 1.25)
  const ox = x + (w - g.tw * g.cols) / 2
  for (let i = 0; i < pCores; i++)
    core(ctx, ox + (i % g.cols) * g.tw, y + Math.floor(i / g.cols) * g.th, g.tw, g.th, 'P', threadsPerP, seed0 + i, time)
  if (!eCores) return
  // Los núcleos E van en grupos de 4 que comparten su L2.
  const clusters = Math.ceil(eCores / 4)
  const eh = h - pH
  const c = grid(clusters, w, eh, 1.3)
  const cx0 = x + (w - c.tw * c.cols) / 2
  for (let k = 0; k < clusters; k++) {
    const cx = cx0 + (k % c.cols) * c.tw
    const cy = y + pH + Math.floor(k / c.cols) * c.th
    const m = 4
    box(ctx, cx + m, cy + m, c.tw - m * 2, c.th - m * 2, 10, 'rgba(74, 222, 128, 0.06)', 'rgba(74, 222, 128, 0.35)', 2)
    const n = Math.min(4, eCores - k * 4)
    const sw = (c.tw - m * 4) / 2
    const sh = (c.th - m * 4) / 2
    for (let i = 0; i < n; i++) core(ctx, cx + m * 2 + (i % 2) * sw, cy + m * 2 + Math.floor(i / 2) * sh, sw, sh, 'E', 1, seed0 + pCores + k * 4 + i, time)
  }
}

function block(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, title: string, sub: string, fill: string, stroke: string, color: string) {
  box(ctx, x, y, w, h, 14, fill, stroke, 3)
  text(ctx, title, x + w / 2, y + h * (sub ? 0.36 : 0.5), w - 24, Math.min(32, h * 0.36), color, 800, 'center')
  if (sub) text(ctx, sub, x + w / 2, y + h * 0.7, w - 24, Math.min(24, h * 0.25), '#94a3b8', 600, 'center')
}

const L3 = { fill: 'rgba(167, 139, 250, 0.16)', stroke: '#a78bfa', text: '#ddd6fe' }
const GPU = { fill: 'rgba(244, 114, 182, 0.14)', stroke: '#f472b6', text: '#fbcfe8' }
const OFF = { fill: 'rgba(100, 116, 139, 0.12)', stroke: '#475569', text: '#64748b' }
const MEM = { fill: 'rgba(52, 211, 153, 0.12)', stroke: '#34d399', text: '#a7f3d0' }

function igpuBlock(ctx: CanvasRenderingContext2D, cpu: Cpu, x: number, y: number, w: number, h: number, title = 'Gráfica integrada') {
  if (cpu.igpu) block(ctx, x, y, w, h, title, cpu.igpu.name, GPU.fill, GPU.stroke, GPU.text)
  else block(ctx, x, y, w, h, title, 'desactivada en este modelo', OFF.fill, OFF.stroke, OFF.text)
}

function legend(ctx: CanvasRenderingContext2D, topo: Topology, intel: boolean) {
  const y = H - 62
  const items: [string, number, string][] = []
  if (topo.eCores) {
    items.push([`Núcleo P = ${topo.threadsPerP} hilo${topo.threadsPerP > 1 ? 's' : ''}`, topo.threadsPerP, P_COLOR.stroke])
    items.push(['Núcleo E = 1 hilo', 1, E_COLOR.stroke])
  } else items.push([topo.threadsPerP > 1 ? `Cada núcleo = 2 hilos (${topo.build === 'chiplets' || !intel ? 'SMT' : 'Hyper-Threading'})` : 'Cada núcleo = 1 hilo', topo.threadsPerP, P_COLOR.stroke])
  const colW = (W - 60) / items.length
  items.forEach(([label, threads, color], i) => {
    const x = 30 + i * colW
    box(ctx, x, y - 34, 58, 68, 10, 'rgba(15, 23, 42, 0.9)', color, 2.5)
    for (let t = 0; t < threads; t++) {
      const lh = 52 / threads
      box(ctx, x + 10, y - 26 + t * lh + lh * 0.2, 38, lh * 0.6, 6, THREAD[t])
    }
    text(ctx, label, x + 72, y, colW - 84, 30, '#e2e8f0', 700)
  })
}

function header(ctx: CanvasRenderingContext2D, title: string, sub: string) {
  text(ctx, title, 30, 52, W - 60, 46, '#f8fafc', 800)
  text(ctx, sub, 30, 108, W - 60, 34, '#7dd3fc', 700)
}

const INSTRUCTION = '#fb923c'

/** Instrucciones que llegan de la RAM: cruzan el controlador de memoria, la L3 y entran en los núcleos. */
function stream(ctx: CanvasRenderingContext2D, points: [number, number][], time: number) {
  const lengths = [0]
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  const total = lengths[lengths.length - 1]
  ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)'
  ctx.lineWidth = 6
  ctx.setLineDash([4, 10])
  ctx.beginPath()
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.stroke()
  ctx.setLineDash([])
  for (let k = 0; k < 4; k++) {
    const d = ((time * 0.45 + k / 4) % 1) * total
    let i = 1
    while (i < lengths.length - 1 && lengths[i] < d) i++
    const f = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1)
    const x = points[i - 1][0] + (points[i][0] - points[i - 1][0]) * f
    const y = points[i - 1][1] + (points[i][1] - points[i - 1][1]) * f
    box(ctx, x - 26, y - 13, 52, 26, 13, INSTRUCTION, '#fff7ed', 2)
  }
}

function drawChip(ctx: CanvasRenderingContext2D, cpu: Cpu, topo: Topology, time: number) {
  header(ctx, shortName(cpu), `${cpu.cores} núcleos · ${cpu.threads} hilos`)
  const x = 30
  const w = W - 60
  const top = 150
  const bottom = H - 120

  if (topo.build === 'chiplets') {
    const ioH = 150
    const gap = 18
    const n = topo.ccds.length
    const ccdH = (bottom - top - ioH - gap * n) / n
    topo.ccds.forEach((ccd, i) => {
      const y = top + i * (ccdH + gap)
      box(ctx, x, y, w, ccdH, 18, BOX.fill, BOX.stroke, 3)
      text(ctx, `Chiplet ${i + 1} · ${ccd.cores} núcleos`, x + 20, y + 30, w * 0.6, 28, '#cbd5e1', 700)
      const l3H = Math.min(64, ccdH * 0.2)
      cores(ctx, x + 12, y + 56, w - 24, ccdH - 56 - l3H - 22, { ...topo, pCores: ccd.cores }, time, i * 8)
      const ly = y + ccdH - l3H - 12
      box(ctx, x + 16, ly, w - 32, l3H, 12, L3.fill, L3.stroke, 2.5)
      text(ctx, `Caché L3 · ${ccd.l3} MB`, x + 36, ly + l3H / 2, w * 0.5, Math.min(28, l3H * 0.5), L3.text, 800)
      if (ccd.vcache) {
        box(ctx, x + w - 250, ly + 8, 222, l3H - 16, 10, '#a78bfa')
        text(ctx, '+ 3D V-Cache', x + w - 139, ly + l3H / 2, 200, Math.min(26, l3H * 0.45), '#1e1b4b', 800, 'center')
      }
    })
    const y = bottom - ioH
    box(ctx, x, y, w, ioH, 18, BOX.fill, BOX.stroke, 3)
    text(ctx, 'Chip de E/S', x + 20, y + 30, w * 0.6, 28, '#cbd5e1', 700)
    const half = (w - 48) / 2
    block(ctx, x + 16, y + 56, half, ioH - 72, 'Memoria y PCIe', 'controladores', MEM.fill, MEM.stroke, MEM.text)
    igpuBlock(ctx, cpu, x + 32 + half, y + 56, half, ioH - 72)
    const memX = x + 16 + half * 0.5
    const ccdH0 = (bottom - top - ioH - gap * n) / n
    const l3Mid = top + ccdH0 - Math.min(64, ccdH0 * 0.2) - 8
    stream(ctx, [[memX, y + 56 + (ioH - 72) / 2], [memX, l3Mid], [x + w * 0.62, l3Mid], [x + w * 0.62, top + 90]], time)
  } else {
    const tiles = topo.build === 'tiles'
    const rowH = 130
    const l3H = 66
    const computeBottom = bottom - rowH - 18
    if (tiles) {
      box(ctx, x, top, w, computeBottom - top, 18, BOX.fill, BOX.stroke, 3)
      text(ctx, 'Loseta de cómputo', x + 20, top + 30, w * 0.7, 28, '#cbd5e1', 700)
    }
    const inset = tiles ? 14 : 0
    const coreTop = top + (tiles ? 56 : 0)
    const l3Y = computeBottom - l3H - inset - 4
    cores(ctx, x + inset, coreTop, w - inset * 2, l3Y - coreTop - 10, topo, time)
    box(ctx, x + inset, l3Y, w - inset * 2, l3H, 12, L3.fill, L3.stroke, 2.5)
    text(ctx, `Caché L3 · ${cpu.l3} MB · compartida`, x + w / 2, l3Y + l3H / 2, w - 60, 30, L3.text, 800, 'center')
    const y = bottom - rowH
    const half = (w - 18) / 2
    igpuBlock(ctx, cpu, x, y, half, rowH, tiles ? 'Loseta gráfica' : 'Gráfica integrada')
    block(ctx, x + half + 18, y, half, rowH, tiles ? 'Loseta SoC' : 'Controlador', 'de memoria (RAM)', MEM.fill, MEM.stroke, MEM.text)
    const memX = x + half + 18 + half * 0.5
    stream(ctx, [[memX, y + rowH / 2], [memX, l3Y + 4], [x + w * 0.3, l3Y + 4], [x + w * 0.3, coreTop + 50]], time)
  }
  legend(ctx, topo, cpu.brand === 'Intel')
}

/** Qué entra en la cadena en cada tic: con 2 hilos, el segundo aprovecha los huecos del primero. */
function slot(k: number, threads: number): { thread: number; op: string } | null {
  const r = ((k % 5) + 5) % 5
  const op = OPS[((k % OPS.length) + OPS.length) % OPS.length]
  if (threads === 1) return r === 4 ? null : { thread: 0, op }
  return { thread: [0, 1, 0, 0, 1][r], op }
}

function capsule(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, item: { thread: number; op: string } | null, alpha = 1) {
  ctx.globalAlpha = alpha
  if (item) {
    box(ctx, x, y, w, h, h / 2, THREAD[item.thread])
    text(ctx, item.op, x + w / 2, y + h / 2, w - 16, h * 0.5, '#0f172a', 800, 'center')
  } else {
    box(ctx, x, y, w, h, h / 2, 'rgba(100, 116, 139, 0.25)', '#64748b', 2)
    text(ctx, 'espera', x + w / 2, y + h / 2, w - 16, h * 0.42, '#94a3b8', 700, 'center')
  }
  ctx.globalAlpha = 1
}

function drawCore(ctx: CanvasRenderingContext2D, cpu: Cpu, topo: Topology, time: number) {
  const threads = topo.threadsPerP
  header(ctx, `Un núcleo${topo.eCores ? ' P' : ''} · ${shortName(cpu)}`, threads > 1 ? '2 hilos comparten la misma cadena' : '1 hilo: la cadena es solo suya')

  const tick = time / TICK
  const n = Math.floor(tick)
  const move = smooth(clamp01((tick - n) / 0.35))

  // Reloj: late al empezar cada tic.
  const pulse = 1 - clamp01((tick - n) / 0.4)
  ctx.beginPath()
  ctx.arc(W - 52, 108, 16 + pulse * 6, 0, Math.PI * 2)
  ctx.fillStyle = `rgba(250, 204, 21, ${0.35 + pulse * 0.65})`
  ctx.fill()
  text(ctx, 'reloj', W - 84, 108, 90, 22, '#fde68a', 700, 'right')

  // Etapas de la cadena (pipeline)
  const sx = 280
  const sw = W - 30 - sx
  const top = 160
  const sh = 106
  const gap = 14
  const stageY = (s: number) => top + s * (sh + gap)
  STAGES.forEach(([name, sub], s) => {
    const y = stageY(s)
    box(ctx, sx, y, sw, sh, 16, BOX.fill, BOX.stroke, 3)
    text(ctx, name, sx + 22, y + sh * 0.38, 230, 32, '#f1f5f9', 800)
    text(ctx, sub, sx + 22, y + sh * 0.72, 230, 22, '#94a3b8', 600)
  })
  const cw = 200
  const ch = 64
  const cx = sx + sw - cw - 18
  for (let s = 0; s < STAGES.length; s++) {
    const k = n - s
    const from = s === 0 ? stageY(0) - (sh + gap) * 0.6 : stageY(s - 1)
    const y = from + (stageY(s) - from) * move + (sh - ch) / 2
    capsule(ctx, cx, y, cw, ch, slot(k, threads), s === 0 ? move : 1)
  }
  // La instrucción que termina se desvanece al salir por abajo.
  capsule(ctx, cx, stageY(4) + (sh - ch) / 2 + (sh + gap) * 0.5 * move, cw, ch, slot(n - 5, threads), 1 - move)

  // Colas de cada hilo: las próximas instrucciones que esperan turno.
  const qw = threads > 1 ? 110 : 200
  for (let t = 0; t < threads; t++) {
    const qx = 30 + t * (qw + 16)
    text(ctx, `Hilo ${t + 1}`, qx + qw / 2, top + 20, qw, 28, THREAD[t], 800, 'center')
    const upcoming: { thread: number; op: string }[] = []
    for (let k = n + 1; upcoming.length < 5 && k < n + 40; k++) {
      const item = slot(k, threads)
      if (item?.thread === t) upcoming.push(item)
    }
    upcoming.forEach((item, i) => capsule(ctx, qx, top + 56 + i * 76, qw, 58, item, 1 - i * 0.14))
  }
  const note =
    threads > 1 ? 'Cuando un hilo espera a la memoria, entra el otro: no quedan huecos.' : 'Si una instrucción espera a la memoria, queda un hueco en la cadena.'
  text(ctx, note, 30, H - 100, W - 60, 26, '#cbd5e1', 600)
  const plural = (v: number) => `${v} hilo${v > 1 ? 's' : ''}`
  const summary = topo.eCores
    ? `Este chip: ${topo.pCores} P × ${plural(threads)} + ${topo.eCores} E × 1 hilo = ${cpu.threads} hilos`
    : `Este chip: ${cpu.cores} núcleos × ${plural(threads)} = ${cpu.threads} hilos`
  text(ctx, summary, 30, H - 50, W - 60, 32, '#7dd3fc', 800)
}

export function drawCpuDiagram(ctx: CanvasRenderingContext2D, mode: DiagramMode, cpu: Cpu, time: number) {
  const topo = cpuTopology(cpu)
  background(ctx)
  if (mode === 'chip') drawChip(ctx, cpu, topo, time)
  else drawCore(ctx, cpu, topo, time)
}
