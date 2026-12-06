import { pcConfigs, pcOrder } from '../../data/pcConfigs'
import type { PcId } from '../../types'

interface PcSelectorProps {
  value: PcId
  onChange: (id: PcId) => void
}

export function PcSelector({ value, onChange }: PcSelectorProps) {
  return (
    <fieldset className="pc-selector">
      <legend>Elige el PC</legend>
      <div className="segmented">
        {pcOrder.map((id) => (
          <label key={id} className={`segmented-option${value === id ? ' is-selected' : ''}`}>
            <input
              type="radio"
              name="pc"
              value={id}
              checked={value === id}
              onChange={() => onChange(id)}
            />
            <span>{pcConfigs[id].shortName}</span>
          </label>
        ))}
      </div>
      <p className="pc-description">{pcConfigs[value].description}</p>
    </fieldset>
  )
}
