import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SCENE_COUNT } from '../data/scenes'
import { useAppStore } from '../store/useAppStore'
import { progressForScene } from './timeline'

gsap.registerPlugin(ScrollTrigger)

let trigger: ScrollTrigger | null = null

/**
 * Liga el scroll nativo de la página a la línea de tiempo global.
 * Se usa el scroll del documento (no uno simulado) para que funcionen
 * el teclado, los lectores de pantalla y la inercia táctil del móvil.
 */
export function createScrollTimeline(track: HTMLElement): () => void {
  trigger = ScrollTrigger.create({
    trigger: track,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => useAppStore.getState().setProgress(self.progress),
  })
  useAppStore.getState().setProgress(trigger.progress)
  return () => {
    trigger?.kill()
    trigger = null
  }
}

export function scrollToScene(index: number, smooth: boolean) {
  if (!trigger) return
  const clamped = Math.min(Math.max(index, 0), SCENE_COUNT - 1)
  const progress = progressForScene(clamped, SCENE_COUNT)
  const top = trigger.start + (trigger.end - trigger.start) * progress
  window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' })
}
