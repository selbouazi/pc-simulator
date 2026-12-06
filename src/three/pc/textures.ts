import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import { BIOS_CHIP, BOARD, CHIPSET, CPU, M2, PCIE, RAM } from './dims'

/** Generador pseudoaleatorio con semilla: las texturas salen siempre iguales. */
export function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function canvas2d(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D no disponible')
  return { canvas, ctx }
}

function toTexture(canvas: HTMLCanvasElement, color = true) {
  const texture = new CanvasTexture(canvas)
  if (color) texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

type Rect = [number, number, number, number]

/** Zonas de la placa ocupadas por componentes grandes: (u0, v0, u1, v1). */
export const boardKeepOut: Rect[] = [
  [CPU.u - 3.4, CPU.v - 3.4, CPU.u + 3.4, CPU.v + 3.4],
  [RAM.slots[0] - 0.6, RAM.v - 7.4, RAM.slots[3] + 0.6, RAM.v + 7.4],
  [M2.u0 - 0.4, M2.v - 1.4, M2.u1 + 1, M2.v + 1.4],
  [PCIE.u0 - 0.3, PCIE.v - 0.7, PCIE.u1 + 0.3, PCIE.v + 0.7],
  [PCIE.u0 - 0.3, PCIE.second - 0.7, PCIE.u1 + 0.3, PCIE.second + 0.7],
  [PCIE.u0 - 0.3, PCIE.x1 - 0.6, PCIE.u0 + 2.8, PCIE.x1 + 0.6],
  [CHIPSET.u - 2.6, CHIPSET.v - 2.6, CHIPSET.u + 2.6, CHIPSET.v + 2.6],
  [-21, 29.5, -17.2, 44],
  [-18, 40.4, -7, 44],
  [1.4, 29, 3.4, 37.5],
]

export const inKeepOut = (u: number, v: number, margin = 0) =>
  boardKeepOut.some(([u0, v0, u1, v1]) => u > u0 - margin && u < u1 + margin && v > v0 - margin && v < v1 + margin)

/**
 * Textura de la placa base: máscara de soldadura negra, haces de pistas, vías,
 * serigrafía y agujeros de anclaje. Se pinta mirando la placa de frente
 * (izquierda del canvas = frontal de la caja).
 */
export function createBoardTexture() {
  const W = 2048
  const widthCm = BOARD.u1 - BOARD.u0
  const heightCm = BOARD.v1 - BOARD.v0
  const H = Math.round((W * heightCm) / widthCm)
  const k = W / widthCm
  const px = (u: number) => (BOARD.u1 - u) * k
  const py = (v: number) => (BOARD.v1 - v) * k
  const { canvas, ctx } = canvas2d(W, H)
  const rand = seeded(11)

  const base = ctx.createLinearGradient(0, 0, W, H)
  base.addColorStop(0, '#191d21')
  base.addColorStop(1, '#14171a')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)

  // Haces de pistas con giros a 45°, como en una placa real.
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (let bundle = 0; bundle < 180; bundle++) {
    let u = BOARD.u0 + rand() * widthCm
    let v = BOARD.v0 + rand() * heightCm
    if (inKeepOut(u, v)) continue
    const lines = 2 + Math.floor(rand() * 8)
    const gap = 0.08 + rand() * 0.05
    const horizontal = rand() > 0.5
    const path: [number, number][] = [[u, v]]
    const segs = 2 + Math.floor(rand() * 3)
    for (let s = 0; s < segs; s++) {
      const len = 0.8 + rand() * 5
      const sign = rand() > 0.5 ? 1 : -1
      if ((s % 2 === 0) === horizontal) u += len * sign
      else v += len * sign
      if (rand() > 0.55) {
        u += 0.5 * sign
        v += 0.5 * sign
      }
      path.push([u, v])
    }
    ctx.strokeStyle = `rgba(70, 86, 92, ${0.45 + rand() * 0.3})`
    ctx.lineWidth = 0.04 * k
    for (let l = 0; l < lines; l++) {
      const off = l * gap
      ctx.beginPath()
      path.forEach(([pu, pv], i) => {
        const X = px(pu + (horizontal ? 0 : off))
        const Y = py(pv + (horizontal ? off : 0))
        if (i === 0) ctx.moveTo(X, Y)
        else ctx.lineTo(X, Y)
      })
      ctx.stroke()
    }
  }

  // Vías.
  for (let i = 0; i < 1100; i++) {
    const u = BOARD.u0 + rand() * widthCm
    const v = BOARD.v0 + rand() * heightCm
    if (inKeepOut(u, v)) continue
    ctx.fillStyle = '#6b777b'
    ctx.beginPath()
    ctx.arc(px(u), py(v), 0.045 * k, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1a1f22'
    ctx.beginPath()
    ctx.arc(px(u), py(v), 0.02 * k, 0, Math.PI * 2)
    ctx.fill()
  }

  // Serigrafía.
  ctx.strokeStyle = 'rgba(210, 215, 220, 0.7)'
  ctx.lineWidth = 0.03 * k
  const outline = (u0: number, v0: number, u1: number, v1: number) =>
    ctx.strokeRect(Math.min(px(u0), px(u1)), Math.min(py(v0), py(v1)), Math.abs(px(u1) - px(u0)), Math.abs(py(v1) - py(v0)))
  outline(CPU.u - 3.1, CPU.v - 3.1, CPU.u + 3.1, CPU.v + 3.1)
  outline(M2.u0 - 0.2, M2.v - 1.3, M2.u1 + 0.9, M2.v + 1.3)
  outline(CHIPSET.u - 2.4, CHIPSET.v - 2.4, CHIPSET.u + 2.4, CHIPSET.v + 2.4)
  outline(BIOS_CHIP.u - 0.5, BIOS_CHIP.v - 0.4, BIOS_CHIP.u + 0.5, BIOS_CHIP.v + 0.4)

  ctx.fillStyle = 'rgba(215, 220, 224, 0.82)'
  ctx.textAlign = 'left'
  const label = (text: string, u: number, v: number, size = 0.3) => {
    ctx.font = `600 ${size * k}px "Segoe UI", Arial, sans-serif`
    ctx.fillText(text, px(u), py(v))
  }
  label('CPU1', CPU.u + 3, CPU.v - 3.6)
  label('DIMM_A1  DIMM_A2  DIMM_B1  DIMM_B2', RAM.slots[3] + 0.4, RAM.v - 7.6, 0.24)
  label('M.2_1  PCIe 4.0 x4', M2.u1 + 0.6, M2.v - 1.75, 0.26)
  label('PCIEX16_1', PCIE.u1 + 0.2, PCIE.v - 0.95)
  label('PCIEX1_1', PCIE.u0 + 2.6, PCIE.x1 - 0.85)
  label('PCIEX16_2', PCIE.u1 + 0.2, PCIE.second - 0.95)
  label('ATX_24P', 2.7, 28.3, 0.26)
  label('CPU_8P', -17.6, 43.4, 0.26)
  label('BIOS', BIOS_CHIP.u + 0.6, BIOS_CHIP.v - 0.75, 0.24)
  label('CHA_FAN1', -0.4, 43.4, 0.22)
  label('F_PANEL', 0, 14.2, 0.22)
  for (let i = 0; i < 80; i++) {
    const u = BOARD.u0 + 0.5 + rand() * (widthCm - 1)
    const v = BOARD.v0 + 0.5 + rand() * (heightCm - 1)
    if (inKeepOut(u, v, 0.4)) continue
    label(`${['R', 'C', 'L', 'Q', 'U'][Math.floor(rand() * 5)]}${100 + Math.floor(rand() * 900)}`, u, v, 0.2)
  }

  // Agujeros de anclaje con anillo de cobre.
  const holes: [number, number][] = [
    [2.4, 43.1],
    [-20.1, 43.1],
    [2.4, 14.4],
    [-20.1, 14.4],
    [-6.5, 43.1],
    [-6.5, 14.4],
    [2.4, 28.5],
    [-20.1, 28.5],
  ]
  holes.forEach(([u, v]) => {
    ctx.fillStyle = '#b28d4e'
    ctx.beginPath()
    ctx.arc(px(u), py(v), 0.4 * k, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0a0c0e'
    ctx.beginPath()
    ctx.arc(px(u), py(v), 0.19 * k, 0, Math.PI * 2)
    ctx.fill()
  })

  return toTexture(canvas)
}

/** Rejilla perforada (frontal y techo): blanco = metal, negro = agujero. Se usa como alphaMap. */
export function createMeshAlpha(cells = 48) {
  const size = 512
  const { canvas, ctx } = canvas2d(size, size)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = '#000'
  const step = size / cells
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const ox = y % 2 === 0 ? 0 : step / 2
      ctx.beginPath()
      ctx.arc(x * step + ox + step / 2, y * step + step / 2, step * 0.36, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const texture = toTexture(canvas, false)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  return texture
}

/** Pegatina impresa (SSD, RAM, fuente…). */
export function createLabel(lines: string[], options: { bg?: string; fg?: string; accent?: string; width?: number; height?: number } = {}) {
  const { bg = '#141619', fg = '#e8ebee', accent = '#22d3ee', width = 512, height = 160 } = options
  const { canvas, ctx } = canvas2d(width, height)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, 10, height)
  ctx.fillStyle = fg
  ctx.font = `700 ${Math.round(height * 0.3)}px "Segoe UI", Arial, sans-serif`
  ctx.fillText(lines[0] ?? '', 30, height * 0.44)
  ctx.globalAlpha = 0.75
  ctx.font = `500 ${Math.round(height * 0.17)}px "Segoe UI", Arial, sans-serif`
  ctx.fillText(lines[1] ?? '', 30, height * 0.74)
  if (lines[2]) {
    ctx.font = `500 ${Math.round(height * 0.13)}px "Segoe UI", Arial, sans-serif`
    ctx.fillText(lines[2], 30, height * 0.92)
  }
  return toTexture(canvas)
}

/** Textura de aluminio cepillado (rayado fino en una dirección). */
export function createBrushed() {
  const { canvas, ctx } = canvas2d(256, 256)
  const rand = seeded(5)
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 1400; i++) {
    const y = rand() * 256
    const shade = 110 + Math.floor(rand() * 40)
    ctx.strokeStyle = `rgba(${shade},${shade},${shade},0.35)`
    ctx.lineWidth = rand() * 1.2
    ctx.beginPath()
    ctx.moveTo(rand() * 256, y)
    ctx.lineTo(rand() * 256 + 120, y)
    ctx.stroke()
  }
  const texture = toTexture(canvas, false)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  return texture
}

/** Textura radial para partículas de polvo y destellos. */
export function createSoftDot() {
  const { canvas, ctx } = canvas2d(64, 64)
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.35)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return toTexture(canvas)
}
