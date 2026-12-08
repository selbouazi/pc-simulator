import type { Cpu } from './types.ts'

/**
 * Cómo están organizados los núcleos e hilos de una CPU, deducido de su ficha.
 * Es un esquema simplificado para dibujar el chip, no un plano real del silicio.
 */

export interface Ccd {
  cores: number
  /** Caché L3 del chiplet (MB). */
  l3: number
  /** Lleva la caché 3D apilada encima (los X3D). */
  vcache: boolean
}

export interface Topology {
  /** Núcleos de rendimiento (en AMD, todos). */
  pCores: number
  /** Núcleos de eficiencia: siempre un hilo cada uno. */
  eCores: number
  /** Hilos de cada núcleo P: 2 con Hyper-Threading o SMT. */
  threadsPerP: 1 | 2
  /** Un solo trozo de silicio, varios chiplets (AMD) o varias losetas (Intel Core Ultra). */
  build: 'monolitico' | 'chiplets' | 'tiles'
  /** Chiplets de núcleos (solo con build «chiplets»). */
  ccds: Ccd[]
}

/** L3 de cada chiplet de 8 núcleos sin caché 3D. */
const CCD_L3 = 32

export function cpuTopology(cpu: Cpu): Topology {
  if (cpu.brand === 'Intel') {
    if (cpu.family === 'core-ultra-200') {
      const pCores = cpu.pCores ?? cpu.cores
      return { pCores, eCores: cpu.cores - pCores, threadsPerP: 1, build: 'tiles', ccds: [] }
    }
    // Con Hyper-Threading solo en los P: cada uno suma un hilo de más.
    const pCores = cpu.threads - cpu.cores
    return { pCores, eCores: cpu.cores - pCores, threadsPerP: 2, build: 'monolitico', ccds: [] }
  }

  const threadsPerP = cpu.threads >= cpu.cores * 2 ? 2 : 1
  // Las APU (5600G) y sus hermanas recortadas (5500) son de un solo chip con 16 MB de L3.
  const chiplets = cpu.family !== 'ryzen-5000' || cpu.l3 >= CCD_L3
  if (!chiplets) return { pCores: cpu.cores, eCores: 0, threadsPerP, build: 'monolitico', ccds: [] }

  const count = cpu.cores > 8 ? 2 : 1
  const extra = Math.max(cpu.l3 - CCD_L3 * count, 0)
  const ccds = Array.from({ length: count }, (_, i) => ({
    cores: cpu.cores / count,
    l3: CCD_L3 + (i === 0 ? extra : 0),
    vcache: i === 0 && extra > 0,
  }))
  return { pCores: cpu.cores, eCores: 0, threadsPerP, build: 'chiplets', ccds }
}
