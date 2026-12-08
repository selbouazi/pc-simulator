import { checkBuild } from '../catalog/compat.ts'
import { getCpu } from '../catalog/index.ts'
import type { Build } from '../catalog/types.ts'

/**
 * Qué se ve en el monitor cuando algo falla:
 * - sin-imagen: el PC enciende pero al monitor no le llega señal (o ni siquiera se puede montar).
 * - apagon: aguanta en el escritorio y se apaga de golpe al exigirle (fuente corta).
 * - calor: la CPU llega a 100 °C y baja su velocidad; los FPS se desploman.
 * - lento: la gráfica no da para el juego y va a tirones.
 */
export type FaultKind = 'sin-imagen' | 'apagon' | 'calor' | 'lento'

export interface Fault {
  kind: FaultKind
  title: string
  detail: string
}

/** Escenas en las que se nota cada fallo. */
export const FAULT_SCENES: Record<FaultKind, string[]> = {
  'sin-imagen': ['post', 'arranque', 'abrir-programa'],
  apagon: ['grafica', 'calor'],
  calor: ['calor'],
  lento: ['grafica'],
}

/** Fallos que se pueden simular desde el panel, sin tocar el montaje. */
export const FAULT_DEMOS: (Fault & { id: string; label: string })[] = [
  {
    id: 'sin-grafica',
    label: 'Sin gráfica',
    kind: 'sin-imagen',
    title: 'No hay imagen',
    detail: 'La CPU no tiene gráfica integrada y no hay tarjeta gráfica: el PC enciende, pero al monitor no le llega señal y la placa avisa con pitidos.',
  },
  {
    id: 'bios',
    label: 'BIOS antigua',
    kind: 'sin-imagen',
    title: 'La BIOS no reconoce la CPU',
    detail: 'La placa enciende pero no pasa del POST: no da imagen y el LED de la CPU se queda encendido. Se arregla actualizando la BIOS.',
  },
  {
    id: 'fuente',
    label: 'Fuente corta',
    kind: 'apagon',
    title: 'La fuente se queda corta',
    detail: 'En el escritorio aguanta, pero al jugar el PC pide más vatios de los que da la fuente y se apaga de golpe.',
  },
  {
    id: 'disipador',
    label: 'Disipador pequeño',
    kind: 'calor',
    title: 'La CPU se calienta demasiado',
    detail: 'El disipador no saca todo el calor: la CPU llega a 100 °C y baja su velocidad para protegerse. Los FPS se desploman.',
  },
  {
    id: 'igpu',
    label: 'Gráfica integrada básica',
    kind: 'lento',
    title: 'La gráfica integrada no da para juegos',
    detail: 'Sin VRAM propia y con pocos núcleos gráficos, cada fotograma tarda mucho en dibujarse: el juego va a tirones.',
  },
]

/** Los fallos que tendría de verdad el montaje, tal como los ve el monitor. */
export function buildFaults(build: Build): Fault[] {
  const report = checkBuild(build)
  const faults: Fault[] = []
  const first = (severity: string) => report.issues.find((issue) => issue.severity === severity)
  if (report.stoppedAt === 'montaje') {
    const issue = first('no-monta')
    if (issue) faults.push({ kind: 'sin-imagen', title: issue.title, detail: `${issue.detail} Así no se puede montar ni, por tanto, encender.` })
    return faults
  }
  if (report.stoppedAt === 'arranque') {
    const blocking = report.issues.filter((issue) => issue.severity === 'no-arranca')
    const power = blocking.find((issue) => issue.rule === 'potencia-fuente')
    const other = blocking.find((issue) => issue.rule !== 'potencia-fuente')
    if (other) faults.push({ kind: 'sin-imagen', title: other.title, detail: other.detail })
    else if (power) faults.push({ kind: 'apagon', title: power.title, detail: power.detail })
    return faults
  }
  const heat = report.issues.find((issue) => issue.rule === 'capacidad-disipador')
  if (heat) faults.push({ kind: 'calor', title: heat.title, detail: heat.detail })
  const igpu = getCpu(build.cpu).igpu
  if (!build.gpu && igpu?.tier === 'basica')
    faults.push({ kind: 'lento', title: `Gráfica integrada básica (${igpu.name})`, detail: 'Sirve para el escritorio y para vídeo, pero en juegos exigentes cada fotograma tarda mucho y va a tirones.' })
  return faults
}

/** El fallo que se ve en una escena: primero el simulado, si toca en esa escena; si no, el del montaje. */
export function faultInScene(sceneId: string, demo: Fault | null, real: Fault[]): { fault: Fault; simulated: boolean } | null {
  if (demo && FAULT_SCENES[demo.kind].includes(sceneId)) return { fault: demo, simulated: true }
  // Sin imagen, el resto del recorrido sigue explicando el PC como si funcionara: solo se avisa en sus escenas.
  const fault = real.find((item) => FAULT_SCENES[item.kind].includes(sceneId))
  return fault ? { fault, simulated: false } : null
}
