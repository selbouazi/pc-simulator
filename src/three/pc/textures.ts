import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import type { BoardLayout } from './boardLayout'
import { CPU_SPOT } from './rig'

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
export function boardKeepOut(b: BoardLayout): Rect[] {
  const c = CPU_SPOT
  const ramU0 = Math.min(...b.ramSlots)
  const ramU1 = Math.max(...b.ramSlots)
  return [
    [c.u - 3.4, c.v - 3.4, c.u + 3.4, c.v + 3.4],
    [ramU0 - 0.6, b.ramV - 7.4, ramU1 + 0.6, b.ramV + 7.4],
    ...b.m2.map((m): Rect => [m.u0 - 0.4, m.v - 1.4, m.u1 + 1, m.v + 1.4]),
    ...b.pcie.map((p): Rect => [p.u0 - 0.3, p.v - 0.7, p.u1 + 0.3, p.v + 0.7]),
    [b.chipset.u - b.chipset.size / 2 - 0.6, b.chipset.v - b.chipset.size / 2 - 0.6, b.chipset.u + b.chipset.size / 2 + 0.6, b.chipset.v + b.chipset.size / 2 + 0.6],
    [-21, 29.5, -17.2, 44],
    [-18, 40.4, -7, 44],
    [b.atx24.u0 - 0.2, b.atx24.v0 - 1, b.atx24.u1 + 0.4, b.atx24.v1 + 1.9],
  ]
}

export const inKeepOut = (rects: Rect[], u: number, v: number, margin = 0) =>
  rects.some(([u0, v0, u1, v1]) => u > u0 - margin && u < u1 + margin && v > v0 - margin && v < v1 + margin)

/**
 * Textura de la placa base: máscara de soldadura negra, haces de pistas, vías,
 * serigrafía y agujeros de anclaje. Se pinta mirando la placa de frente
 * (izquierda del canvas = frontal de la caja).
 */
