import type { BusFrame, Frame } from '../../lib/timeline'
import type { BusId, PartId, PcConfig, StepVariant } from '../../types'
import { BusLine } from './BusLine'
import { DataPacket } from './DataPacket'
import { busPaths, powerPaths, VIEWBOX } from './geometry'
import { Monitor } from './Monitor'
import { Part, type PartState } from './Part'

interface MotherboardProps {
  config: PcConfig
  variant: StepVariant
  frame: Frame
  buses: Partial<Record<BusId, BusFrame>>
  reducedMotion: boolean
  screen: 'desktop' | 'window'
  pointing: boolean
  onSelectPart: (id: PartId, trigger: Element) => void
}

const CORES = [0, 1, 2, 3]

export function Motherboard({
  config,
  variant,
  frame,
  buses,
  reducedMotion,
  screen,
  pointing,
  onSelectPart,
}: MotherboardProps) {
  const has = (id: PartId) => config.parts.includes(id)
  const isA = config.id === 'A'

  const stateOf = (id: PartId): PartState => {
    if (variant.diff?.parts.includes(id)) return 'diff'
    if (variant.highlight.includes(id)) return 'active'
    return 'dim'
  }

  const part = (id: PartId) => ({ id, state: stateOf(id), onSelect: onSelectPart })

  const segment = variant.route[frame.segment]
  const showPacket = !reducedMotion && segment !== undefined

  return (
    <svg
      className="board"
      viewBox={`0 0 ${VIEWBOX.width} ${VIEWBOX.height}`}
      aria-label={`Diagrama de la placa base del ${config.name}. Cada pieza es un botón que abre su explicación.`}
    >
      <defs>
        <pattern id="pcs-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" className="hatch-bg" />
          <line x1="0" y1="0" x2="0" y2="6" className="hatch-line" />
        </pattern>
      </defs>

      {/* Placa base */}
      <rect className="board-pcb" x={220} y={15} width={660} height={630} rx={14} />
      <text className="board-caption" x={300} y={630}>
        Placa base
      </text>

      {/* Alimentación */}
      <g className="power" aria-hidden="true">
        <path d={powerPaths.board} />
        <path d={powerPaths.cpu} />
        {has('gpu') && <path className={variant.diff?.parts.includes('psu') ? 'power--diff' : ''} d={powerPaths.gpu} />}
        <rect className="power-connector" x={862} y={465} width={18} height={30} rx={2} />
      </g>

      <Part {...part('mouse')}>
        <rect className="part-shape" x={55} y={548} width={50} height={74} rx={24} />
        <path className="part-detail" d="M 80 548 V 576 M 55 576 H 105" />
        <text className="part-label" x={80} y={642} textAnchor="middle">
          Ratón
        </text>
      </Part>

      <Monitor {...part('monitor')} screen={screen} pointing={pointing} />

      <Part {...part('ports')}>
        <rect className="part-shape" x={230} y={30} width={50} height={600} rx={6} />
        <g className={isA ? '' : 'port--unused'}>
          <rect className="port" x={238} y={85} width={34} height={30} rx={3} />
          <text className="port-label" x={255} y={104} textAnchor="middle">
            HDMI
          </text>
        </g>
        <rect className="port" x={238} y={565} width={34} height={30} rx={3} />
        <text className="port-label" x={255} y={584} textAnchor="middle">
          USB
        </text>
        <text className="part-label part-label--vertical" transform="translate(259 330) rotate(-90)" textAnchor="middle">
          Puertos traseros
        </text>
      </Part>

      <Part {...part('cpu')}>
        <rect className="part-shape part-shape--chip" x={390} y={50} width={260} height={250} rx={10} />
        <text className="part-title" x={404} y={70}>
          CPU
        </text>
        {!has('igpu') && (
          <text className="part-note" x={520} y={265} textAnchor="middle">
            Sin gráfica integrada
          </text>
        )}
      </Part>

      <Part {...part('cores')}>
        {CORES.map((i) => (
          <g key={i}>
            <rect className="part-shape" x={405 + i * 58} y={78} width={50} height={56} rx={5} />
            <text className="part-label part-label--small" x={430 + i * 58} y={111} textAnchor="middle">
              N{i + 1}
            </text>
          </g>
        ))}
      </Part>

      <Part {...part('cacheL1')}>
        <rect className="part-shape" x={405} y={144} width={230} height={18} rx={3} />
        <text className="part-label part-label--small" x={415} y={157}>
          L1 · una por núcleo
        </text>
      </Part>

      <Part {...part('cacheL2')}>
        <rect className="part-shape" x={405} y={170} width={230} height={18} rx={3} />
        <text className="part-label part-label--small" x={415} y={183}>
          L2 · una por núcleo
        </text>
      </Part>

      <Part {...part('cacheL3')}>
        <rect className="part-shape" x={405} y={196} width={230} height={24} rx={3} />
        <text className="part-label part-label--small" x={415} y={212}>
          L3 · compartida
        </text>
      </Part>

      {has('igpu') && (
        <Part {...part('igpu')}>
          <rect className="part-shape" x={405} y={232} width={230} height={56} rx={5} />
          <text className="part-label" x={520} y={265} textAnchor="middle">
            iGPU · gráfica integrada
          </text>
        </Part>
      )}

      <Part {...part('ram')}>
        <rect className="part-shape part-shape--area" x={700} y={40} width={120} height={240} rx={6} />
        {[712, 768].map((x) => (
          <g key={x}>
            <rect className="dimm" x={x} y={48} width={40} height={224} rx={3} />
            {[60, 110, 160].map((y) => (
              <rect key={y} className="dimm-chip" x={x + 8} y={y} width={24} height={36} rx={2} />
            ))}
            {isA && <rect className="shared-video" x={x} y={238} width={40} height={34} rx={3} fill="url(#pcs-hatch)" />}
          </g>
        ))}
        <text className="part-label" x={760} y={298} textAnchor="middle">
          RAM
        </text>
      </Part>

      <Part {...part('ssd')}>
        <rect className="part-shape" x={420} y={350} width={200} height={40} rx={4} />
        <rect className="part-detail-fill" x={432} y={358} width={42} height={24} rx={2} />
        <rect className="part-detail-fill" x={484} y={358} width={42} height={24} rx={2} />
        <text className="part-label" x={575} y={375} textAnchor="middle">
          SSD NVMe
        </text>
      </Part>

      <Part {...part('pcie')}>
        <rect className="part-shape part-shape--slot" x={320} y={522} width={470} height={12} rx={3} />
        <text className="part-label part-label--small" x={330} y={553}>
          {has('gpu') ? 'Ranura PCIe x16' : 'Ranura PCIe x16 · libre'}
        </text>
      </Part>

      {has('gpu') && (
        <Part {...part('gpu')}>
          <rect className="part-shape part-shape--card" x={310} y={405} width={490} height={110} rx={8} />
          <rect className="gpu-edge" x={330} y={515} width={440} height={7} />
          <rect className="power-connector" x={770} y={398} width={22} height={12} rx={2} />
          <rect className="gpu-die" x={520} y={425} width={80} height={70} rx={4} />
          <text className="part-label part-label--on-dark" x={560} y={465} textAnchor="middle">
            GPU
          </text>
          <text className="part-label part-label--small part-label--on-dark" x={324} y={428}>
            GPU dedicada
          </text>
          <rect className="part-shape part-shape--bracket" x={236} y={425} width={38} height={85} rx={3} />
          <rect className="port" x={242} y={437} width={26} height={14} rx={2} />
          <rect className="port" x={242} y={460} width={26} height={14} rx={2} />
          <text className="port-label" x={255} y={494} textAnchor="middle">
            DP
          </text>
        </Part>
      )}

      {has('vram') && (
        <Part {...part('vram')}>
          {[
            [462, 428],
            [462, 468],
            [606, 428],
            [606, 468],
          ].map(([x, y]) => (
            <rect key={`${x}-${y}`} className="part-shape part-shape--vram" x={x} y={y} width={34} height={24} rx={2} />
          ))}
          <text className="part-label part-label--small part-label--on-dark" x={672} y={465}>
            VRAM
          </text>
        </Part>
      )}

      <Part {...part('chipset')}>
        <rect className="part-shape part-shape--chip" x={680} y={555} width={140} height={60} rx={6} />
        <text className="part-label" x={750} y={590} textAnchor="middle">
          Chipset
        </text>
      </Part>

      <Part {...part('psu')}>
        <rect className="part-shape" x={900} y={380} width={90} height={240} rx={8} />
        {[430, 445, 460].map((y) => (
          <line key={y} className="part-detail" x1={915} y1={y} x2={975} y2={y} />
        ))}
        <text className="part-label part-label--small" x={945} y={540} textAnchor="middle">
          Fuente de
        </text>
        <text className="part-label part-label--small" x={945} y={556} textAnchor="middle">
          alimentación
        </text>
      </Part>

      {/* Buses de datos */}
      <g className="buses">
        {config.buses.map((id) => (
          <BusLine key={id} d={busPaths[id]} frame={buses[id]} isDiff={variant.diff?.buses.includes(id) ?? false} />
        ))}
      </g>

      {showPacket && (
        <DataPacket
          key={frame.segment}
          d={busPaths[segment.bus]}
          progress={frame.local}
          reverse={segment.reverse ?? false}
          label={segment.label}
          isDiff={variant.diff?.buses.includes(segment.bus) ?? false}
        />
      )}
    </svg>
  )
}
