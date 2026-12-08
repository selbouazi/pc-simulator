import { useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { scrollToScene } from '../timeline/scrollTimeline'

/** Elementos que ya usan las flechas por sí mismos. */
const usesArrows = (target: EventTarget | null) =>
  target instanceof Element && target.closest('input, select, textarea') !== null

/** Flecha derecha / izquierda: escena siguiente / anterior. Las flechas verticales siguen haciendo scroll. */
export function useKeyboardNav(reducedMotion: boolean) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || usesArrows(event.target)) return
      const { sceneIndex, builderOpen } = useAppStore.getState()
      if (builderOpen) return
      if (event.key === 'ArrowRight') scrollToScene(sceneIndex + 1, !reducedMotion)
      else if (event.key === 'ArrowLeft') scrollToScene(sceneIndex - 1, !reducedMotion)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [reducedMotion])
}
