import { create } from 'zustand'
import { presets } from '../catalog/presets.ts'
import type { Build } from '../catalog/types.ts'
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
  /** El PC que ha montado el visitante (al principio, el ejemplo A). */
  build: Build
  /** Ejemplo cargado, o null si el montaje se ha cambiado a mano. */
  preset: PcId | null
  builderOpen: boolean
  setProgress: (progress: number) => void
  setPc: (pc: PcId) => void
  togglePc: () => void
  setLevel: (level: Level) => void
  setSpeed: (speed: Speed) => void
  setQuality: (quality: Quality) => void
  togglePaused: () => void
  toggleSound: () => void
  setHoveredPart: (part: PartId | null) => void
  setBuild: (changes: Partial<Build>) => void
  loadPreset: (pc: PcId) => void
  setBuilderOpen: (open: boolean) => void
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
  build: presets.A,
  preset: 'A',
  builderOpen: false,
  setProgress: (progress) =>
    set((state) => {
      const sceneIndex = sceneAt(progress, SCENE_COUNT)
      return sceneIndex === state.sceneIndex ? { progress } : { progress, sceneIndex }
    }),
  setPc: (pc) => set({ pc, build: presets[pc], preset: pc }),
  togglePc: () =>
    set((state) => {
      const pc = state.pc === 'A' ? 'B' : 'A'
      return { pc, build: presets[pc], preset: pc }
    }),
  setLevel: (level) => set({ level }),
  setSpeed: (speed) => set({ speed }),
  setQuality: (quality) => set({ quality }),
  togglePaused: () => set((state) => ({ paused: !state.paused })),
  toggleSound: () => set((state) => ({ sound: !state.sound })),
  setHoveredPart: (hoveredPart) => set({ hoveredPart }),
  // Mientras no haya modelos 3D para cada pieza, la escena muestra la variante con o sin gráfica dedicada.
  setBuild: (changes) =>
    set((state) => {
      const build = { ...state.build, ...changes }
      return { build, preset: null, pc: build.gpu ? 'B' : 'A' }
    }),
  loadPreset: (pc) => set({ pc, build: presets[pc], preset: pc }),
  setBuilderOpen: (builderOpen) => set({ builderOpen }),
}))
