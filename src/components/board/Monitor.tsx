import type { PartId } from '../../types'
import { Part, type PartState } from './Part'

interface MonitorProps {
  id: PartId
  state: PartState
  onSelect: (id: PartId, trigger: Element) => void
  screen: 'desktop' | 'window'
  pointing: boolean
}

export function Monitor({ screen, pointing, ...part }: MonitorProps) {
  return (
    <Part {...part}>
      <rect className="part-shape" x={15} y={40} width={163} height={120} rx={6} />
      <rect className="screen" x={23} y={48} width={147} height={104} rx={3} />
      <rect className="monitor-stand" x={86} y={160} width={20} height={18} />
      <rect className="monitor-stand" x={60} y={178} width={72} height={6} rx={3} />

      <g className={pointing ? 'desktop-icon desktop-icon--pulse' : 'desktop-icon'}>
        <rect x={32} y={58} width={20} height={20} rx={4} />
        <text x={42} y={90} textAnchor="middle">
          App
        </text>
      </g>
      {pointing && <path className="cursor" d="M 46 70 l 0 14 l 4 -4 l 3 6 l 2 -1 l -3 -6 l 5 0 z" />}

      {screen === 'window' && (
        <g className="app-window">
          <rect x={64} y={58} width={98} height={84} rx={3} />
          <rect className="app-window-bar" x={64} y={58} width={98} height={12} rx={3} />
          <rect className="app-window-line" x={72} y={80} width={60} height={5} rx={2} />
          <rect className="app-window-line" x={72} y={92} width={78} height={5} rx={2} />
          <rect className="app-window-line" x={72} y={104} width={50} height={5} rx={2} />
        </g>
      )}

      <text className="part-label" x={96} y={205} textAnchor="middle">
        Monitor
      </text>
    </Part>
  )
}
