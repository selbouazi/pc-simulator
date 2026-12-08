/**
 * Fichas de las piezas del catálogo. Las cifras son orientativas (modelos reales, números redondeados):
 * sirven para que la simulación sea coherente, no para comprar.
 */

export type Socket = 'AM4' | 'AM5' | 'LGA1700' | 'LGA1851'
export type MemoryType = 'DDR4' | 'DDR5'
export type BoardSize = 'mini-itx' | 'matx' | 'atx' | 'e-atx'
export type PsuSize = 'ATX' | 'SFX'
export type PcieGen = 3 | 4 | 5

/** Familia de la CPU: decide si la placa necesita una BIOS actualizada para reconocerla. */
export type CpuFamily = 'intel-12' | 'intel-13' | 'intel-14' | 'core-ultra-200' | 'ryzen-5000' | 'ryzen-7000' | 'ryzen-9000'

export interface Cpu {
  id: string
  name: string
  brand: 'Intel' | 'AMD'
  family: CpuFamily
  socket: Socket
  cores: number
  threads: number
  /** Núcleos de rendimiento (P) en las híbridas sin Hyper-Threading; el resto son de eficiencia (E). */
  pCores?: number
  /** Potencia nominal de diseño (W). */
  tdp: number
  /** Consumo sostenido en carga máxima (PL2 en Intel, PPT en AMD), en W. */
  maxPower: number
  igpu: { name: string; tier: 'basica' | 'media' } | null
  memory: MemoryType[]
  /** Velocidad oficial de la memoria sin perfiles de overclock (MT/s). */
  memorySpeed: Partial<Record<MemoryType, number>>
  /** Caché L3 en MB. */
  l3: number
  notes?: string
}

export type VrmTier = 'basica' | 'media' | 'media-alta' | 'alta'

export interface Motherboard {
  id: string
  name: string
  socket: Socket
  chipset: string
  size: BoardSize
  memory: MemoryType
  ramSlots: number
  /** Memoria máxima admitida (GB). */
  maxMemory: number
  /** Velocidad máxima de memoria con XMP/EXPO (MT/s). */
  maxMemorySpeed: number
  pcieGpu: PcieGen
  m2Slots: number
  /** Versión de PCIe de la mejor ranura M.2. */
  m2Gen: PcieGen
  sataPorts: number
  vrm: VrmTier
  /** Familias de CPU que solo arrancan con una BIOS actualizada. */
  biosUpdateFor: CpuFamily[]
  notes?: string
}

export interface RamKit {
  id: string
  name: string
  type: MemoryType
  capacity: number
  modules: number
  speed: number
  cl: number
  profile: 'JEDEC' | 'XMP' | 'XMP/EXPO'
  /** Altura del módulo (mm): los más altos chocan con algunos disipadores de doble torre. */
  height: number
}

export interface Gpu {
  id: string
  name: string
  brand: 'NVIDIA' | 'AMD' | 'Intel'
  vram: number
  vramType: string
  tdp: number
  /** Conectores de alimentación que pide. Sin ninguno, solo usa los 75 W de la ranura. */
  power: { pin8: number; pin16: boolean }
  /** Conectores de 8 pines que necesita el adaptador a 16 pines que trae la tarjeta. */
  adapterPin8?: number
  pcie: { gen: PcieGen; lanes: 4 | 8 | 16 }
  length: number
  /** Grosor en ranuras de expansión. */
  slots: number
  recommendedPsu: number
}

export interface Ssd {
  id: string
  name: string
  capacity: number
  interface: 'SATA' | 'NVMe'
  pcieGen?: PcieGen
  form: '2.5' | 'M.2'
  read: number
  write: number
  /** Viene con disipador propio (si no lo tiene y lo necesita, baja la velocidad al calentarse). */
  heatsink?: boolean
}

export type Certification = 'White' | 'Bronze' | 'Gold' | 'Platinum' | 'Titanium'

export interface Psu {
  id: string
  name: string
  watts: number
  certification: Certification
  /** Eficiencia al 50 % de carga (norma de 115 V). */
  efficiency: number
  pin8: number
  /** Conector de 16 pines (12VHPWR / 12V-2x6) nativo. */
  pin16: boolean
  size: PsuSize
  modular: boolean
}

export type CoolerType = 'bajo-perfil' | 'torre' | 'doble-torre' | 'liquida'

export interface Cooler {
  id: string
  name: string
  type: CoolerType
  fans: { size: number; count: number }[]
  /** Altura (mm) en los de aire. */
  height?: number
  /** Tamaño del radiador (mm) en los líquidos. */
  radiator?: number
  /** Calor que puede sacar de forma sostenida (W). Orientativo, para comparar. */
  capacity: number
  sockets: Socket[]
  /** Altura máxima de RAM que no choca con el disipador (mm). */
  ramClearance?: number
}

export interface Fan {
  id: string
  name: string
  size: number
  rpm: number
  cfm: number
  /** Ventilador que solo viene de serie con esa caja (no se vende suelto en el montador). */
  caseId?: string
}

export type FanPosition = 'frontal' | 'techo' | 'trasera' | 'inferior' | 'lateral'

export interface CaseSlot {
  position: FanPosition
  /** Tamaños de ventilador que admite (mm). */
  sizes: number[]
  count: number
}

export interface PcCase {
  id: string
  name: string
  type: string
  /** Medidas exteriores (mm). */
  dimensions: { width: number; height: number; depth: number }
  maxBoard: BoardSize
  psu: PsuSize[]
  gpuMaxLength: number
  coolerMaxHeight: number
  /** Radiador más grande que admite (mm); 0 si no admite. */
  radiatorMax: number
  expansionSlots: number
  front: 'malla' | 'cerrado'
  /** Ventiladores que trae montados de fábrica (se ponen solos al elegir la caja). */
  stockFans: { fan: string; position: FanPosition; direction: FanDirection }[]
  fanSlots: CaseSlot[]
}

export type FanDirection = 'entrada' | 'salida'

/** Un ventilador colocado en la caja. */
export interface FanMount {
  fan: string
  position: FanPosition
  direction: FanDirection
  /** De 0 a 100. */
  speed: number
}

/** Un PC montado: los identificadores de las piezas elegidas. */
export interface Build {
  cpu: string
  motherboard: string
  ram: string
  /** Sin gráfica dedicada, el PC usa la integrada de la CPU (si la tiene). */
  gpu: string | null
  ssds: string[]
  psu: string
  cooler: string
  pcCase: string
  fans: FanMount[]
  /** Perfil XMP/EXPO activado en la BIOS. */
  memoryProfile: boolean
  /** BIOS actualizada a la última versión. */
  biosUpdated: boolean
}
