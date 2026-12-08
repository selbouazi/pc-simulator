import { getCase, getCooler, getCpu, getGpu, getMotherboard, getPsu, getRam, getSsd } from '../../catalog/index.ts'
import { severityOrder, type Issue, type Severity } from '../../catalog/compat.ts'
import type { Build, VrmTier } from '../../catalog/types.ts'
import type { PartId } from '../../data/parts'
import { categories, type Category } from './categories'

/** Una cifra que se compara entre las piezas de un paso, con una barra relativa a la mejor del catálogo. */
export interface Metric {
  label: string
  unit: string
  /** «coste» pinta la barra en ámbar: más no es mejor (consumo, tamaño). */
  tone?: 'coste'
  value: (id: string) => number
  format?: (value: number) => string
}

/** Un paso del montador: la pieza que se elige, dónde mira la cámara y qué se compara. */
export interface Step {
  key: string
  label: string
  /** Pieza del modelo 3D que se señala en este paso (la caja no tiene). */
  part: PartId | null
  /** Qué mirar al elegir, en una frase. */
  hint: string
  category?: Category
  metrics: Metric[]
}

const VRM_LEVEL: Record<VrmTier, number> = { basica: 1, media: 2, 'media-alta': 3, alta: 4 }
const VRM_NAME = ['', 'básica', 'media', 'media-alta', 'alta']
const category = (key: string) => categories.find((item) => item.key === key)

export const steps: Step[] = [
  {
    key: 'cpu',
    label: 'CPU',
    part: 'cpu',
    hint: 'Elige primero el procesador: su zócalo decide qué placas sirven y su consumo, qué disipador hace falta.',
    category: category('cpu'),
    metrics: [
      { label: 'Núcleos', unit: '', value: (id) => getCpu(id).cores },
      { label: 'Caché L3', unit: 'MB', value: (id) => getCpu(id).l3 },
      { label: 'Consumo máx.', unit: 'W', tone: 'coste', value: (id) => getCpu(id).maxPower },
    ],
  },
  {
    key: 'motherboard',
    label: 'Placa base',
    part: 'placa',
    hint: 'Tiene que llevar el mismo zócalo que la CPU y el mismo tipo de RAM; los VRM alimentan a la CPU.',
    category: category('motherboard'),
    metrics: [
      { label: 'VRM', unit: '', value: (id) => VRM_LEVEL[getMotherboard(id).vrm], format: (v) => VRM_NAME[v] },
      { label: 'Ranuras M.2', unit: '', value: (id) => getMotherboard(id).m2Slots },
      { label: 'RAM máx.', unit: 'MT/s', value: (id) => getMotherboard(id).maxMemorySpeed },
    ],
  },
  {
    key: 'ram',
    label: 'RAM',
    part: 'ram',
    hint: 'Dos módulos trabajan en doble canal. Si no activas el perfil XMP/EXPO, va a la velocidad oficial de la CPU.',
    category: category('ram'),
    metrics: [
      { label: 'Capacidad', unit: 'GB', value: (id) => getRam(id).capacity },
      { label: 'Velocidad', unit: 'MT/s', value: (id) => getRam(id).speed },
    ],
  },
  {
    key: 'cooler',
    label: 'Disipador',
    part: 'disipador',
    hint: 'Tiene que sacar el calor que da la CPU a tope, y caber en la caja sin chocar con la RAM.',
    category: category('cooler'),
    metrics: [
      { label: 'Calor que saca', unit: 'W', value: (id) => getCooler(id).capacity },
      { label: 'Altura', unit: 'mm', tone: 'coste', value: (id) => getCooler(id).height ?? 55 },
    ],
  },
  {
    key: 'ssd',
    label: 'SSD',
    part: 'ssd',
    hint: 'Puedes poner varios. Los NVMe van en las ranuras M.2 de la placa; los SATA, por cable.',
    category: category('ssd'),
    metrics: [
      { label: 'Lectura', unit: 'MB/s', value: (id) => getSsd(id).read },
      { label: 'Capacidad', unit: 'GB', value: (id) => getSsd(id).capacity },
    ],
  },
  {
    key: 'gpu',
    label: 'Gráfica',
    part: 'gpu',
    hint: 'Sin gráfica dedicada, la imagen sale de la integrada de la CPU. Mira su largo, su grosor y sus conectores.',
    category: category('gpu'),
    metrics: [
      { label: 'VRAM', unit: 'GB', value: (id) => getGpu(id).vram },
      { label: 'Consumo', unit: 'W', tone: 'coste', value: (id) => getGpu(id).tdp },
      { label: 'Largo', unit: 'mm', tone: 'coste', value: (id) => getGpu(id).length },
    ],
  },
  {
    key: 'psu',
    label: 'Fuente',
    part: 'fuente',
    hint: 'Necesita potencia de sobra para todo lo demás y los conectores que pide la gráfica.',
    category: category('psu'),
    metrics: [
      { label: 'Potencia', unit: 'W', value: (id) => getPsu(id).watts },
      { label: 'Eficiencia', unit: '%', value: (id) => Math.round(getPsu(id).efficiency * 100) },
    ],
  },
  {
    key: 'case',
    label: 'Caja',
    part: null,
    hint: 'Todo tiene que caber dentro: el tamaño de la placa, el largo de la gráfica y la altura del disipador.',
    category: category('case'),
    metrics: [
      { label: 'Gráfica máx.', unit: 'mm', value: (id) => getCase(id).gpuMaxLength },
      { label: 'Disipador máx.', unit: 'mm', value: (id) => getCase(id).coolerMaxHeight },
    ],
  },
  {
    key: 'fans',
    label: 'Ventiladores',
    part: 'ventiladores',
    hint: 'Unos meten aire fresco por delante y otros sacan el caliente por detrás y por arriba.',
    metrics: [],
  },
]

