import { create } from 'zustand'
import type { PartId } from '../data/parts'
import { SCENE_COUNT } from '../data/scenes'
import type { Level, PcId, Quality, Speed } from '../types'
import { sceneAt } from '../timeline/timeline'

interface AppState {
  /** Progreso global del recorrido (0 a 1), ligado al scroll. */
  progress: number
  /** Escena activa (0 a 14). */
  sceneIndex: number
  pc: PcId
  level: Level
  speed: Speed
  quality: Quality
  paused: boolean
  sound: boolean
  /** Pieza bajo el puntero (tarjeta flotante y contorno). */
  hoveredPart: PartId | null
  setProgress: (progress: number) => void
  setPc: (pc: PcId) => void
  togglePc: () => void
  setLevel: (level: Level) => void
  setSpeed: (speed: Speed) => void
  setQuality: (quality: Quality) => void
  togglePaused: () => void
  toggleSound: () => void
  setHoveredPart: (part: PartId | null) => void
}

export const useAppStore = create<AppState>((set) => ({
  progress: 0,
  sceneIndex: 0,
  pc: 'A',
  level: 'simple',
  speed: 'normal',
  quality: 'auto',
  paused: false,
  sound: false,
  hoveredPart: null,
  setProgress: (progress) =>
    set((state) => {
      const sceneIndex = sceneAt(progress, SCENE_COUNT)
      return sceneIndex === state.sceneIndex ? { progress } : { progress, sceneIndex }
    }),
  setPc: (pc) => set({ pc }),
  togglePc: () => set((state) => ({ pc: state.pc === 'A' ? 'B' : 'A' })),
  setLevel: (level) => set({ level }),
  setSpeed: (speed) => set({ speed }),
  setQuality: (quality) => set({ quality }),
  togglePaused: () => set((state) => ({ paused: !state.paused })),
  toggleSound: () => set((state) => ({ sound: !state.sound })),
  setHoveredPart: (hoveredPart) => set({ hoveredPart }),
}))
