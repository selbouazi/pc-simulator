import { SCENE_COUNT, scenes } from '../../data/scenes'
import type { PartId } from '../../data/parts'
import { HOLD } from '../../timeline/timeline'

/**
 * Valores de animación que dependen del punto de la línea de tiempo.
 * Todo se calcula a partir del progreso global, así el scroll hacia atrás
 * deshace exactamente lo que hizo el scroll hacia delante.
 */

const indexOf = (id: string) => scenes.findIndex((scene) => scene.id === id)
export const SCENE = {
  portada: indexOf('portada'),
  vistaGeneral: indexOf('vista-general'),
  despiece: indexOf('despiece'),
}

const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1)
export const smooth = (t: number) => t * t * (3 - 2 * t)
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
/** Llega con un pequeño rebote final: el «clic» al encajar las piezas. */
const easeOutBack = (t: number) => {
  const c1 = 1.9
  const c3 = c1 + 1
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2
}

export interface Phase {
  index: number
  local: number
  /** 0 durante el plano fijo; de 0 a 1 durante la transición a la escena siguiente. */
  transition: number
}

export function phaseAt(progress: number, instant: boolean): Phase {
  const scaled = progress * SCENE_COUNT
  const index = Math.min(Math.floor(scaled), SCENE_COUNT - 1)
  const local = Math.min(scaled - index, 1)
  const transition = instant || index === SCENE_COUNT - 1 ? 0 : clamp01((local - HOLD) / (1 - HOLD))
  return { index, local: instant ? 0 : local, transition }
}

/** Cuánto están separadas las piezas (0 = montadas, 1 = despiece completo). */
export function explodeAmount({ index, transition }: Phase) {
  if (index === SCENE.vistaGeneral) return easeInOut(transition)
  if (index === SCENE.despiece) return transition === 0 ? 1 : 1 - easeOutBack(transition)
  return 0
}

/** Peso de la portada: 1 en su plano fijo y baja a 0 al entrar en la caja. */
export function introWeight({ index, transition }: Phase) {
  return index === SCENE.portada ? 1 - smooth(transition) : 0
}

/** Estado del cristal lateral: opaco en la portada, casi invisible dentro y retirado en el despiece. */
export function glassState(phase: Phase) {
  const { index, transition } = phase
  if (index === SCENE.portada) return { opacity: 0.82 - 0.7 * smooth(transition), slide: 0 }
  if (index === SCENE.vistaGeneral) return { opacity: 0.12 * (1 - smooth(transition)), slide: 34 * smooth(transition) }
  if (index === SCENE.despiece) return { opacity: 0.12 * smooth(transition), slide: 34 * (1 - smooth(transition)) }
  return { opacity: 0.12, slide: 0 }
}

/** Las etiquetas aparecen una a una en la vista general y siguen en el despiece. */
export function labelsShown({ index, local }: Phase, order: number) {
  if (index === SCENE.vistaGeneral) return local >= 0.04 + order * 0.045
  return index === SCENE.despiece
}

/** En el despiece se ilumina por turnos cada pieza mientras se explica su papel. */
export function roleHighlight({ index, local }: Phase, roles: PartId[]): PartId | null {
  if (index !== SCENE.despiece || local >= HOLD || roles.length === 0) return null
  const slot = Math.floor((local / HOLD) * roles.length)
  return roles[Math.min(slot, roles.length - 1)]
}
