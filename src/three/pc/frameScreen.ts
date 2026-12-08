import { FRAME_STAGES, stageIndex, stepProgress } from './frameSequence'

/**
 * Lo que enseña el monitor en la escena de la gráfica: el mismo paisaje del juego, construido etapa a etapa
 * al compás de la torre (geometría, vértices, rasterizado, texturas y píxeles) y, al final, terminado.
 */

const W = 1024
const H = 576
const GROUND = 430
const FONT = 'Arial, Helvetica, sans-serif'
const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1)
const smooth = (t: number) => t * t * (3 - 2 * t)

/** Silueta de las montañas, de izquierda a derecha (se cierra por abajo con el suelo). */
const RIDGE: [number, number][] = [
  [0, 380],
  [180, 230],
  [330, 340],
  [520, 190],
  [760, 360],
  [900, 260],
  [W, 330],
]
const SUN = { x: 700, y: 300, r: 70 }

/** Triángulos de la escena: montañas (abanico hasta el suelo), suelo y sol. */
function triangles(): { points: [number, number][]; color: string }[] {
  const list: { points: [number, number][]; color: string }[] = []
  for (let i = 0; i < RIDGE.length - 1; i++) {
    const [x0, y0] = RIDGE[i]
    const [x1, y1] = RIDGE[i + 1]
    list.push({ points: [[x0, y0], [x1, y1], [x0, GROUND]], color: '#4c1d95' })
    list.push({ points: [[x1, y1], [x1, GROUND], [x0, GROUND]], color: '#4c1d95' })
  }
  list.push({ points: [[0, GROUND], [W, GROUND], [0, H]], color: '#14532d' })
  list.push({ points: [[W, GROUND], [W, H], [0, H]], color: '#14532d' })
  for (let k = 0; k < 8; k++) {
    const a0 = (k / 8) * Math.PI * 2
    const a1 = ((k + 1) / 8) * Math.PI * 2
    list.push({
      points: [[SUN.x, SUN.y], [SUN.x + Math.cos(a0) * SUN.r, SUN.y + Math.sin(a0) * SUN.r], [SUN.x + Math.cos(a1) * SUN.r, SUN.y + Math.sin(a1) * SUN.r]],
      color: '#fde68a',
    })
  }
  return list
}
const TRIS = triangles()

/** El fotograma terminado (el mismo paisaje que enseña el juego en otras escenas). */
export function gameFrame(ctx: CanvasRenderingContext2D, reveal = 1) {
  const sky = ctx.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, '#1d4ed8')
  sky.addColorStop(0.55, '#f97316')
  sky.addColorStop(1, '#7c2d12')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(SUN.x, SUN.y, SUN.r * 0.6, SUN.x, SUN.y, SUN.r * 2.4)
  glow.addColorStop(0, 'rgba(254, 240, 138, 0.55)')
  glow.addColorStop(1, 'rgba(254, 240, 138, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#fde68a'
  ctx.beginPath()
  ctx.arc(SUN.x, SUN.y, SUN.r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#4c1d95'
  ctx.beginPath()
  RIDGE.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.lineTo(W, H)
  ctx.lineTo(0, H)
  ctx.fill()
  ctx.fillStyle = '#14532d'
  ctx.fillRect(0, GROUND, W, H - GROUND)
  ctx.strokeStyle = 'rgba(134, 239, 172, 0.35)'
  ctx.lineWidth = 3
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath()
    ctx.moveTo(W / 2 + i * 14, GROUND)
    ctx.lineTo(W / 2 + i * 150, H)
    ctx.stroke()
  }
  if (reveal < 1) {
    const y = H * reveal
    ctx.fillStyle = '#05070a'
    ctx.fillRect(0, y, W, H - y)
    ctx.fillStyle = 'rgba(34, 211, 238, 0.9)'
    ctx.fillRect(0, y - 3, W, 4)
  }
}

