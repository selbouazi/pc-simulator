import type { BusId } from '../../types'

export const VIEWBOX = { width: 1000, height: 660 }

/** Trazado de cada bus en el diagrama, en su sentido "natural". */
export const busPaths: Record<BusId, string> = {
  mouseUsb: 'M 108 585 H 238',
  usbChipset: 'M 272 580 H 680',
  chipsetCpu: 'M 820 585 H 850 V 312 H 610 V 300',
  nvme: 'M 480 300 V 350',
  memory: 'M 650 208 H 712',
  l3l2: 'M 612 208 V 180',
  l2l1: 'M 612 180 V 154',
  l1core: 'M 612 154 V 118',
  cpuIgpu: 'M 520 219 V 232',
  igpuRam: 'M 635 262 H 712',
  igpuOut: 'M 405 259 H 340 V 100 H 272',
  cableA: 'M 238 100 H 178',
  pcie: 'M 420 300 V 318 H 340 V 405',
  gpuVram: 'M 520 460 H 496',
  gpuOut: 'M 310 467 H 274',
  cableB: 'M 236 467 H 196 V 118 H 178',
}

/** Cables de alimentación: decorativos, no forman parte de las rutas de datos. */
export const powerPaths = {
  board: 'M 900 480 H 880',
  cpu: 'M 945 380 V 26 H 520 V 50',
  gpu: 'M 900 404 H 792',
}
