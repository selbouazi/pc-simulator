import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { pcConfigs } from '../data/pcConfigs'
import { usePlayer } from '../hooks/usePlayer'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { busFrames, frameAt, stepTiming } from '../lib/timeline'
import type { Animation, PartId, PcId } from '../types'
import { Motherboard } from './board/Motherboard'
import { Legend } from './layout/Legend'
import { PcSelector } from './layout/PcSelector'
import { PartInfoDialog } from './panels/PartInfoDialog'
import { PlayerControls } from './player/PlayerControls'
import { SoftwareLayer } from './player/SoftwareLayer'
import { StepCaption } from './player/StepCaption'
import { StepProgress } from './player/StepProgress'

/** Elementos que ya usan las flechas (radios, selectores, campos de texto). */
const usesArrows = (target: EventTarget | null) =>
  target instanceof Element && target.closest('input, select, textarea') !== null

/** Elementos que ya usan la barra espaciadora para activarse. */
const usesSpace = (target: EventTarget | null) =>
  target instanceof Element && target.closest('button, input, select, textarea, a, [role="button"]') !== null

export function AnimationView({ animation }: { animation: Animation }) {
  const [pc, setPc] = useState<PcId>('A')
  const [selectedPart, setSelectedPart] = useState<PartId | null>(null)
  const triggerRef = useRef<Element | null>(null)
  const reducedMotion = useReducedMotion()
  const config = pcConfigs[pc]
  const { steps } = animation

  const timings = useMemo(
    () => steps.map((step) => stepTiming(step, step.variants[pc], reducedMotion)),
    [steps, pc, reducedMotion],
  )
  const durations = useMemo(() => timings.map((timing) => timing.duration), [timings])
  const differs = useMemo(() => steps.map((step) => step.variants.A !== step.variants.B), [steps])

  const player = usePlayer(durations)
  const { restartStep, next, prev, play, pause, running } = player

  const step = steps[player.index]
  const variant = step.variants[pc]
  const frame = frameAt(player.t, timings[player.index], variant.route.length)
  const buses = busFrames(variant, frame)
  const screen = variant.screen === 'window' && frame.travel >= 1 ? 'window' : 'desktop'

  const changePc = (id: PcId) => {
    setPc(id)
    restartStep()
  }

  const selectPart = useCallback((id: PartId, trigger: Element) => {
    triggerRef.current = trigger
    setSelectedPart(id)
  }, [])

  const closePart = useCallback(() => {
    setSelectedPart(null)
    const trigger = triggerRef.current
    if (trigger instanceof SVGElement || trigger instanceof HTMLElement) trigger.focus()
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      if (document.querySelector('dialog[open]')) return
      if (event.key === 'ArrowRight' && !usesArrows(event.target)) next()
      else if (event.key === 'ArrowLeft' && !usesArrows(event.target)) prev()
      else if (event.key === ' ' && !usesSpace(event.target)) {
        event.preventDefault()
        if (running) pause()
        else play()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [next, prev, play, pause, running])

  return (
    <main className="layout" id="contenido">
      <div className="intro">
        <h1>{animation.title}</h1>
        <p>{animation.description}</p>
      </div>

      <div className="stage">
        <div className="stage-main">
          <PcSelector value={pc} onChange={changePc} />
          <div className="board-frame">
            <div className="board-scroll">
              <Motherboard
                config={config}
                variant={variant}
                frame={frame}
                buses={buses}
                reducedMotion={reducedMotion}
                screen={screen}
                pointing={step.id === 'doble-clic'}
                onSelectPart={selectPart}
              />
            </div>
            <Legend pc={pc} />
            <p className="board-hint">
              Pulsa cualquier pieza para ver qué hace.
              <span className="board-hint-mobile"> Desliza el diagrama hacia los lados para verlo entero.</span>
            </p>
          </div>
          <PlayerControls
            index={player.index}
            count={player.count}
            playing={running}
            speed={player.speed}
            onPrev={prev}
            onNext={next}
            onPlay={play}
            onPause={pause}
            onSpeed={player.setSpeed}
          />
          <StepProgress steps={steps} index={player.index} t={player.t} differs={differs} onSelect={player.goTo} />
          <p className="shortcuts">
            Atajos de teclado: <kbd>←</kbd> <kbd>→</kbd> para cambiar de paso y <kbd>Espacio</kbd> para reproducir o
            pausar.
          </p>
        </div>

        <aside className="stage-side">
          <StepCaption
            step={step}
            variant={variant}
            index={player.index}
            count={player.count}
            config={config}
            sameInBoth={!differs[player.index]}
          />
          {step.software && (
            <SoftwareLayer title={step.software.title} layers={step.software.layers} progress={frame.software} />
          )}
        </aside>
      </div>

      <PartInfoDialog partId={selectedPart} onClose={closePart} />
    </main>
  )
}
