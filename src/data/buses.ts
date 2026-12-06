import type { BusId, BusInfo } from '../types'

export const buses: Record<BusId, BusInfo> = {
  mouseUsb: { name: 'Cable USB', description: 'Del ratón al puerto USB de la placa.' },
  usbChipset: { name: 'Bus USB', description: 'Del puerto USB al chipset.' },
  chipsetCpu: { name: 'Enlace chipset–CPU', description: 'Conexión dedicada entre el chipset y la CPU.' },
  nvme: { name: 'Bus NVMe (PCIe)', description: 'Líneas PCIe directas entre la CPU y el SSD.' },
  memory: { name: 'Bus de memoria', description: 'Del controlador de memoria de la CPU a la RAM.' },
  l3l2: { name: 'L3 → L2', description: 'Dentro de la CPU, de la caché L3 a la L2.' },
  l2l1: { name: 'L2 → L1', description: 'Dentro de la CPU, de la caché L2 a la L1.' },
  l1core: { name: 'L1 → núcleo', description: 'De la caché L1 a las unidades de ejecución del núcleo.' },
  cpuIgpu: { name: 'Interconexión interna', description: 'Dentro del chip, de la caché compartida a la iGPU.' },
  igpuRam: {
    name: 'Memoria compartida',
    description: 'La iGPU lee y escribe en la RAM del sistema a través del controlador de memoria.',
  },
  igpuOut: { name: 'Salida de vídeo de la placa', description: 'De la iGPU al puerto HDMI/DisplayPort de la placa.' },
  cableA: { name: 'Cable de vídeo', description: 'Del puerto de la placa al monitor.' },
  pcie: { name: 'Bus PCIe x16', description: 'De la CPU a la GPU dedicada.' },
  gpuVram: { name: 'Bus de VRAM', description: 'Del chip gráfico a su propia memoria de vídeo.' },
  gpuOut: { name: 'Salida de vídeo de la GPU', description: 'Del chip gráfico a los puertos de la tarjeta.' },
  cableB: { name: 'Cable de vídeo', description: 'Del puerto de la GPU dedicada al monitor.' },
}
