/**
 * Guion del encendido (escena del POST), compartido por la torre y el monitor para que vayan a la vez.
 * Se repite en bucle mientras se lee la escena. Tiempos en segundos dentro del ciclo.
 */

export const POST_CYCLE = 10

export const POST_STEPS = {
  /** El botón de la caja avisa a la placa por el cabezal del panel frontal. */
  boton: [0, 1.1],
  /** La placa pide a la fuente que se encienda (PS_ON) por el cable de 24 pines. */
  pedirEnergia: [1.1, 1.9],
  /** La fuente entrega las tensiones y, cuando son estables, la señal Power Good. */
  energia: [1.9, 3.1],
  /** La CPU sale de reset y lee el firmware del chip de la BIOS. */
  bios: [3.1, 4.4],
  /** El POST comprueba cada pieza. */
  ram: [4.4, 5.4],
  almacenamiento: [5.4, 6.4],
  grafica: [6.4, 7.4],
} as const

export type PostStep = keyof typeof POST_STEPS

/** Líneas del monitor y cuándo se dan por buenas. */
export const POST_CHECKS: [string, number][] = [
  ['Procesador', POST_STEPS.bios[1]],
  ['Memoria RAM', POST_STEPS.ram[1]],
  ['Almacenamiento', POST_STEPS.almacenamiento[1]],
  ['Gráfica', POST_STEPS.grafica[1]],
]

/** Segundo del ciclo en el que está el encendido. */
export const postClock = (time: number) => ((time % POST_CYCLE) + POST_CYCLE) % POST_CYCLE

/** El monitor no recibe imagen hasta que la CPU ha empezado a ejecutar la BIOS. */
export const postScreenOn = (t: number) => t >= POST_STEPS.bios[0] + 0.4
