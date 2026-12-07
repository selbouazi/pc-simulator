import { getCase, getCooler, getCpu, getFan, getGpu, getMotherboard, getPsu, getRam, getSsd } from './index.ts'
import type { Build, PcieGen, VrmTier } from './types.ts'

/**
 * Cálculos de la simulación a partir de las piezas elegidas.
 * Son modelos simples y educativos: dan órdenes de magnitud coherentes, no predicen valores reales.
 */

/** Potencia sostenida que aguanta la alimentación de la placa (VRM) sin limitar a la CPU (W). */
export const VRM_LIMIT: Record<VrmTier, number> = { basica: 95, media: 150, 'media-alta': 200, alta: 300 }

/** Consumo del resto del PC: placa, RAM, SSD, ventiladores (W). */
export const REST_POWER = 50
/** Margen recomendado sobre la carga para elegir la fuente. */
export const PSU_MARGIN = 1.2

/** Velocidad práctica de un SSD NVMe x4 según la versión de PCIe (MB/s). */
export const NVME_X4_LIMIT: Record<PcieGen, number> = { 3: 3500, 4: 7450, 5: 14900 }

/** Ancho de banda de una línea PCIe por versión (GB/s, ya descontada la codificación). */
export const PCIE_LANE_GBS: Record<PcieGen, number> = { 3: 0.985, 4: 1.969, 5: 3.938 }

/** Velocidad base de la RAM cuando no se activa ningún perfil (MT/s). */
const JEDEC_BASE = { DDR4: 2133, DDR5: 4800 } as const

export function powerStats(build: Build) {
  const cpu = getCpu(build.cpu)
  const board = getMotherboard(build.motherboard)
  const psu = getPsu(build.psu)
  const gpu = build.gpu ? getGpu(build.gpu) : null
  const vrmLimit = VRM_LIMIT[board.vrm]
  const cpuPower = Math.min(cpu.maxPower, vrmLimit)
  const gpuPower = gpu?.tdp ?? 0
  const load = cpuPower + gpuPower + REST_POWER
  const wall = load / psu.efficiency
  return {
    cpuPower,
    cpuLimitedByVrm: cpu.maxPower > vrmLimit,
    gpuPower,
    load,
    recommended: Math.ceil((load * PSU_MARGIN) / 50) * 50,
    /** Lo que se consume del enchufe: carga ÷ eficiencia. */
    wall,
    /** Calor que genera la propia fuente. */
    psuHeat: wall - load,
    psuUsage: load / psu.watts,
  }
}

export function memoryStats(build: Build) {
  const cpu = getCpu(build.cpu)
  const board = getMotherboard(build.motherboard)
  const ram = getRam(build.ram)
  const profileAvailable = ram.profile !== 'JEDEC'
  const base = profileAvailable ? JEDEC_BASE[ram.type] : ram.speed
  const official = cpu.memorySpeed[ram.type] ?? base
  const speed =
    profileAvailable && build.memoryProfile ? Math.min(ram.speed, board.maxMemorySpeed) : Math.min(base, official, board.maxMemorySpeed)
  const channels = Math.min(ram.modules, 2)
  const perModuleLimit = board.maxMemory / board.ramSlots
  return {
    speed,
    channels,
    /** GB/s: cada canal es de 64 bits (8 bytes por transferencia). */
    bandwidth: (speed * 8 * channels) / 1000,
    capacity: ram.capacity,
    moduleSize: ram.capacity / ram.modules,
    perModuleLimit,
  }
}

export function gpuLink(build: Build) {
  if (!build.gpu) return null
  const gpu = getGpu(build.gpu)
  const board = getMotherboard(build.motherboard)
  const gen = Math.min(gpu.pcie.gen, board.pcieGpu) as PcieGen
  return { gen, lanes: gpu.pcie.lanes, bandwidth: PCIE_LANE_GBS[gen] * gpu.pcie.lanes, limited: gen < gpu.pcie.gen }
}

export function ssdStats(build: Build) {
  const board = getMotherboard(build.motherboard)
  return build.ssds.map((id) => {
    const ssd = getSsd(id)
    if (ssd.interface === 'SATA') return { id, read: ssd.read, write: ssd.write, limited: false, gen: null }
    const gen = Math.min(ssd.pcieGen ?? 3, board.m2Gen) as PcieGen
    const cap = NVME_X4_LIMIT[gen]
    return { id, read: Math.min(ssd.read, cap), write: Math.min(ssd.write, cap), limited: ssd.read > cap, gen }
  })
}

/** Cuánto calor sostenido puede sacar el disipador frente al que genera la CPU. */
export function coolingStats(build: Build) {
  const cooler = getCooler(build.cooler)
  const { cpuPower } = powerStats(build)
  const ratio = cooler.capacity / cpuPower
  // Al bajar la frecuencia, el consumo cae más deprisa que el rendimiento: de ahí el exponente < 1.
  const performance = ratio >= 1 ? 1 : ratio ** 0.4
  return { heat: cpuPower, capacity: cooler.capacity, ratio, throttling: ratio < 1, performance }
}

export type Pressure = 'positiva' | 'negativa' | 'equilibrada' | 'sin flujo'

/** Caudal de entrada y salida de la caja y tipo de presión resultante. */
export function airflowStats(build: Build) {
  const pcCase = getCase(build.pcCase)
  let intake = 0
  let exhaust = 0
  for (const mount of build.fans) {
    const cfm = (getFan(mount.fan).cfm * mount.speed) / 100
    if (mount.direction === 'entrada') intake += mount.position === 'frontal' && pcCase.front === 'cerrado' ? cfm * 0.6 : cfm
    else exhaust += cfm
  }
  let pressure: Pressure = 'sin flujo'
  if (intake + exhaust > 0) {
    const ratio = exhaust === 0 ? Infinity : intake / exhaust
    pressure = ratio > 1.15 ? 'positiva' : ratio < 0.87 ? 'negativa' : 'equilibrada'
  }
  return { intake, exhaust, total: intake + exhaust, pressure }
}
