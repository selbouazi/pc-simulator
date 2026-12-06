import type { PartId } from '../../data/parts'
import type { Vec3 } from '../../types'

/**
 * Hacia dónde sale cada pieza en el despiece (cm) y dónde se ancla su etiqueta.
 * Se agrupan por función: procesar arriba, imagen y almacenamiento en medio, energía abajo.
 */
export const LAYOUT: Record<PartId, { offset: Vec3; anchor: Vec3 }> = {
  placa: { offset: [0, 0, 0], anchor: [-9.2, 20.5, -4.5] },
  cpu: { offset: [18, 5, -2], anchor: [-8.6, 38.5, -12.5] },
  disipador: { offset: [24, 9, -7], anchor: [5, 42.4, -12.5] },
  ram: { offset: [22, 9, 11], anchor: [-4.8, 41.5, -3.6] },
  ssd: { offset: [20, -3, -13], anchor: [-8.8, 29.2, -15.6] },
  gpu: { offset: [26, -2, 17], anchor: [3, 26, -8] },
  fuente: { offset: [28, 1, 0], anchor: [7, 9.6, -15] },
  ventiladores: { offset: [14, 1, -10], anchor: [-0.8, 29.6, -21] },
}

/** Separación actual de las piezas y entrada de la gráfica, compartidas en cada fotograma. */
export const live = { explode: 0, gpuIn: 0 }

/**
 * Puente entre la escena 3D y las etiquetas HTML: la escena escribe aquí, en cada fotograma,
 * dónde cae cada pieza en la pantalla; la capa de etiquetas mueve sus elementos sin re-renderizar React.
 */
export const labelElements = new Map<PartId, { root: HTMLElement; analogy: HTMLElement }>()
export const cardElement: { current: HTMLElement | null } = { current: null }