export function createBoardTexture(b: BoardLayout) {
  const widthCm = b.u1 - b.u0
  const heightCm = b.v1 - b.v0
  const W = Math.round(2048 * Math.min(1, widthCm / 24.4))
  const H = Math.round((W * heightCm) / widthCm)
  const k = W / widthCm
  const px = (u: number) => (b.u1 - u) * k
  const py = (v: number) => (b.v1 - v) * k
  const { canvas, ctx } = canvas2d(W, H)
  const rand = seeded(11)
  const keepOut = boardKeepOut(b)

  const base = ctx.createLinearGradient(0, 0, W, H)
  base.addColorStop(0, '#191d21')
  base.addColorStop(1, '#14171a')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)

  // Haces de pistas con giros a 45°, como en una placa real.
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const bundles = Math.round((180 * widthCm * heightCm) / (24.4 * 30.5))
  for (let bundle = 0; bundle < bundles; bundle++) {
    let u = b.u0 + rand() * widthCm
    let v = b.v0 + rand() * heightCm
    if (inKeepOut(keepOut, u, v)) continue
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
  for (let i = 0; i < bundles * 6; i++) {
    const u = b.u0 + rand() * widthCm
    const v = b.v0 + rand() * heightCm
    if (inKeepOut(keepOut, u, v)) continue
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
  const c = CPU_SPOT
  const cs = b.chipset.size / 2 + 0.4
  outline(c.u - 3.1, c.v - 3.1, c.u + 3.1, c.v + 3.1)
  for (const m of b.m2) outline(m.u0 - 0.2, m.v - 1.3, m.u1 + 0.9, m.v + 1.3)
  outline(b.chipset.u - cs, b.chipset.v - cs, b.chipset.u + cs, b.chipset.v + cs)
  outline(b.bios.u - 0.5, b.bios.v - 0.4, b.bios.u + 0.5, b.bios.v + 0.4)

  ctx.fillStyle = 'rgba(215, 220, 224, 0.82)'
  ctx.textAlign = 'left'
  const label = (text: string, u: number, v: number, size = 0.3) => {
    ctx.font = `600 ${size * k}px "Segoe UI", Arial, sans-serif`
    ctx.fillText(text, px(u), py(v))
  }
  const dimmNames = b.ramSlots.length >= 4 ? 'DIMM_A1  DIMM_A2  DIMM_B1  DIMM_B2' : 'DIMM_A  DIMM_B'
  label('CPU1', c.u + 3, c.v - 3.6)
  label(dimmNames, Math.max(...b.ramSlots) + 0.4, b.ramV - 7.6, 0.24)
  b.m2.forEach((m, i) => label(`M.2_${i + 1}`, m.u1 + 0.6, m.v - 1.75, 0.26))
  b.pcie.forEach((p, i) => label(p.reinforced ? 'PCIEX16_1' : p.u1 - p.u0 < 4 ? `PCIEX1_${i}` : `PCIEX16_${i + 1}`, p.u1 + 0.2, p.v - 0.95))
  label('ATX_24P', b.atx24.u1 - 0.3, b.atx24.v0 - 1.7, 0.26)
  label('CPU_8P', -17.6, 43.4, 0.26)
  label('BIOS', b.bios.u + 0.6, b.bios.v - 0.75, 0.24)
  for (let i = 0; i < Math.round(bundles / 2.2); i++) {
    const u = b.u0 + 0.5 + rand() * (widthCm - 1)
    const v = b.v0 + 0.5 + rand() * (heightCm - 1)
    if (inKeepOut(keepOut, u, v, 0.4)) continue
    label(`${['R', 'C', 'L', 'Q', 'U'][Math.floor(rand() * 5)]}${100 + Math.floor(rand() * 900)}`, u, v, 0.2)
  }

  // Agujeros de anclaje con anillo de cobre.
  b.screws.forEach(([u, v]) => {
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

function repeating(canvas: HTMLCanvasElement, color = false) {
  const texture = toTexture(canvas, color)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  return texture
}

/** Malla de triángulos alternos (frontal de la 4000D o la 7000D). Se usa como alphaMap. */
export function createTriangleAlpha(cells = 18) {
  const size = 512
  const { canvas, ctx } = canvas2d(size, size)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = '#000'
  const step = size / cells
  const gap = step * 0.16
  for (let row = 0; row < cells; row++) {
    for (let col = -1; col <= cells; col++) {
      const x = col * step + (row % 2 ? step / 2 : 0)
      const y = row * step
      const up = (col + row) % 2 === 0
      ctx.beginPath()
      if (up) {
        ctx.moveTo(x + gap, y + step - gap / 2)
        ctx.lineTo(x + step / 2, y + gap)
        ctx.lineTo(x + step - gap, y + step - gap / 2)
      } else {
        ctx.moveTo(x + gap, y + gap / 2)
        ctx.lineTo(x + step / 2, y + step - gap)
        ctx.lineTo(x + step - gap, y + gap / 2)
      }
      ctx.closePath()
      ctx.fill()
    }
  }
  return repeating(canvas)
}

/** Ranuras alargadas (laterales de chapa ventilada). Se usa como alphaMap. */
export function createSlotAlpha(rows = 40) {
  const size = 512
  const { canvas, ctx } = canvas2d(size, size)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = '#000'
  const step = size / rows
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 ? 40 : 0
    for (let x = -40 + offset; x < size; x += 80) {
      ctx.beginPath()
      ctx.roundRect(x + 6, row * step + step * 0.25, 68, step * 0.5, step * 0.25)
      ctx.fill()
    }
  }
  return repeating(canvas)
}

/** Veta de madera para los listones del frontal (nogal o roble). */
export function createWoodTexture(base: string) {
  const { canvas, ctx } = canvas2d(128, 1024)
  const rand = seeded(17)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 128, 1024)
  for (let i = 0; i < 70; i++) {
    const x = rand() * 128
    ctx.strokeStyle = `rgba(${rand() > 0.5 ? '30,16,8' : '255,220,170'}, ${0.08 + rand() * 0.14})`
    ctx.lineWidth = 0.6 + rand() * 2.4
    ctx.beginPath()
    ctx.moveTo(x, 0)
    for (let y = 0; y <= 1024; y += 64) ctx.lineTo(x + Math.sin(y * 0.01 + i) * (2 + rand() * 4), y)
    ctx.stroke()
  }
  return toTexture(canvas)
}

/** Panal de agujeros hexagonales (techo y filtros). Se usa como alphaMap. */
export function createHexAlpha(cells = 22) {
  const size = 512
  const { canvas, ctx } = canvas2d(size, size)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = '#000'
  const step = size / cells
  const r = step * 0.48
  for (let row = -1; row <= cells + 1; row++) {
    for (let col = -1; col <= cells + 1; col++) {
      const cx = col * step + (row % 2 ? step / 2 : 0)
      const cy = row * step * 0.866
      ctx.beginPath()
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * Math.PI) / 3
        const x = cx + Math.cos(a) * r * 0.86
        const y = cy + Math.sin(a) * r * 0.86
        if (k === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
      ctx.fill()
    }
  }
  return repeating(canvas)
}

/**
 * Rejilla del hueco de un ventilador en la chapa: agujeros redondos dentro de un círculo
 * y chapa lisa alrededor, con los cuatro agujeros de los tornillos. Se usa como alphaMap (no se repite).
 */
export function createFanGrillAlpha() {
  const size = 512
  const { canvas, ctx } = canvas2d(size, size)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = '#000'
  const c = size / 2
  const R = size * 0.46
  const step = size / 26
  for (let y = -R; y <= R; y += step * 0.866) {
    const row = Math.round(y / (step * 0.866))
    for (let x = -R; x <= R; x += step) {
      const px = x + (row % 2 ? step / 2 : 0)
      if (px * px + y * y > R * R) continue
      ctx.beginPath()
      ctx.arc(c + px, c + y, step * 0.34, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    ctx.beginPath()
    ctx.arc(c + sx * size * 0.437, c + sy * size * 0.437, size * 0.018, 0, Math.PI * 2)
    ctx.fill()
  }
  return toTexture(canvas, false)
}
