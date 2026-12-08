import type { Cooler, Cpu, Gpu } from '../../catalog/types.ts'

/**
 * Modelo térmico de la escena del calor, sencillo y orientativo: con la carga elegida, cada chip consume
 * una potencia, el disipador saca el calor que puede y la temperatura se acerca poco a poco a su punto de equilibrio.
 */

export type Load = 'baja' | 'media' | 'maxima'
export const LOADS: Record<Load, { share: number; label: string }> = {
  baja: { share: 0.12, label: 'Carga baja' },
  media: { share: 0.55, label: 'Carga media' },
  maxima: { share: 1, label: 'Carga máxima' },
}

/** Temperatura del aire que entra en la caja (°C). */
export const AMBIENT = 25
/** Temperatura a la que la CPU empieza a bajar su velocidad para protegerse (°C). */
export const CPU_LIMIT = 100
/** Lo que consume el resto del PC (placa, RAM, SSD, ventiladores) (W). */
const REST = 35
/** Cuánto tarda la temperatura en acercarse a su equilibrio (s de simulación). */
const TAU = 2.2

/** Potencia de la CPU (W): en reposo unos pocos vatios; a tope, algo por encima de su TDP (turbo). */
export function cpuPower(cpu: Cpu, load: Load) {
  return 8 + LOADS[load].share * cpu.tdp * 1.25
}

/** Potencia de la gráfica dedicada (W), o null si se usa la integrada (que va dentro de la CPU). */
export function gpuPower(gpu: Gpu | null, load: Load) {
  if (!gpu) return null
  return 12 + LOADS[load].share * (gpu.tdp - 12)
}

/** Potencia total que consume el PC (W): casi toda acaba convertida en calor. */
export function totalPower(cpu: Cpu, gpu: Gpu | null, load: Load) {
  const igpu = gpu ? 0 : LOADS[load].share * 15
  return cpuPower(cpu, load) + igpu + (gpuPower(gpu, load) ?? 0) + REST
}

/**
 * Temperatura de equilibrio de la CPU (°C) y si tendría que bajar su velocidad.
 * Con el disipador a plena capacidad la CPU llegaría a unos 90 °C; si se le pide más calor del que saca, al límite.
 */
export function cpuTarget(cpu: Cpu, cooler: Cooler, gpu: Gpu | null, load: Load) {
  const igpu = gpu ? 0 : LOADS[load].share * 15
  const raw = AMBIENT + 8 + (57 * (cpuPower(cpu, load) + igpu)) / cooler.capacity
  return { temp: Math.min(raw, CPU_LIMIT), throttling: raw >= CPU_LIMIT }
}

/** Temperatura de equilibrio de la gráfica dedicada (°C): su propio disipador está pensado para su consumo; las que más gastan van algo más calientes. */
export function gpuTarget(gpu: Gpu, load: Load) {
  return AMBIENT + 10 + (36 + gpu.tdp / 40) * LOADS[load].share
}

/** Velocidad de los ventiladores (1 = la normal) según la temperatura más alta. */
export function fanBoost(hottest: number) {
  return 0.55 + 1.6 * Math.min(Math.max((hottest - 40) / 55, 0), 1)
}

/** Paso del tiempo: la temperatura se acerca a su objetivo de forma exponencial. */
export function approach(value: number, target: number, dt: number) {
  return target + (value - target) * Math.exp(-dt / TAU)
}

/** Estado vivo del calor, que comparten la torre, el monitor y la lupa. */
export const heat = {
  load: 'media' as Load,
  cpu: 45,
  gpu: 40,
  throttling: false,
  power: 0,
}

/** Ventiladores: multiplicador de su velocidad y reloj del aire (avanza más deprisa cuanto más soplan). */
export const airflow = { boost: 1, time: 0 }
