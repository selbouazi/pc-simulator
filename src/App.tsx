import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { SCENE_COUNT } from './data/scenes'
import { useKeyboardNav } from './hooks/useKeyboardNav'
import { useReducedMotion } from './hooks/useReducedMotion'
import { useAppStore } from './store/useAppStore'
import { createScrollTimeline } from './timeline/scrollTimeline'
import { FadeOnSceneChange } from './ui/FadeOnSceneChange'
import { InfoPanel } from './ui/InfoPanel'
import { ProgressBar, SceneNav } from './ui/SceneNav'
import { ScrollHint } from './ui/ScrollHint'
import { TopBar } from './ui/TopBar'
import { Builder } from './ui/builder/Builder'

const Experience = lazy(() => import('./three/Experience'))

/** Altura de scroll de cada escena, en alturas de pantalla. */
const SCREENS_PER_SCENE = 1.4

function supportsWebGL2() {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null
  } catch {
    return false
  }
}

export default function App() {
  const track = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()
  const [webgl2] = useState(supportsWebGL2)
  const builderOpen = useAppStore((state) => state.builderOpen)
  useKeyboardNav(reducedMotion)

  useEffect(() => {
    if (!track.current) return
    return createScrollTimeline(track.current)
  }, [])

  return (
    <>
      <a
        href="#panel"
        className="fixed top-3 left-3 z-50 -translate-y-20 rounded-lg bg-flow-datos px-3 py-2 text-sm font-semibold text-ink-950 focus:translate-y-0"
      >
        Saltar al texto de la escena
      </a>

      {webgl2 ? (
        <Suspense fallback={<LoadingScreen />}>
          <Experience />
        </Suspense>
      ) : (
        <NoWebGL />
      )}

      {/* Con el montador abierto, el recorrido se aparta y el PC ocupa el centro. */}
      {!builderOpen && (
        <>
          <ProgressBar />
          <TopBar />
          <SceneNav />
          <InfoPanel />
          <ScrollHint />
        </>
      )}
      <FadeOnSceneChange />
      <Builder />

      {/* Pista de scroll: su altura define la línea de tiempo global. */}
      <div ref={track} style={{ height: `${SCENE_COUNT * SCREENS_PER_SCENE * 100}vh` }} aria-hidden="true" />
    </>
  )
}

function LoadingScreen() {
  return (
    <output className="fixed inset-0 grid place-items-center bg-ink-950">
      <p className="text-sm text-ink-200">Preparando la escena 3D…</p>
    </output>
  )
}

function NoWebGL() {
  return (
    <div className="fixed inset-0 grid place-items-center bg-ink-950 p-6">
      <div className="max-w-md text-center">
        <h2 className="text-lg font-semibold text-white">Tu navegador no puede mostrar la escena 3D</h2>
        <p className="mt-2 text-sm text-ink-200">
          Esta web necesita WebGL2. Prueba con una versión reciente de Chrome, Edge, Firefox o Safari, o activa la aceleración
          por hardware en los ajustes del navegador. Puedes seguir leyendo los textos de cada escena en el panel.
        </p>
      </div>
    </div>
  )
}
