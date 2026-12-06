import type { BusFrame } from '../../lib/timeline'

interface BusLineProps {
  d: string
  frame?: BusFrame
  isDiff: boolean
}

export function BusLine({ d, frame, isDiff }: BusLineProps) {
  const status = frame?.status ?? 'idle'
  const fill = frame?.fill ?? 0
  // Con un patrón "1 1" sobre pathLength=1, el desplazamiento decide qué tramo se ve iluminado.
  const offset = frame?.reverse ? -(1 - fill) : 1 - fill

  return (
    <g className={`bus bus--${status}${isDiff ? ' bus--diff' : ''}`} aria-hidden="true">
      <path className="bus-base" d={d} />
      {fill > 0 && (
        <path className="bus-fill" d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={offset} />
      )}
    </g>
  )
}
