import type { PartId } from '../../data/parts'
import type { Vec3 } from '../../types'
import type { PsuSpot } from './looks'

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

/**
 * Estado compartido en cada fotograma: separación de las piezas, entrada de la gráfica,
 * anclajes y tamaño de la caja del montaje (para la cámara del montador) y cuándo se encajó cada pieza.
 */
export const live: {
  explode: number
  gpuIn: number
  anchors: Record<PartId, Vec3> | null
  caseSize: { w: number; h: number; d: number }
  snapped: Partial<Record<PartId, number>>
  /** 0–1: cuánto se aparta el disipador para dejar ver lo que tapa (la CPU o el M.2). */
  coolerAside: number
  /** Sitio y centro de la fuente: los planos que la miran se adaptan si no va abajo y detrás. */
  psu: { spot: PsuSpot; center: Vec3 }
} = { explode: 0, gpuIn: 0, anchors: null, caseSize: { w: 21, h: 46, d: 45 }, snapped: {}, coolerAside: 0, psu: { spot: 'abajo', center: [0, 5, -15] } }

/** Hacia dónde se levanta el disipador cuando tapa algo. */
export const COOLER_ASIDE: Vec3 = [4, 16, 0]

/**
 * Puente entre la escena 3D y las etiquetas HTML: la escena escribe aquí, en cada fotograma,
 * dónde cae cada pieza en la pantalla; la capa de etiquetas mueve sus elementos sin re-renderizar React.
 */
export const labelElements = new Map<PartId, { root: HTMLElement; analogy: HTMLElement; line: SVGLineElement; dot: SVGCircleElement }>()
export const cardElement: { current: HTMLElement | null } = { current: null }
