/**
 * Guion de «Abrir un programa», compartido por la torre y el monitor.
 * Se repite en bucle; el botón de la escena lo vuelve a empezar desde el doble clic.
 */

export const PROGRAM_CYCLE = 10

export const PROGRAM_STEPS = {
  /** Doble clic: el ratón avisa al PC por USB. */
  clic: [0, 0.9],
  /** La orden baja por las capas de software y la CPU pide el archivo al SSD (direcciones). */
  orden: [0.9, 2.1],
  /** El programa sube del SSD a la RAM pasando por la CPU. */
  cargar: [2.1, 3.7],
  /** La CPU trae sus instrucciones de la RAM y las ejecuta. */
  ejecutar: [3.7, 5],
  /** La imagen de la ventana va a la gráfica y de ahí, por el cable, al monitor. */
  imagen: [5, 6.3],
} as const

export type ProgramStep = keyof typeof PROGRAM_STEPS

/** Cuándo empieza a abrirse la ventana en el monitor. */
export const WINDOW_AT = PROGRAM_STEPS.imagen[1] - 0.3

/** Capas de software que atraviesa la orden, de arriba abajo. */
export const LAYERS = ['Aplicación', 'Sistema operativo', 'Driver NVMe', 'Hardware (SSD)']

/** Momento de la simulación en que empezó el ciclo: el botón lo reinicia. */
export const programStart = { at: 0 }

export const programClock = (time: number) => {
  const t = time - programStart.at
  return ((t % PROGRAM_CYCLE) + PROGRAM_CYCLE) % PROGRAM_CYCLE
}

/** Capa que está trabajando en cada momento (para iluminarla en pantalla), o null. */
export function activeLayer(t: number): { index: number; direction: 'baja' | 'sube' } | null {
  if (t >= PROGRAM_STEPS.orden[0] && t < PROGRAM_STEPS.cargar[0]) {
    const span = (PROGRAM_STEPS.cargar[0] - PROGRAM_STEPS.orden[0]) / LAYERS.length
    return { index: Math.min(LAYERS.length - 1, Math.floor((t - PROGRAM_STEPS.orden[0]) / span)), direction: 'baja' }
  }
  if (t >= PROGRAM_STEPS.cargar[0] && t < WINDOW_AT) {
    const span = (WINDOW_AT - PROGRAM_STEPS.cargar[0]) / LAYERS.length
    return { index: Math.max(0, LAYERS.length - 1 - Math.floor((t - PROGRAM_STEPS.cargar[0]) / span)), direction: 'sube' }
  }
  if (t < PROGRAM_STEPS.orden[0]) return { index: 0, direction: 'baja' }
  return null
}
