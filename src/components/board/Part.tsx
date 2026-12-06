import type { KeyboardEvent, ReactNode } from 'react'
import { parts } from '../../data/parts'
import type { PartId } from '../../types'

export type PartState = 'idle' | 'active' | 'diff' | 'dim'

interface PartProps {
  id: PartId
  state: PartState
  onSelect: (id: PartId, trigger: Element) => void
  children: ReactNode
}

export function Part({ id, state, onSelect, children }: PartProps) {
  const handleKeyDown = (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect(id, event.currentTarget)
    }
  }

  return (
    // En SVG no existe <button>: se usa un grupo con rol de botón y soporte de teclado.
    <g
      className={`part part--${state}`}
      data-part={id}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="button"
      tabIndex={0}
      aria-label={`${parts[id].name}: ver qué hace`}
      onClick={(event) => onSelect(id, event.currentTarget)}
      onKeyDown={handleKeyDown}
    >
      <title>{parts[id].name}</title>
      {children}
    </g>
  )
}
