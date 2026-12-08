import { useEffect, useState } from 'react'
import { useAppStore } from '../store/useAppStore'

/** Lo que va diciendo la pantalla de carga mientras se descarga el motor 3D y se monta el PC. */
const STEPS = [
  'Descargando el motor 3D…',
  'Atornillando la placa base…',
  'Colocando la CPU y la pasta térmica…',
  'Encajando los módulos de RAM…',
  'Conectando los cables de la fuente…',
  'Cerrando la caja…',
]

/**
 * Pantalla de carga: tapa la página hasta que la escena 3D ha pintado sus primeros fotogramas
 * y luego se desvanece. La barra avanza sola (no se sabe cuánto falta) y se completa al terminar.
 */
export function LoadingScreen() {
  const ready = useAppStore((state) => state.ready)
  const [elapsed, setElapsed] = useState(0)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    if (ready) {
      const timer = window.setTimeout(() => setGone(true), 700)
      return () => window.clearTimeout(timer)
    }
    const start = performance.now()
    const timer = window.setInterval(() => setElapsed((performance.now() - start) / 1000), 120)
    return () => window.clearInterval(timer)
  }, [ready])

  if (gone) return null
  // Se acerca al 90 % sin llegar nunca mientras siga cargando.
  const progress = ready ? 100 : 90 * (1 - Math.exp(-elapsed / 2.5))
  const step = STEPS[Math.min(STEPS.length - 1, Math.floor(elapsed / 0.9))]

  return (
    <output
      aria-live="polite"
      className={`fixed inset-0 z-[60] grid place-items-center bg-ink-950 transition-opacity duration-700 ${ready ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      <div className="w-72 text-center">
        <p className="flex items-center justify-center gap-2 text-base font-semibold tracking-tight text-white">
          <span className="grid size-7 place-items-center rounded-md bg-ink-700 ring-1 ring-white/10" aria-hidden="true">
            <span className="size-3 animate-pulse rounded-sm bg-flow-datos motion-reduce:animate-none" />
          </span>
          Cómo funciona un PC por dentro
        </p>
        <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-ink-700" aria-hidden="true">
          <div className="h-full rounded-full bg-flow-datos transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-3 text-sm text-ink-200">{ready ? 'Listo' : step}</p>
      </div>
    </output>
  )
}
