import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Vec3 } from '../../types'

/**
 * Medidas reales en centímetros. Torre ATX media de 21 × 46 × 45 cm:
 * x ∈ [-10.5, 10.5] (cristal en +X), y ∈ [0, 46], z ∈ [-22.5, 22.5] (frontal en +Z).
 */
export const CASE = { w: 21, h: 46, d: 45, feet: 0.8, wall: 0.15 }

/**
 * La placa base está atornillada al lateral izquierdo, con los componentes hacia +X.
 * En ella se usan coordenadas propias: u = posición a lo largo (= z del mundo),
 * v = altura (= y del mundo) y h = distancia sobre la placa (hacia +X).
 * Placa ATX: 30,5 cm de alto × 24,4 cm de ancho.
 */
export const BOARD = { x: -9.5, thickness: 0.16, u0: -21, u1: 3.4, v0: 13.5, v1: 44 }

/** Punto sobre la placa base, en coordenadas del mundo. */
export const bp = (u: number, v: number, h = 0): Vec3 => [BOARD.x + h, v, u]

export const CPU = { u: -12.5, v: 36, socket: 5.6, ihsU: 3.75, ihsV: 4.5 }
export const COOLER = { u0: -15, u1: -10, v0: 29.9, v1: 42.1, h0: 3, h1: 15.5 }
export const RAM = { slots: [-5.2, -4.4, -3.6, -2.8], sticks: [-4.4, -2.8], v: 34, length: 13.3, height: 4.3 }
export const M2 = { u0: -19.6, u1: -11.6, v: 28.4, width: 2.2, h: 0.55 }
export const PCIE = { u0: -20.2, u1: -11.3, v: 25.5, second: 17.3, x1: 21.5 }
export const CHIPSET = { u: -2.4, v: 17, size: 4 }
export const BIOS_CHIP = { u: -7, v: 15.4 }

/** Tarjeta gráfica: PCB perpendicular a la placa, ventiladores hacia abajo (-Y). */
export const GPU = { u0: -21.2, u1: 5.6, hb: 0.9, ht: 12, pcbV: 25.4, shroudV: 20.3 }

export const PSU = { x0: -8, x1: 7, y0: 0.9, y1: 9.5, z0: -21.9, z1: -7.9 }
export const SHROUD_Y = 10.5

/** Ventilador trasero de extracción (los dos PCs). */
export const REAR_FAN: Vec3 = [-0.8, 36, -CASE.d / 2 + 1.5]
/** Ventiladores frontales de admisión (solo el PC B). */
export const FRONT_FANS: Vec3[] = [
  [0, 31, CASE.d / 2 - 2.4],
  [0, 18.2, CASE.d / 2 - 2.4],
]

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
