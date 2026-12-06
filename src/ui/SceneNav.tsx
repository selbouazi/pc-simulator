import { scenes } from '../data/scenes'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useAppStore } from '../store/useAppStore'
import { scrollToScene } from '../timeline/scrollTimeline'

/** Barra lateral con un punto por escena. Permite saltar a cualquiera. */
export function SceneNav() {
  const current = useAppStore((s) => s.sceneIndex)
  const reducedMotion = useReducedMotion()

  return (
    <nav aria-label="Escenas" className="fixed top-1/2 left-3 z-20 hidden -translate-y-1/2 md:block lg:left-5">
      <ol className="glass flex flex-col gap-1 rounded-full px-1.5 py-3">
        {scenes.map((scene, index) => {
          const isCurrent = index === current
          return (
            <li key={scene.id} className="group relative">
              <button
                type="button"
                onClick={() => scrollToScene(index, !reducedMotion)}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`Escena ${index}: ${scene.shortTitle}`}
                className="grid size-6 place-items-center rounded-full"
              >
                <span
                  className={`block rounded-full transition-all ${
                    isCurrent ? 'size-2.5 bg-flow-datos shadow-[0_0_10px_var(--color-flow-datos)]' : index < current ? 'size-1.5 bg-ink-200' : 'size-1.5 bg-ink-600'
                  }`}
                />
              </button>
              <span
                className="pointer-events-none absolute top-1/2 left-9 -translate-y-1/2 rounded-md bg-ink-800 px-2 py-1 text-xs font-medium whitespace-nowrap text-ink-100 opacity-0 ring-1 ring-white/10 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
                aria-hidden="true"
              >
                <span className="font-mono text-ink-400">{String(index).padStart(2, '0')}</span> {scene.shortTitle}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** Barra fina de progreso global (sobre todo para móvil, donde no hay barra lateral). */
export function ProgressBar() {
  const progress = useAppStore((s) => s.progress)
  return (
    <div className="fixed inset-x-0 top-0 z-40 h-0.5 bg-transparent" aria-hidden="true">
      <div className="h-full origin-left bg-flow-datos" style={{ transform: `scaleX(${progress})` }} />
    </div>
  )
}
