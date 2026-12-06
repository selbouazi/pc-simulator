import { useEffect, useState } from 'react'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useAppStore } from '../store/useAppStore'

/**
 * Con «reducir movimiento», la cámara no vuela entre escenas: salta de plano
 * y este velo hace un fundido corto para que el cambio no sea brusco.
 */
export function FadeOnSceneChange() {
  const reducedMotion = useReducedMotion()
  const index = useAppStore((s) => s.sceneIndex)
  const [shown, setShown] = useState(index)
  const fading = reducedMotion && shown !== index

  useEffect(() => {
    if (!fading) return
    const id = window.setTimeout(() => setShown(index), 220)
    return () => window.clearTimeout(id)
  }, [fading, index])

  if (!reducedMotion) return null
  return (
    <div
      className={`allow-fade pointer-events-none fixed inset-0 z-10 bg-ink-950 transition-opacity duration-200 ${fading ? 'opacity-60' : 'opacity-0'}`}
      aria-hidden="true"
    />
  )
}
