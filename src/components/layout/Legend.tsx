import type { PcId } from '../../types'

export function Legend({ pc }: { pc: PcId }) {
  return (
    <ul className="legend" aria-label="Leyenda del diagrama">
      <li>
        <span className="legend-swatch legend-swatch--data" aria-hidden="true" />
        Datos en movimiento
      </li>
      <li>
        <span className="legend-swatch legend-swatch--diff" aria-hidden="true" />
        Lo que cambia entre PCs
      </li>
      <li>
        <span className="legend-swatch legend-swatch--power" aria-hidden="true" />
        Alimentación
      </li>
      {pc === 'A' && (
        <li>
          <span className="legend-swatch legend-swatch--shared" aria-hidden="true" />
          RAM reservada para vídeo
        </li>
      )}
    </ul>
  )
}
