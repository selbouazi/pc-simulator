import type { Speed } from '../types'

/**
 * Reloj de la simulación. Las animaciones (datos, ventiladores, LEDs) leen `simClock.time`
 * en lugar del reloj real, así la pausa y la velocidad afectan a todo a la vez
 * sin tocar la cámara, que sigue respondiendo al scroll.
 */
export const simClock = { time: 0 }

/**
 * «Real» no puede mostrar el ritmo verdadero de un chip (miles de millones de ciclos por segundo):
 * acelera la animación y, en fases posteriores, activa los contadores de GHz y GB/s.
 */
export const speedFactor: Record<Speed, number> = {
  lento: 0.35,
  normal: 1,
  real: 2.5,
}
