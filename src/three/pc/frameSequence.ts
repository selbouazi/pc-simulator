/**
 * Guion de «La gráfica y un fotograma», compartido por la torre, el monitor y la lupa.
 * Se repite en bucle: los datos llegan a la gráfica, el fotograma se construye por etapas y sale al monitor.
 */

export const FRAME_CYCLE = 9

export const FRAME_STEPS = {
  /** La CPU manda a la gráfica la escena: modelos, texturas y órdenes de dibujo. */
  datos: [0, 1.4],
  /** Geometría: la escena es una malla de triángulos. */
  geometria: [1.4, 2.5],
  /** Vértices: cada esquina se coloca en la pantalla según la cámara. */
  vertices: [2.5, 3.5],
  /** Rasterizado: cada triángulo se convierte en los píxeles que tapa. */
  raster: [3.5, 4.5],
  /** Texturas: a cada píxel se le pega el color de su textura. */
  texturas: [4.5, 5.5],
  /** Píxeles: luz, sombras y efectos; el fotograma queda terminado. */
  pixeles: [5.5, 6.5],
  /** El fotograma sale por el cable de vídeo hasta el monitor. */
  salida: [6.5, 7.5],
} as const

export type FrameStep = keyof typeof FRAME_STEPS

/** Las etapas del dibujo, en orden, con el rótulo que se ve en el monitor. */
export const FRAME_STAGES: { step: FrameStep; label: string }[] = [
  { step: 'geometria', label: 'Geometría' },
  { step: 'vertices', label: 'Vértices' },
  { step: 'raster', label: 'Rasterizado' },
  { step: 'texturas', label: 'Texturas' },
  { step: 'pixeles', label: 'Píxeles' },
]

export const frameClock = (time: number) => ((time % FRAME_CYCLE) + FRAME_CYCLE) % FRAME_CYCLE

/** Paso del guion en el que está el reloj (después de la salida se queda en ella). */
export function frameStep(t: number): FrameStep {
  for (const [step, [a, b]] of Object.entries(FRAME_STEPS) as [FrameStep, readonly [number, number]][]) if (t >= a && t < b) return step
  return 'salida'
}

/** Índice de la etapa de dibujo en curso (0–4), -1 si aún llegan los datos y 5 si el fotograma ya está hecho. */
export function stageIndex(t: number) {
  const step = frameStep(t)
  if (step === 'datos') return -1
  const i = FRAME_STAGES.findIndex((stage) => stage.step === step)
  return i < 0 ? FRAME_STAGES.length : i
}

/** Avance (0–1) dentro de un paso del guion. */
export function stepProgress(t: number, step: FrameStep) {
  const [a, b] = FRAME_STEPS[step]
  return Math.min(Math.max((t - a) / (b - a), 0), 1)
}
