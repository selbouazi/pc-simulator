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
  /** Paso del montador en el que está el visitante. */
  builderStep: number
  /** Montaje provisional mientras se pasa el puntero por una pieza del catálogo (se ve en 3D sin elegirla). */
  previewBuild: Build | null
  /** Fallo simulado desde el panel (id de FAULT_DEMOS), o null. */
  faultDemo: string | null
  /** La escena 3D ya ha pintado sus primeros fotogramas (se quita la pantalla de carga). */
  ready: boolean
  /** Ventana de créditos abierta. */
  creditsOpen: boolean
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
  setBuilderStep: (step: number) => void
  setPreviewBuild: (build: Build | null) => void
  setFaultDemo: (id: string | null) => void
  setReady: () => void
  setCreditsOpen: (open: boolean) => void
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
  builderStep: 0,
  previewBuild: null,
  faultDemo: null,
  ready: false,
  creditsOpen: false,
  setFaultDemo: (faultDemo) => set({ faultDemo }),
  setReady: () => set({ ready: true }),
  setCreditsOpen: (creditsOpen) => set({ creditsOpen }),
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
      return { build, preset: null, pc: build.gpu ? 'B' : 'A', previewBuild: null }
    }),
  loadPreset: (pc) => set({ pc, build: presets[pc], preset: pc, previewBuild: null }),
  setBuilderOpen: (builderOpen) => set({ builderOpen, previewBuild: null }),
  setBuilderStep: (builderStep) => set({ builderStep, previewBuild: null }),
  setPreviewBuild: (previewBuild) => set({ previewBuild }),
}))
