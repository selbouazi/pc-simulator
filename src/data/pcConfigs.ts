import type { BusId, PartId, PcConfig, PcId } from '../types'

const commonParts: PartId[] = [
  'mouse',
  'ports',
  'chipset',
  'cpu',
  'cores',
  'cacheL1',
  'cacheL2',
  'cacheL3',
  'ram',
  'ssd',
  'pcie',
  'psu',
  'monitor',
]

const commonBuses: BusId[] = ['mouseUsb', 'usbChipset', 'chipsetCpu', 'nvme', 'memory', 'l3l2', 'l2l1', 'l1core']

export const pcConfigs: Record<PcId, PcConfig> = {
  A: {
    id: 'A',
    name: 'PC A · CPU con gráfica integrada',
    shortName: 'PC A · iGPU',
    description:
      'La gráfica vive dentro de la CPU y usa una parte de la RAM del sistema como memoria de vídeo. La imagen sale por los puertos de la placa base.',
    parts: [...commonParts, 'igpu'],
    buses: [...commonBuses, 'cpuIgpu', 'igpuRam', 'igpuOut', 'cableA'],
  },
  B: {
    id: 'B',
    name: 'PC B · CPU + GPU dedicada',
    shortName: 'PC B · GPU dedicada',
    description:
      'Una tarjeta gráfica en la ranura PCIe, con su propia VRAM y su propia alimentación. La imagen sale por los puertos de la tarjeta.',
    parts: [...commonParts, 'gpu', 'vram'],
    buses: [...commonBuses, 'pcie', 'gpuVram', 'gpuOut', 'cableB'],
  },
}

export const pcOrder: PcId[] = ['A', 'B']
