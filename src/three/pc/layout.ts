import type { PartId } from '../../data/parts'
import type { Vec3 } from '../../types'

/**
 * Hacia dónde sale cada pieza en el despiece (cm). Los anclajes de las etiquetas los calcula el esqueleto (rig.ts).
 * Se agrupan por función: procesar arriba, imagen y almacenamiento en medio, energía abajo.
 */
export const EXPLODE: Record<PartId, Vec3> = {
  placa: [0, 0, 0],
  cpu: [18, 5, -2],
  disipador: [24, 9, -7],
  ram: [22, 9, 11],
  ssd: [20, -3, -13],
  gpu: [26, -2, 17],
  fuente: [28, 1, 0],
  ventiladores: [14, 1, -10],
}

/** Separación actual de las piezas y entrada de la gráfica, compartidas en cada fotograma. */
export const live = { explode: 0, gpuIn: 0 }

/**
 * Puente entre la escena 3D y las etiquetas HTML: la escena escribe aquí, en cada fotograma,
 * dónde cae cada pieza en la pantalla; la capa de etiquetas mueve sus elementos sin re-renderizar React.
 */
export const labelElements = new Map<PartId, { root: HTMLElement; analogy: HTMLElement }>()
export const cardElement: { current: HTMLElement | null } = { current: null }
