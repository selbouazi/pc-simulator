import { useEffect, useRef } from 'react'
import { useAppStore } from '../store/useAppStore'

const REPO = 'https://github.com/selbouazi/pc-simulator'

/** Software libre con el que está hecha la web, con su licencia. */
const LIBRARIES: { name: string; url: string; license: string; use: string }[] = [
  { name: 'React', url: 'https://react.dev', license: 'MIT', use: 'interfaz' },
  { name: 'three.js', url: 'https://threejs.org', license: 'MIT', use: 'motor 3D' },
  { name: 'React Three Fiber y drei', url: 'https://github.com/pmndrs/react-three-fiber', license: 'MIT', use: 'escena 3D en React' },
  { name: 'postprocessing', url: 'https://github.com/pmndrs/postprocessing', license: 'Zlib', use: 'brillo, contornos y viñeta' },
  { name: 'maath', url: 'https://github.com/pmndrs/maath', license: 'MIT', use: 'suavizado de movimientos' },
  { name: 'GSAP', url: 'https://gsap.com', license: 'Licencia estándar de GSAP (gratuita)', use: 'recorrido con el scroll' },
  { name: 'Zustand', url: 'https://github.com/pmndrs/zustand', license: 'MIT', use: 'estado de la aplicación' },
  { name: 'Tailwind CSS', url: 'https://tailwindcss.com', license: 'MIT', use: 'estilos' },
  { name: 'Vite', url: 'https://vite.dev', license: 'MIT', use: 'compilación' },
  { name: 'Inter y JetBrains Mono', url: 'https://fontsource.org', license: 'SIL Open Font License', use: 'tipografías' },
]

/** Ventana de créditos: quién la ha hecho, con qué y de dónde salen las piezas y los sonidos. */
export function Credits() {
  const open = useAppStore((state) => state.creditsOpen)
  const setOpen = useAppStore((state) => state.setCreditsOpen)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="creditos-titulo"
      onClose={() => setOpen(false)}
      className="glass m-auto max-h-[85vh] w-[min(36rem,92vw)] overflow-y-auto rounded-2xl p-0 text-ink-100 backdrop:bg-ink-950/70"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id="creditos-titulo" className="text-lg font-semibold text-white">
            Créditos
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg bg-ink-700 px-3 py-1 text-xs font-semibold ring-1 ring-white/10 hover:bg-ink-600"
          >
            Cerrar
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink-200">
          Un proyecto de{' '}
          <a href={REPO} target="_blank" rel="noreferrer" className="font-semibold text-flow-datos underline-offset-2 hover:underline">
            selbouazi
          </a>
          . El código está en GitHub.
        </p>

        <h3 className="mt-5 text-sm font-semibold text-white">Piezas, datos y sonidos</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-200">
          <li>Todas las piezas están modeladas con código a partir de fotos, fichas y reseñas: no hay modelos descargados.</li>
          <li>Los datos técnicos salen de las fichas de los fabricantes; los esquemas (el pipeline de la CPU, el transistor) están simplificados.</li>
          <li>Los sonidos se generan en el propio navegador, sin archivos de audio.</li>
        </ul>

        <h3 className="mt-5 text-sm font-semibold text-white">Hecho con software libre</h3>
        <ul className="mt-2 space-y-1.5 text-sm">
          {LIBRARIES.map((library) => (
            <li key={library.name} className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span>
                <a href={library.url} target="_blank" rel="noreferrer" className="font-semibold text-white underline-offset-2 hover:underline">
                  {library.name}
                </a>{' '}
                <span className="text-ink-400">· {library.use}</span>
              </span>
              <span className="text-xs text-ink-400">{library.license}</span>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  )
}
