import type { SoftwareLayer as Layer } from '../../types'

interface SoftwareLayerProps {
  title: string
  layers: Layer[]
  /** Progreso del viaje, de 0 a 1: decide qué capas están ya activas. */
  progress: number
}

export function SoftwareLayer({ title, layers, progress }: SoftwareLayerProps) {
  const reached = progress >= 1 ? layers.length : Math.floor(progress * layers.length) + 1

  return (
    <section className="software" aria-labelledby="software-title">
      <h3 id="software-title">{title}</h3>
      <ol className="software-stack">
        {layers.map((layer, i) => {
          const state = i < reached - 1 || progress >= 1 ? 'done' : i === reached - 1 ? 'active' : 'pending'
          return (
            <li key={layer.label} className={`software-layer software-layer--${state}`}>
              <strong>{layer.label}</strong>
              <span>{layer.detail}</span>
            </li>
          )
        })}
        <li className={`software-layer software-layer--hardware${progress >= 1 ? ' software-layer--active' : ''}`}>
          <strong>Hardware</strong>
          <span>Las piezas de la placa ejecutan la orden.</span>
        </li>
      </ol>
    </section>
  )
}
