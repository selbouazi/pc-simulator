import { CanvasTexture } from 'three'

let glowTexture: CanvasTexture | null = null
/** Textura de brillo redondo (blanco que se desvanece hacia el borde) para los halos y el mapa térmico. */
export function glow() {
  if (glowTexture) return glowTexture
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.25, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  glowTexture = new CanvasTexture(c)
  return glowTexture
}
