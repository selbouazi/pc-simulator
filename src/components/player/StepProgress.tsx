import type { Step } from '../../types'

interface StepProgressProps {
  steps: Step[]
  index: number
  t: number
  /** Pasos en los que el recorrido cambia según el PC elegido. */
  differs: boolean[]
  onSelect: (index: number) => void
}

export function StepProgress({ steps, index, t, differs, onSelect }: StepProgressProps) {
  return (
    <nav className="progress" aria-label="Pasos de la animación">
      <ol>
        {steps.map((step, i) => {
          const fill = i < index ? 1 : i === index ? t : 0
          return (
            <li key={step.id}>
              <button
                type="button"
                className={`progress-step${i === index ? ' is-current' : ''}${differs[i] ? ' is-diff' : ''}`}
                aria-current={i === index ? 'step' : undefined}
                onClick={() => onSelect(i)}
              >
                <span className="progress-bar" aria-hidden="true">
                  <span className="progress-fill" style={{ transform: `scaleX(${fill})` }} />
                </span>
                <span className="progress-num">{i + 1}</span>
                <span className="progress-label">
                  {step.shortTitle}
                  {differs[i] && <span className="visually-hidden"> (cambia según el PC)</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
