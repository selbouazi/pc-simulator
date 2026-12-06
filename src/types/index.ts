export type PcId = 'A' | 'B'

export type PartId =
  | 'mouse'
  | 'ports'
  | 'chipset'
  | 'cpu'
  | 'cores'
  | 'cacheL1'
  | 'cacheL2'
  | 'cacheL3'
  | 'igpu'
  | 'ram'
  | 'ssd'
  | 'pcie'
  | 'gpu'
  | 'vram'
  | 'psu'
  | 'monitor'

export type BusId =
  | 'mouseUsb'
  | 'usbChipset'
  | 'chipsetCpu'
  | 'nvme'
  | 'memory'
  | 'l3l2'
  | 'l2l1'
  | 'l1core'
  | 'cpuIgpu'
  | 'igpuRam'
  | 'igpuOut'
  | 'cableA'
  | 'pcie'
  | 'gpuVram'
  | 'gpuOut'
  | 'cableB'

export interface PartInfo {
  name: string
  summary: string
  details: string[]
  fact?: string
}

export interface BusInfo {
  name: string
  description: string
}

export interface PcConfig {
  id: PcId
  name: string
  shortName: string
  description: string
  parts: PartId[]
  buses: BusId[]
}

export interface RouteSegment {
  bus: BusId
  /** Recorre el bus en sentido contrario al de su trazado. */
  reverse?: boolean
  /** Nombre de lo que viaja por este tramo. */
  label: string
}

export interface SoftwareLayer {
  label: string
  detail: string
}

export interface StepDiff {
  text: string
  parts: PartId[]
  buses: BusId[]
}

export interface StepVariant {
  text: string
  why: string
  route: RouteSegment[]
  highlight: PartId[]
  diff?: StepDiff
  /** Estado de la pantalla al terminar el paso. */
  screen?: 'desktop' | 'window'
}

export interface Step {
  id: string
  shortTitle: string
  title: string
  software?: {
    title: string
    layers: SoftwareLayer[]
  }
  variants: Record<PcId, StepVariant>
}

export interface Animation {
  id: string
  title: string
  description: string
  steps: Step[]
}
