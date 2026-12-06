import type { PcConfig, Step, StepVariant } from '../../types'

interface StepCaptionProps {
  step: Step
  variant: StepVariant
  index: number
  count: number
  config: PcConfig
  sameInBoth: boolean
}

export function StepCaption({ step, variant, index, count, config, sameInBoth }: StepCaptionProps) {
  return (
    <section className="caption" aria-live="polite" aria-atomic="true">
      <p className="caption-kicker">
        Paso {index + 1} de {count}
      </p>
      <h2 className="caption-title">{step.title}</h2>
      <p className="caption-text">{variant.text}</p>
      <div className="caption-why">
        <h3>¿Por qué?</h3>
        <p>{variant.why}</p>
      </div>
      {variant.diff ? (
        <div className="caption-diff">
          <h3>Lo que cambia en el {config.shortName}</h3>
          <p>{variant.diff.text}</p>
        </div>
      ) : (
        sameInBoth && <p className="caption-same">Este paso es igual en los dos PCs.</p>
      )}
    </section>
  )
}