/** Mayor valor de cada cifra en todo el catálogo, para que las barras se puedan comparar. */
export function metricMax(step: Step, metric: Metric) {
  const ids = step.category?.items.map((item) => item.id) ?? []
  return Math.max(1, ...ids.map((id) => metric.value(id)))
}

/** A qué pasos afecta cada regla de compatibilidad (para pintar el semáforo de cada paso). */
const RULE_STEPS: Record<string, string[]> = {
  socket: ['cpu', 'motherboard'],
  bios: ['motherboard', 'cpu'],
  vrm: ['motherboard'],
  'tipo-ram': ['ram', 'motherboard'],
  'ranuras-ram': ['ram'],
  'capacidad-ram': ['ram'],
  'velocidad-ram': ['ram'],
  'canal-simple': ['ram'],
  'altura-ram': ['ram', 'cooler'],
  'formato-placa': ['motherboard', 'case'],
  'formato-fuente': ['psu', 'case'],
  'longitud-grafica': ['gpu', 'case'],
  'grosor-grafica': ['gpu', 'case'],
  'socket-disipador': ['cooler'],
  'altura-disipador': ['cooler', 'case'],
  radiador: ['cooler', 'case'],
  'capacidad-disipador': ['cooler'],
  'ranuras-m2': ['ssd'],
  'puertos-sata': ['ssd'],
  'pcie-ssd': ['ssd'],
  'conectores-grafica': ['psu', 'gpu'],
  'sin-video': ['gpu', 'cpu'],
  'grafica-integrada': ['gpu'],
  'pcie-grafica': ['gpu'],
  'grafica-gruesa': ['gpu'],
  'potencia-fuente': ['psu'],
  'margen-fuente': ['psu'],
  'fuente-recomendada': ['psu'],
  'huecos-ventiladores': ['fans'],
  'flujo-aire': ['fans'],
}

/** El peor problema que toca a un paso, o «ok». */
export function stepVerdict(issues: Issue[], key: string): Severity | 'ok' {
  const mine = issues.filter((issue) => RULE_STEPS[issue.rule]?.includes(key))
  return severityOrder.find((severity) => mine.some((issue) => issue.severity === severity)) ?? 'ok'
}

/** Nombre corto de lo elegido en un paso, para la lista de pasos. */
export function stepChoice(build: Build, key: string): string {
  switch (key) {
    case 'cpu':
      return getCpu(build.cpu).name
    case 'motherboard':
      return getMotherboard(build.motherboard).name
    case 'ram':
      return getRam(build.ram).name
    case 'cooler':
      return getCooler(build.cooler).name
    case 'ssd':
      return build.ssds.map((id) => getSsd(id).name).join(' + ')
    case 'gpu':
      return build.gpu ? getGpu(build.gpu).name : 'Integrada de la CPU'
    case 'psu':
      return getPsu(build.psu).name
    case 'case':
      return getCase(build.pcCase).name
    case 'fans':
      return `${build.fans.length} ventiladores`
    default:
      return ''
  }
}

/** Anchos de los paneles del montador en escritorio (px): la cámara se descentra para que el PC quede en el hueco. */
export const BUILDER_LAYOUT = { left: 256, right: 432, top: 64, bottom: 76, breakpoint: 1024 }
