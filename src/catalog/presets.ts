import type { Build } from './types.ts'

/**
 * Montajes de ejemplo. A y B comparten casi todo: la diferencia principal es la gráfica,
 * para ver de forma limpia qué cambia al añadir una tarjeta dedicada.
 */
export const presets = {
  A: {
    cpu: 'cpu-01',
    motherboard: 'mb-09',
    ram: 'ram-02',
    gpu: null,
    ssds: ['ssd-03'],
    psu: 'psu-01',
    cooler: 'cool-04',
    pcCase: 'case-05',
    // Los dos AirGuide que trae la 4000D.
    fans: [
      { fan: 'fan-11', position: 'frontal', direction: 'entrada', speed: 60 },
      { fan: 'fan-11', position: 'trasera', direction: 'salida', speed: 60 },
    ],
    memoryProfile: false,
    biosUpdated: true,
  },
  B: {
    cpu: 'cpu-01',
    motherboard: 'mb-09',
    ram: 'ram-04',
    gpu: 'gpu-06',
    ssds: ['ssd-03'],
    psu: 'psu-03',
    cooler: 'cool-04',
    pcCase: 'case-05',
    fans: [
      { fan: 'fan-11', position: 'frontal', direction: 'entrada', speed: 70 },
      { fan: 'fan-01', position: 'frontal', direction: 'entrada', speed: 70 },
      { fan: 'fan-11', position: 'trasera', direction: 'salida', speed: 70 },
    ],
    memoryProfile: true,
    biosUpdated: true,
  },
} satisfies Record<'A' | 'B', Build>

export const presetNames = {
  A: 'Ejemplo A · gráfica integrada',
  B: 'Ejemplo B · gráfica dedicada',
} as const
