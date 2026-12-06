import type { PcId, PcSpec } from '../types'

/** Los modelos son orientativos: sirven para que las piezas y los números sean coherentes. */
export const pcs: Record<PcId, PcSpec> = {
  A: {
    id: 'A',
    name: 'PC A · gráfica integrada',
    shortName: 'PC A',
    summary: 'La gráfica vive dentro del chip de la CPU y comparte la RAM del sistema.',
    specs: [
      { label: 'CPU', value: 'Intel Core con iGPU (UHD / Iris Xe)' },
      { label: 'Gráfica', value: 'Integrada en el chip de la CPU' },
      { label: 'Memoria gráfica', value: 'Comparte la RAM del sistema' },
      { label: 'RAM', value: '2 × 8 GB' },
      { label: 'Almacenamiento', value: 'SSD NVMe M.2' },
      { label: 'Fuente', value: 'Unos 350 W' },
      { label: 'Refrigeración', value: 'Disipador de CPU + 1 ventilador de caja' },
      { label: 'Pantalla', value: 'HDMI a la placa base' },
    ],
  },
  B: {
    id: 'B',
    name: 'PC B · gráfica dedicada',
    shortName: 'PC B',
    summary: 'Una tarjeta gráfica en la ranura PCIe x16, con su propia VRAM y su propia alimentación.',
    specs: [
      { label: 'CPU', value: 'Intel Core (la iGPU no se usa)' },
      { label: 'Gráfica', value: 'Tarjeta en la ranura PCIe x16' },
      { label: 'Memoria gráfica', value: 'VRAM GDDR propia, soldada en la tarjeta' },
      { label: 'RAM', value: '2 × 16 GB' },
      { label: 'Almacenamiento', value: 'SSD NVMe M.2' },
      { label: 'Fuente', value: 'Unos 650 W con cable PCIe de 8 pines' },
      { label: 'Refrigeración', value: 'Disipador de CPU + 2–3 ventiladores + ventiladores de la GPU' },
      { label: 'Pantalla', value: 'HDMI / DisplayPort a la tarjeta gráfica' },
    ],
  },
}

export const pcOrder: PcId[] = ['A', 'B']
