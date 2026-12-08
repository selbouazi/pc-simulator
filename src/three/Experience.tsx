import { PerformanceMonitor, useProgress } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, Outline, Selection, Vignette } from '@react-three/postprocessing'
import { Suspense, useRef, useState } from 'react'
import { ACESFilmicToneMapping } from 'three'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useAppStore } from '../store/useAppStore'
import { CameraRig } from './CameraRig'
import { IntroAtmosphere } from './pc/IntroAtmosphere'
import { PartLabels } from './pc/PartLabels'
import { PcModel } from './pc/PcModel'
import { Studio } from './Studio'

/** Escala de píxeles para cada calidad. En «auto» se ajusta sola según los fps. */
const DPR_RANGE = { min: 0.75, max: 2 }

export default function Experience() {
  const quality = useAppStore((state) => state.quality)
  const reducedMotion = useReducedMotion()
  const [autoDpr, setAutoDpr] = useState(1.5)

  const dpr = quality === 'alta' ? DPR_RANGE.max : quality === 'baja' ? 1 : autoDpr
  const effects = quality !== 'baja'

  return (
    <div className="fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        className="touch-pan-y"
        dpr={dpr}
        shadows
        gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, powerPreference: 'high-performance' }}
        camera={{ position: [95, 40, 95], fov: 32, near: 0.02, far: 1500 }}
      >
        {quality === 'auto' && (
          <PerformanceMonitor
            bounds={() => [45, 58]}
            flipflops={4}
            onIncline={() => setAutoDpr((value) => Math.min(DPR_RANGE.max, value + 0.25))}
            onDecline={() => setAutoDpr((value) => Math.max(DPR_RANGE.min, value - 0.25))}
            onFallback={() => setAutoDpr(1)}
          />
        )}
        <CameraRig reducedMotion={reducedMotion} />
        <Selection>
          <Suspense fallback={null}>
            <Studio />
            <PcModel />
            <IntroAtmosphere />
            <FirstFrames />
          </Suspense>
          {effects && (
            <EffectComposer multisampling={4} autoClear={false}>
              <Outline blur edgeStrength={4} visibleEdgeColor={0x22d3ee} hiddenEdgeColor={0x0e4f5c} xRay />
              <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.7} />
              <Vignette offset={0.25} darkness={0.6} />
            </EffectComposer>
          )}
        </Selection>
      </Canvas>
      <PartLabels />
      <AssetLoader />
    </div>
  )
}

/** Avisa cuando ya se han pintado unos fotogramas con todo montado (los sombreadores ya están compilados). */
function FirstFrames() {
  const frames = useRef(0)
  useFrame(() => {
    frames.current += 1
    if (frames.current === 4) useAppStore.getState().setReady()
  })
  return null
}

/** Pantalla de carga con el progreso real de los modelos y texturas. */
function AssetLoader() {
  const { active, progress } = useProgress()
  if (!active) return null
  return (
    <output className="absolute inset-0 grid place-items-center bg-ink-950/90">
      <div className="w-64 text-center">
        <p className="mb-3 text-sm text-ink-200">Cargando piezas… {Math.round(progress)} %</p>
        <div className="h-1 overflow-hidden rounded-full bg-ink-700">
          <div className="h-full bg-flow-datos transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </output>
  )
}
