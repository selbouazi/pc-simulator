import { useEffect } from 'react'
import { scenes } from '../data/scenes'
import { useAppStore } from '../store/useAppStore'
import { POST_STEPS, postClock } from '../three/pc/bootSequence'
import { programClock } from '../three/pc/programSequence'
import { airflow } from '../three/pc/thermal'
import { gateOn } from '../three/pc/transistorDiagram'
import { simClock } from '../three/simClock'
import { crossed, createAudio, playDoubleClick, playPostBeep, playSwitch, playTick, setFan, type Audio } from './sound'

const sceneIndex = (id: string) => scenes.findIndex((scene) => scene.id === id)
const SCENE = { energia: sceneIndex('energia'), post: sceneIndex('post'), programa: sceneIndex('abrir-programa'), transistor: sceneIndex('transistor') }

/** El contexto de audio se crea la primera vez que se activa el sonido (los navegadores lo exigen tras un clic). */
let audio: Audio | null = null

/**
 * Sonido de la web: solo suena si el visitante lo activa. Escucha el recorrido y los relojes de cada escena
 * para sonar al compás de lo que se ve.
 */
export function SoundEngine() {
  const sound = useAppStore((state) => state.sound)

  useEffect(() => {
    if (!sound) {
      void audio?.ctx.suspend()
      return
    }
    audio ??= createAudio()
    const a = audio
    void a.ctx.resume()

    let scene = useAppStore.getState().sceneIndex
    let post = postClock(simClock.time)
    let program = programClock(simClock.time)
    let gate = gateOn(simClock.time)
    let frame = 0
    let ticks = 0

    const loop = () => {
      const { sceneIndex: index, paused, faultDemo } = useAppStore.getState()
      const time = simClock.time
      if (index !== scene) {
        playTick(a)
        scene = index
      }
      const nextPost = postClock(time)
      const nextProgram = programClock(time)
      const nextGate = gateOn(time)
      if (!paused) {
        if (index === SCENE.post && !faultDemo && crossed(post, nextPost, POST_STEPS.grafica[1])) playPostBeep(a)
        if (index === SCENE.programa && crossed(program, nextProgram, 0.15)) playDoubleClick(a)
        if (index === SCENE.transistor && nextGate !== gate) playSwitch(a, nextGate)
      }
      post = nextPost
      program = nextProgram
      gate = nextGate
      // El PC está encendido desde la escena de la energía: se oyen sus ventiladores.
      // (no hace falta reprogramar la rampa en cada fotograma)
      if (ticks++ % 10 === 0) setFan(a, airflow.boost, index >= SCENE.energia && !paused)
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)

    // Con la pestaña oculta no suena nada.
    const onVisibility = () => void (document.hidden ? a.ctx.suspend() : a.ctx.resume())
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', onVisibility)
      setFan(a, 0, false)
    }
  }, [sound])

  return null
}
