import type { CameraShot, Vec3 } from '../types'

/**
 * Cada escena ocupa un tramo igual de la línea de tiempo global.
 * Dentro del tramo, la primera parte es el plano fijo de explicación
 * y el resto es la transición hacia el plano de la escena siguiente.
 */
export const HOLD = 0.55

/** Punto del tramo al que se salta al elegir una escena: dentro del plano de explicación. */
const JUMP_POINT = 0.2

export function sceneAt(progress: number, count: number): number {
  return Math.min(Math.floor(progress * count), count - 1)
}

/** Progreso dentro de la escena (0 a 1). */
export function localProgress(progress: number, count: number): number {
  const scaled = progress * count
  return Math.min(scaled - sceneAt(progress, count), 1)
}

export function progressForScene(index: number, count: number): number {
  return (index + JUMP_POINT) / count
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const lerp3 = (a: Vec3, b: Vec3, t: number, out: Vec3) => {
  out[0] = lerp(a[0], b[0], t)
  out[1] = lerp(a[1], b[1], t)
  out[2] = lerp(a[2], b[2], t)
}

export interface ShotSample {
  position: Vec3
  target: Vec3
  fov: number
  /** 0 en el plano de explicación; entre 0 y 1 durante la transición. */
  transition: number
}

/**
 * Plano de cámara para un punto de la línea de tiempo.
 * Con `instant`, no se mezcla con la escena siguiente (movimiento reducido).
 */
export function sampleShot(progress: number, shots: CameraShot[], out: ShotSample, instant = false): ShotSample {
  const count = shots.length
  const index = sceneAt(progress, count)
  const local = localProgress(progress, count)
  const from = shots[index]
  const to = shots[Math.min(index + 1, count - 1)]
  const raw = instant || index === count - 1 ? 0 : Math.max(0, (local - HOLD) / (1 - HOLD))
  const t = easeInOut(raw)
  lerp3(from.position, to.position, t, out.position)
  lerp3(from.target, to.target, t, out.target)
  out.fov = lerp(from.fov, to.fov, t)
  out.transition = raw
  return out
}