/** Colores planos, sin degradados ni detalles: lo que sale del rasterizado antes de las texturas. */
function flatFrame(ctx: CanvasRenderingContext2D, scale = 1) {
  ctx.save()
  ctx.scale(scale, scale)
  ctx.fillStyle = '#ea6a2a'
  ctx.fillRect(0, 0, W, H)
  for (const tri of TRIS) {
    ctx.fillStyle = tri.color
    ctx.beginPath()
    tri.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

/** Malla de alambre: cada triángulo con sus aristas; con `move` los vértices llegan desde su sitio en el modelo. */
function wireframe(ctx: CanvasRenderingContext2D, count: number, move: number, dots: boolean) {
  const place = ([x, y]: [number, number]): [number, number] => {
    if (move >= 1) return [x, y]
    // Antes de colocarlos, los vértices están en el espacio del modelo: más juntos y sin perspectiva.
    const s = smooth(move)
    const mx = W / 2 + (x - W / 2) * 0.45
    const my = H / 2 + (y - H / 2) * 0.45 - 40
    return [mx + (x - mx) * s, my + (y - my) * s]
  }
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)'
  const n = Math.min(TRIS.length, Math.ceil(count))
  for (let i = 0; i < n; i++) {
    const pts = TRIS[i].points.map(place)
    ctx.beginPath()
    pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
    ctx.stroke()
    if (!dots) continue
    ctx.fillStyle = '#facc15'
    for (const [x, y] of pts) {
      ctx.beginPath()
      ctx.arc(x, y, 6, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

let small: HTMLCanvasElement | null = null
/** El paisaje en colores planos a muy poca resolución: cada cuadrado, un píxel. */
function pixelated(ctx: CanvasRenderingContext2D, rows: number) {
  const cols = 32
  const lines = 18
  if (!small) {
    small = document.createElement('canvas')
    small.width = cols
    small.height = lines
    const sctx = small.getContext('2d')
    if (sctx) flatFrame(sctx, cols / W)
  }
  const cell = W / cols
  const shown = Math.min(lines, Math.ceil(rows * lines))
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(small, 0, 0, cols, shown, 0, 0, W, shown * cell)
  ctx.imageSmoothingEnabled = true
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.35)'
  ctx.lineWidth = 1
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath()
    ctx.moveTo(c * cell, 0)
    ctx.lineTo(c * cell, shown * cell)
    ctx.stroke()
  }
  for (let r = 0; r <= shown; r++) {
    ctx.beginPath()
    ctx.moveTo(0, r * cell)
    ctx.lineTo(W, r * cell)
    ctx.stroke()
  }
}

/** Tira de etapas abajo: la que trabaja, encendida. */
function stageStrip(ctx: CanvasRenderingContext2D, current: number) {
  const n = FRAME_STAGES.length
  const w = 176
  const gap = 12
  const x0 = (W - (n * w + (n - 1) * gap)) / 2
  const y = H - 66
  ctx.fillStyle = 'rgba(2, 6, 23, 0.75)'
  ctx.beginPath()
  ctx.roundRect(x0 - 14, y - 12, n * w + (n - 1) * gap + 28, 68, 14)
  ctx.fill()
  FRAME_STAGES.forEach((stage, i) => {
    const x = x0 + i * (w + gap)
    const on = i === current
    const done = i < current
    ctx.fillStyle = on ? '#22d3ee' : done ? 'rgba(34, 211, 238, 0.28)' : 'rgba(148, 163, 184, 0.16)'
    ctx.beginPath()
    ctx.roundRect(x, y, w, 44, 10)
    ctx.fill()
    ctx.fillStyle = on ? '#0f172a' : '#e2e8f0'
    ctx.font = `${on ? 800 : 600} 22px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText(`${i + 1}. ${stage.label}`, x + w / 2, y + 30)
  })
  ctx.textAlign = 'left'
}

function caption(ctx: CanvasRenderingContext2D, value: string) {
  ctx.font = `700 28px ${FONT}`
  const w = ctx.measureText(value).width + 36
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)'
  ctx.beginPath()
  ctx.roundRect(16, 16, w, 50, 10)
  ctx.fill()
  ctx.fillStyle = '#a5f3fc'
  ctx.textAlign = 'left'
  ctx.fillText(value, 34, 50)
}

/** Pantalla de la escena de la gráfica en el instante t del guion. */
export function drawFrameStages(ctx: CanvasRenderingContext2D, t: number) {
  const stage = stageIndex(t)
  ctx.textBaseline = 'alphabetic'
  if (stage < 0) {
    // Llega la escena: la GPU todavía no ha empezado a dibujar.
    ctx.fillStyle = '#05070a'
    ctx.fillRect(0, 0, W, H)
    const p = stepProgress(t, 'datos')
    ctx.fillStyle = '#94a3b8'
    ctx.font = `600 30px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('La CPU envía a la GPU la escena: modelos, texturas y órdenes', W / 2, H / 2 - 30)
    ctx.fillStyle = 'rgba(148, 163, 184, 0.2)'
    ctx.beginPath()
    ctx.roundRect(W / 2 - 220, H / 2, 440, 14, 7)
    ctx.fill()
    ctx.fillStyle = '#22d3ee'
    ctx.beginPath()
    ctx.roundRect(W / 2 - 220, H / 2, 440 * Math.max(p, 0.04), 14, 7)
    ctx.fill()
    ctx.textAlign = 'left'
    stageStrip(ctx, -1)
    return
  }
  if (stage >= FRAME_STAGES.length) {
    gameFrame(ctx)
    caption(ctx, 'Fotograma listo → al monitor · 60 por segundo')
    return
  }
  const step = FRAME_STAGES[stage].step
  const p = stepProgress(t, step)
  ctx.fillStyle = '#05070a'
  ctx.fillRect(0, 0, W, H)
  if (step === 'geometria') {
    wireframe(ctx, p * TRIS.length * 1.2, 0, false)
    caption(ctx, 'Geometría: la escena es una malla de triángulos')
  } else if (step === 'vertices') {
    wireframe(ctx, TRIS.length, p * 1.3, true)
    caption(ctx, 'Vértices: cada esquina se coloca según la cámara')
  } else if (step === 'raster') {
    pixelated(ctx, p * 1.15)
    wireframe(ctx, TRIS.length, 1, false)
    caption(ctx, 'Rasterizado: cada triángulo se convierte en píxeles')
  } else if (step === 'texturas') {
    flatFrame(ctx)
    // Las texturas se pegan de izquierda a derecha.
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, W * clamp01(p * 1.2), H)
    ctx.clip()
    gameFrame(ctx)
    ctx.restore()
    caption(ctx, 'Texturas: cada píxel toma el color de su imagen')
  } else {
    gameFrame(ctx)
    // Luz y sombras: un barrido de brillo sobre el fotograma.
    const x = W * clamp01(p * 1.2)
    const g = ctx.createLinearGradient(x - 160, 0, x + 40, 0)
    g.addColorStop(0, 'rgba(255, 255, 255, 0)')
    g.addColorStop(0.8, 'rgba(255, 255, 255, 0.28)')
    g.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    caption(ctx, 'Píxeles: luz, sombras y efectos, píxel a píxel')
  }
  stageStrip(ctx, stage)
}
