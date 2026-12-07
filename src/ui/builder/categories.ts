import { catalog, getCase } from '../../catalog/index.ts'
import type { Build } from '../../catalog/types.ts'

/** Una categoría del catálogo tal como se muestra en el montador. */
export interface Category {
  key: string
  label: string
  /** Se puede elegir más de una pieza (SSD). */
  multiple?: boolean
  /** Opción «ninguna» (gráfica). */
  noneLabel?: string
  items: { id: string; name: string; specs: string }[]
  isSelected: (build: Build, id: string | null) => boolean
  /** Cambios en el montaje al pulsar una pieza. */
  apply: (build: Build, id: string | null) => Partial<Build>
}

const gb = (value: number) => (value >= 1000 ? `${value / 1000} TB` : `${value} GB`)
const BOARD = { 'mini-itx': 'mini-ITX', matx: 'mATX', atx: 'ATX', 'e-atx': 'E-ATX' } as const

export const categories: Category[] = [
  {
    key: 'cpu',
    label: 'CPU',
    items: catalog.cpus.map((cpu) => ({
      id: cpu.id,
      name: cpu.name,
      specs: `${cpu.socket} · ${cpu.cores} núcleos / ${cpu.threads} hilos · ${cpu.tdp} W (hasta ${cpu.maxPower} W) · ${cpu.igpu ? cpu.igpu.name : 'sin gráfica integrada'}`,
    })),
    isSelected: (b, id) => b.cpu === id,
    apply: (_, id) => ({ cpu: id ?? undefined }),
  },
  {
    key: 'motherboard',
    label: 'Placa base',
    items: catalog.motherboards.map((board) => ({
      id: board.id,
      name: board.name,
      specs: `${board.socket} · ${board.chipset} · ${BOARD[board.size]} · ${board.memory} × ${board.ramSlots} · PCIe ${board.pcieGpu}.0 · ${board.m2Slots} M.2 · VRM ${board.vrm.replace('-', ' ')}`,
    })),
    isSelected: (b, id) => b.motherboard === id,
    apply: (_, id) => ({ motherboard: id ?? undefined }),
  },
  {
    key: 'ram',
    label: 'RAM',
    items: catalog.ramKits.map((ram) => ({
      id: ram.id,
      name: ram.name,
      specs: `${ram.type} · ${ram.modules} × ${ram.capacity / ram.modules} GB · ${ram.speed} MT/s CL${ram.cl} · ${ram.profile === 'JEDEC' ? 'sin perfil' : ram.profile}`,
    })),
    isSelected: (b, id) => b.ram === id,
    apply: (_, id) => ({ ram: id ?? undefined }),
  },
  {
    key: 'gpu',
    label: 'Gráfica',
    noneLabel: 'Sin gráfica dedicada (usa la integrada de la CPU)',
    items: catalog.gpus.map((gpu) => ({
      id: gpu.id,
      name: gpu.name,
      specs: `${gpu.vram} GB ${gpu.vramType} · ${gpu.tdp} W · ${
        gpu.power.pin16 ? '16 pines' : gpu.power.pin8 ? `${gpu.power.pin8} × 8 pines` : 'sin cable'
      } · PCIe ${gpu.pcie.gen}.0 x${gpu.pcie.lanes} · ${gpu.length} mm · ${gpu.slots} ranuras`,
    })),
    isSelected: (b, id) => b.gpu === id,
    apply: (_, id) => ({ gpu: id }),
  },
  {
    key: 'ssd',
    label: 'SSD',
    multiple: true,
    items: catalog.ssds.map((ssd) => ({
      id: ssd.id,
      name: `${ssd.name} ${gb(ssd.capacity)}`,
      specs: `${ssd.interface === 'SATA' ? 'SATA III · 2,5"' : `NVMe PCIe ${ssd.pcieGen}.0 x4 · M.2`} · lee ${ssd.read} / escribe ${ssd.write} MB/s`,
    })),
    isSelected: (b, id) => (id ? b.ssds.includes(id) : false),
    apply: (b, id) => {
      if (!id) return {}
      if (!b.ssds.includes(id)) return { ssds: [...b.ssds, id] }
      // Siempre queda al menos un disco con el sistema operativo.
      return b.ssds.length > 1 ? { ssds: b.ssds.filter((item) => item !== id) } : {}
    },
  },
  {
    key: 'psu',
    label: 'Fuente',
    items: catalog.psus.map((psu) => ({
      id: psu.id,
      name: psu.name,
      specs: `${psu.watts} W · 80 PLUS ${psu.certification} (${Math.round(psu.efficiency * 100)} %) · ${psu.size} · ${psu.pin8} × 8 pines${psu.pin16 ? ' + 16 pines' : ''}`,
    })),
    isSelected: (b, id) => b.psu === id,
    apply: (_, id) => ({ psu: id ?? undefined }),
  },
  {
    key: 'cooler',
    label: 'Disipador',
    items: catalog.coolers.map((cooler) => ({
      id: cooler.id,
      name: cooler.name,
      specs: `${cooler.type.replace('-', ' ')} · ${cooler.radiator ? `radiador ${cooler.radiator} mm` : `${cooler.height} mm`} · unos ${cooler.capacity} W · ${cooler.sockets.join(', ')}`,
    })),
    isSelected: (b, id) => b.cooler === id,
    apply: (_, id) => ({ cooler: id ?? undefined }),
  },
  {
    key: 'case',
    label: 'Caja',
    items: catalog.cases.map((pcCase) => ({
      id: pcCase.id,
      name: pcCase.name,
      specs: `${pcCase.type} · hasta ${BOARD[pcCase.maxBoard]} · fuente ${pcCase.psu.join('/')} · gráfica ${pcCase.gpuMaxLength} mm · disipador ${pcCase.coolerMaxHeight} mm`,
    })),
    isSelected: (b, id) => b.pcCase === id,
    // Al cambiar de caja vienen montados sus ventiladores de serie.
    apply: (_, id) => (id ? { pcCase: id, fans: getCase(id).stockFans.map((fan) => ({ ...fan, speed: 60 })) } : {}),
  },
]
