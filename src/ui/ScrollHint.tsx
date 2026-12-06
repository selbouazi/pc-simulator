import { useAppStore } from '../store/useAppStore'

/** Indicación de «baja» en la portada. */
export function ScrollHint() {
  const visible = useAppStore((s) => s.progress < 0.02)
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-36 z-10 flex flex-col items-center gap-2 text-sm text-ink-200 transition-opacity duration-500 md:bottom-10 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden="true"
    >
      <span>Desplázate para entrar</span>
      <span className="animate-bounce text-lg">↓</span>
    </div>
  )
}
