import { cases } from './data/cases.ts'
import { cpus } from './data/cpus.ts'
import { gpus } from './data/gpus.ts'
import { ramKits, ssds } from './data/memory.ts'
import { motherboards } from './data/motherboards.ts'
import { coolers, fans, psus } from './data/power-cooling.ts'

export { cases, coolers, cpus, fans, gpus, motherboards, psus, ramKits, ssds }

export const catalog = { cpus, motherboards, ramKits, gpus, ssds, psus, coolers, fans, cases }

function finder<T extends { id: string }>(list: T[], kind: string) {
  const map = new Map(list.map((item) => [item.id, item]))
  return (id: string): T => {
    const item = map.get(id)
    if (!item) throw new Error(`No existe ${kind} con id «${id}»`)
    return item
  }
}

export const getCpu = finder(cpus, 'CPU')
export const getMotherboard = finder(motherboards, 'placa base')
export const getRam = finder(ramKits, 'kit de RAM')
export const getGpu = finder(gpus, 'gráfica')
export const getSsd = finder(ssds, 'SSD')
export const getPsu = finder(psus, 'fuente')
export const getCooler = finder(coolers, 'disipador')
export const getFan = finder(fans, 'ventilador')
export const getCase = finder(cases, 'caja')
