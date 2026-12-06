import { useCallback, useEffect, useReducer, useRef } from 'react'

export const SPEEDS = [0.5, 1, 1.5, 2] as const
export type Speed = (typeof SPEEDS)[number]

interface PlayerState {
  index: number
  /** Progreso del paso actual, de 0 a 1. */
  t: number
  /** Reproducción continua: al terminar un paso pasa al siguiente. */
  playing: boolean
  /** El tiempo avanza (también al reproducir un único paso). */
  running: boolean
  speed: Speed
}

type Action =
  | { type: 'tick'; dt: number; durations: number[] }
  | { type: 'goTo'; index: number; count: number }
  | { type: 'play'; count: number }
  | { type: 'pause' }
  | { type: 'restartStep' }
  | { type: 'speed'; speed: Speed }

function reducer(state: PlayerState, action: Action): PlayerState {
  switch (action.type) {
    case 'tick': {
      const duration = action.durations[state.index] / state.speed
      const t = state.t + action.dt / duration
      if (t < 1) return { ...state, t }
      const last = action.durations.length - 1
      if (state.playing && state.index < last) return { ...state, index: state.index + 1, t: 0 }
      return { ...state, t: 1, playing: false, running: false }
    }
    case 'goTo': {
      const index = Math.min(Math.max(action.index, 0), action.count - 1)
      return { ...state, index, t: 0, running: true }
    }
    case 'play': {
      const finished = state.index === action.count - 1 && state.t >= 1
      return {
        ...state,
        index: finished ? 0 : state.index,
        t: finished || state.t >= 1 ? 0 : state.t,
        playing: true,
        running: true,
      }
    }
    case 'pause':
      return { ...state, playing: false, running: false }
    case 'restartStep':
      return { ...state, t: 0, running: true }
    case 'speed':
      return { ...state, speed: action.speed }
  }
}

const initialState: PlayerState = { index: 0, t: 0, playing: false, running: false, speed: 1 }

/**
 * Controla la reproducción paso a paso de una animación.
 * `durations` es la duración de cada paso a velocidad 1×, en milisegundos.
 */
export function usePlayer(durations: number[]) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const durationsRef = useRef(durations)
  const count = durations.length

  useEffect(() => {
    durationsRef.current = durations
  }, [durations])

  useEffect(() => {
    if (!state.running) return
    let frame = 0
    let last = performance.now()
    const loop = (now: number) => {
      // Se limita el salto para que volver a una pestaña oculta no se coma un paso entero.
      const dt = Math.min(now - last, 250)
      last = now
      dispatch({ type: 'tick', dt, durations: durationsRef.current })
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [state.running])

  const goTo = useCallback((index: number) => dispatch({ type: 'goTo', index, count }), [count])
  const next = useCallback(() => dispatch({ type: 'goTo', index: state.index + 1, count }), [state.index, count])
  const prev = useCallback(() => dispatch({ type: 'goTo', index: state.index - 1, count }), [state.index, count])
  const play = useCallback(() => dispatch({ type: 'play', count }), [count])
  const pause = useCallback(() => dispatch({ type: 'pause' }), [])
  const restartStep = useCallback(() => dispatch({ type: 'restartStep' }), [])
  const setSpeed = useCallback((speed: Speed) => dispatch({ type: 'speed', speed }), [])

  return { ...state, count, goTo, next, prev, play, pause, restartStep, setSpeed }
}
