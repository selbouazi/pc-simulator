import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Vec3 } from '../../types'

/**
 * Orientación a partir de los ejes del mundo a los que apuntan los ejes locales.
 * Sirve para colocar piezas modeladas en su propio plano (ventiladores, cubiertas…).
 */
export function basis(x: Vec3, y: Vec3, z: Vec3): Quaternion {
  const m = new Matrix4().makeBasis(new Vector3(...x), new Vector3(...y), new Vector3(...z))
  return new Quaternion().setFromRotationMatrix(m)
}

/**
 * Orientación de una pieza plana apoyada en la placa base: local +Z apunta hacia fuera de la placa (+X),
 * local +Y hacia arriba y local +X hacia la parte trasera (-Z).
 */
export const ON_BOARD = basis([0, 0, -1], [0, 1, 0], [1, 0, 0])

/** Orientación de las piezas de la tarjeta gráfica: local X = largo de la tarjeta, local Y = alto, local Z = +Y. */
export const ON_GPU = basis([0, 0, 1], [1, 0, 0], [0, 1, 0])
