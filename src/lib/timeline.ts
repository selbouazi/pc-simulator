import type { BusId, Step, StepVariant } from '../types'

const SEGMENT_MS = 1500
const LAYER_MS = 1300
const HOLD_MS = 1800
/** Con movimiento reducido no hay trayecto: solo tiempo de lectura. */
const READ_MS = 7000

export interface StepTiming {
  /** Duración total del paso a velocidad 1×, en milisegundos. */
  duration: number
  /** Fracción del paso dedicada al viaje de los datos (el resto es pausa). */
  travelShare: number
  /** Fracción del viaje que ocupa la capa de software antes de que salgan los datos. */
  softwareShare: number
}

export function stepTiming(step: Step, variant: StepVariant, reducedMotion: boolean): StepTiming {
  if (reducedMotion) return { duration: READ_MS, travelShare: 0, softwareShare: 0 }
  const softwareMs = (step.software?.layers.length ?? 0) * LAYER_MS
  const routeMs = variant.route.length * SEGMENT_MS
  const travel = softwareMs + routeMs
  return {
    duration: travel + HOLD_MS,
    travelShare: travel / (travel + HOLD_MS),
    softwareShare: travel === 0 ? 0 : softwareMs / travel,
  }
}

export interface Frame {
  /** Progreso del paso sin contar la pausa final, de 0 a 1. */
  travel: number
  /** Progreso de la capa de software, de 0 a 1. */
  software: number
  /** Índice del tramo de la ruta en curso. */
  segment: number
  /** Progreso dentro del tramo en curso, de 0 a 1. */
  local: number
}

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1)

export function frameAt(t: number, timing: StepTiming, segments: number): Frame {
  const travel = timing.travelShare === 0 ? 1 : clamp01(t / timing.travelShare)
  const { softwareShare } = timing
  const software = softwareShare === 0 ? 1 : clamp01(travel / softwareShare)
  const route = softwareShare >= 1 ? 1 : clamp01((travel - softwareShare) / (1 - softwareShare))
  if (route >= 1 || segments === 0) return { travel, software, segment: segments, local: 1 }
  const scaled = route * segments
  const segment = Math.floor(scaled)
  return { travel, software, segment, local: scaled - segment }
}

export type BusStatus = 'idle' | 'upcoming' | 'active' | 'done'

export interface BusFrame {
  status: BusStatus
  /** Parte del bus iluminada, de 0 a 1. */
  fill: number
  reverse: boolean
}

export function busFrames(variant: StepVariant, frame: Frame): Partial<Record<BusId, BusFrame>> {
  const result: Partial<Record<BusId, BusFrame>> = {}
  variant.route.forEach((seg, i) => {
    const previous = result[seg.bus]
    if (i < frame.segment) {
      result[seg.bus] = { status: 'done', fill: 1, reverse: seg.reverse ?? false }
    } else if (i === frame.segment) {
      const alreadyLit = previous?.status === 'done'
      result[seg.bus] = {
        status: 'active',
        fill: alreadyLit ? 1 : frame.local,
        reverse: seg.reverse ?? false,
      }
    } else if (!previous) {
      result[seg.bus] = { status: 'upcoming', fill: 0, reverse: seg.reverse ?? false }
    }
  })
  return result
}
