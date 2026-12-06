import { SPEEDS, type Speed } from '../../hooks/usePlayer'

interface PlayerControlsProps {
  index: number
  count: number
  playing: boolean
  speed: Speed
  onPrev: () => void
  onNext: () => void
  onPlay: () => void
  onPause: () => void
  onSpeed: (speed: Speed) => void
}

const formatSpeed = (speed: number) => `${speed.toLocaleString('es-ES')}×`

export function PlayerControls({
  index,
  count,
  playing,
  speed,
  onPrev,
  onNext,
  onPlay,
  onPause,
  onSpeed,
}: PlayerControlsProps) {
  return (
    <fieldset className="controls">
      <legend className="visually-hidden">Controles de la animación</legend>
      <button type="button" className="btn" onClick={onPrev} disabled={index === 0}>
        <span aria-hidden="true">←</span> Anterior
      </button>
      {playing ? (
        <button type="button" className="btn btn--primary" onClick={onPause}>
          <span aria-hidden="true">❚❚</span> Pausar
        </button>
      ) : (
        <button type="button" className="btn btn--primary" onClick={onPlay}>
          <span aria-hidden="true">▶</span> Reproducir
        </button>
      )}
      <button type="button" className="btn" onClick={onNext} disabled={index === count - 1}>
        Siguiente <span aria-hidden="true">→</span>
      </button>
      <label className="speed">
        <span>Velocidad</span>
        <select value={speed} onChange={(event) => onSpeed(Number(event.target.value) as Speed)}>
          {SPEEDS.map((value) => (
            <option key={value} value={value}>
              {formatSpeed(value)}
            </option>
          ))}
        </select>
      </label>
    </fieldset>
  )
}
