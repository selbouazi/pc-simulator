import type { CameraShot, ShotFocus, Vec3 } from '../types'
import { live } from './pc/layout'

/**
 * Anclajes del montaje de referencia (ejemplo A, Corsair 4000D Airflow), con los que se escribieron los planos de scenes.ts.
 * Con otro montaje, cada plano se desplaza lo mismo que su pieza; los de la torre entera se escalan con la caja.
 */
const REFERENCE: Record<Exclude<ShotFocus, 'torre'>, Vec3> = {
  placa: [-10.2, 21.2, -6.05],
  cpu: [-9.6, 37.1, -12.65],
  disipador: [4.4, 41, -12.65],
  ram: [-6.69, 40.1, -3.75],
  ssd: [-9.8, 27.8, -15.75],
  gpu: [2, 24.6, -8.15],
  fuente: [6, 9.6, -15.15],
  ventiladores: [-1.8, 31.2, -21.15],
}
const REFERENCE_CASE = { h: 46.6, d: 45.3 }

/** Plano de cámara de una escena para el montaje actual. Escribe en `out` para no crear objetos en cada fotograma. */
export function resolveShot(shot: CameraShot, out: CameraShot): CameraShot {
  out.fov = shot.fov
  const focus = shot.focus
  if (focus === 'torre') {
    // Alrededor del centro de la caja, más cerca o más lejos según su tamaño.
    const { h, d } = live.caseSize
    const k = Math.max(h, d) / Math.max(REFERENCE_CASE.h, REFERENCE_CASE.d)
    const c0 = REFERENCE_CASE.h / 2
    const c1 = h / 2
    for (const key of ['position', 'target'] as const) {
      const from = shot[key]
      out[key] = [from[0] * k, c1 + (from[1] - c0) * k, from[2] * k]
    }
    return out
  }
  const now = focus ? live.anchors?.[focus] : undefined
  if (!focus || !now) {
    out.position = shot.position
    out.target = shot.target
    return out
  }
  const ref = REFERENCE[focus]
  const dx = now[0] - ref[0]
  const dy = now[1] - ref[1]
  const dz = now[2] - ref[2]
  out.position = [shot.position[0] + dx, shot.position[1] + dy, shot.position[2] + dz]
  out.target = [shot.target[0] + dx, shot.target[1] + dy, shot.target[2] + dz]
  const psu = live.psu
  if (focus === 'fuente' && psu.spot !== 'abajo' && psu.spot !== 'camara-trasera') {
    // Fuente arriba, delante o de canto: el plano de la escena está pensado para una fuente abajo y detrás,
    // así que se mira directamente a ella desde el cristal, con la fuente a la izquierda del panel de texto.
    const [x, y, z] = psu.center
    // Bajo el techo si va arriba (si no, la cámara quedaría por encima de la caja).
    out.position = [x + 30, y + (psu.spot === 'arriba-delante' ? -1.5 : 6), z + 2]
    out.target = [x, y - 1, z - 6]
  }
  if (focus === 'fuente' && psu.spot === 'camara-trasera') {
    // La fuente está detrás de la bandeja: el plano se refleja y la mira desde el lateral de atrás.
    // Un poco más lejos que el plano normal: de canto, la fuente es más alta y se ve también la bandeja.
    out.position[0] = 2 * now[0] - out.position[0]
    out.target[0] = 2 * now[0] - out.target[0]
    for (let i = 0; i < 3; i++) out.position[i] = out.target[i] + (out.position[i] - out.target[i]) * 1.6
  }
  return out
}
