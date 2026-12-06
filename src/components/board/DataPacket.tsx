import { useLayoutEffect, useRef } from 'react'

interface DataPacketProps {
  d: string
  progress: number
  reverse: boolean
  label: string
  isDiff: boolean
}

const CHAR_WIDTH = 7.2

export function DataPacket({ d, progress, reverse, label, isDiff }: DataPacketProps) {
  const pathRef = useRef<SVGPathElement>(null)
  const groupRef = useRef<SVGGElement>(null)

  useLayoutEffect(() => {
    const path = pathRef.current
    const group = groupRef.current
    if (!path || !group) return
    const length = path.getTotalLength()
    const at = (reverse ? 1 - progress : progress) * length
    const point = path.getPointAtLength(at)
    group.setAttribute('transform', `translate(${point.x} ${point.y})`)
  }, [progress, reverse])

  const width = label.length * CHAR_WIDTH + 16

  return (
    <g aria-hidden="true" className={`packet${isDiff ? ' packet--diff' : ''}`}>
      <path ref={pathRef} d={d} fill="none" stroke="none" />
      <g ref={groupRef}>
        <circle className="packet-halo" r={13} />
        <circle className="packet-dot" r={6.5} />
        <g transform="translate(0 -30)">
          <rect className="packet-tag" x={-width / 2} y={-11} width={width} height={22} rx={11} />
          <text className="packet-text" textAnchor="middle" dominantBaseline="central">
            {label}
          </text>
        </g>
      </g>
    </g>
  )
}
