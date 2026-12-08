import { checkBuild } from './compat.ts'
import { cases, coolers, cpus, fans, gpus, motherboards, psus, ramKits, ssds } from './index.ts'
import { PSU_MARGIN, REST_POWER, VRM_LIMIT } from './stats.ts'
import type { BoardSize, Build, FanMount, FanPosition, PcCase } from './types.ts'

/**
 * PC aleatorio que siempre es compatible: se elige pieza a pieza, cada una entre las que
 * encajan con las anteriores, y al final se comprueba con las mismas reglas del montador.
 */

const BOARD_ORDER: BoardSize[] = ['mini-itx', 'matx', 'atx', 'e-atx']
const FAN_SPEED = 60

type Rng = () => number

function pick<T>(list: T[], rng: Rng): T | undefined {
  return list.length ? list[Math.floor(rng() * list.length)] : undefined
}

/** Ventiladores de la caja: los de serie y, si falta, uno que meta aire y otro que lo saque. */
function caseFans(pcCase: PcCase, rng: Rng): FanMount[] {
  const mounts: FanMount[] = pcCase.stockFans.map((stock) => ({ ...stock, speed: FAN_SPEED }))
  const loose = fans.filter((fan) => !fan.caseId)
  const add = (positions: FanPosition[], direction: FanMount['direction']) => {
    for (const position of positions) {
      const slot = pcCase.fanSlots.find((candidate) => candidate.position === position)
      if (!slot || mounts.filter((mount) => mount.position === position).length >= slot.count) continue
      const fan = pick(
        loose.filter((candidate) => slot.sizes.includes(candidate.size)),
        rng,
      )
      if (!fan) continue
      mounts.push({ fan: fan.id, position, direction, speed: FAN_SPEED })
      return
    }
  }
  if (!mounts.some((mount) => mount.direction === 'entrada')) add(['frontal', 'inferior', 'lateral'], 'entrada')
  if (!mounts.some((mount) => mount.direction === 'salida')) add(['trasera', 'techo', 'lateral'], 'salida')
  return mounts
}

/** Un intento de montaje; puede quedarse sin opciones en algún paso. */
function attempt(rng: Rng): Build | null {
  const cpu = pick(cpus, rng)!
  const board = pick(
    motherboards.filter((mb) => mb.socket === cpu.socket && cpu.memory.includes(mb.memory) && VRM_LIMIT[mb.vrm] >= cpu.maxPower),
    rng,
  )
  if (!board) return null

  const perModule = board.maxMemory / board.ramSlots
  const ram = pick(
    ramKits.filter(
      (kit) =>
        kit.type === board.memory &&
        kit.modules >= 2 &&
        kit.modules <= board.ramSlots &&
        kit.capacity / kit.modules <= perModule &&
        kit.speed <= board.maxMemorySpeed,
    ),
    rng,
  )
  if (!ram) return null

  const gpu = pick(
    gpus.filter((card) => card.pcie.gen <= board.pcieGpu),
    rng,
  )
  if (!gpu) return null

  const cooler = pick(
    coolers.filter((c) => c.sockets.includes(cpu.socket) && c.capacity >= cpu.maxPower && (!c.ramClearance || ram.height <= c.ramClearance)),
    rng,
  )
  if (!cooler) return null

  const load = cpu.maxPower + gpu.tdp + REST_POWER
  const psu = pick(
    psus.filter((p) => {
      if (p.watts < Math.max(gpu.recommendedPsu, load * PSU_MARGIN)) return false
      if (gpu.power.pin8 > p.pin8) return false
      return !gpu.power.pin16 || p.pin16
    }),
    rng,
  )
  if (!psu) return null

  const pcCase = pick(
    cases.filter(
      (c) =>
        BOARD_ORDER.indexOf(board.size) <= BOARD_ORDER.indexOf(c.maxBoard) &&
        c.psu.includes(psu.size) &&
        gpu.length <= c.gpuMaxLength &&
        Math.ceil(gpu.slots) <= c.expansionSlots &&
        (!cooler.height || cooler.height <= c.coolerMaxHeight) &&
        (!cooler.radiator || cooler.radiator <= c.radiatorMax),
    ),
    rng,
  )
  if (!pcCase) return null

  // Uno o dos SSD que vayan a su velocidad en la placa: el primero, siempre M.2 si hay ranura.
  const fast = ssds.filter((ssd) => ssd.form === 'M.2' && (ssd.pcieGen ?? 3) <= board.m2Gen)
  const chosen = [pick(board.m2Slots ? fast : ssds.filter((ssd) => ssd.form === '2.5'), rng)]
  if (rng() < 0.5) {
    const m2Left = board.m2Slots - chosen.filter((ssd) => ssd?.form === 'M.2').length
    chosen.push(pick(rng() < 0.5 && m2Left > 0 ? fast : ssds.filter((ssd) => ssd.form === '2.5'), rng))
  }
  if (chosen.some((ssd) => !ssd)) return null

  return {
    cpu: cpu.id,
    motherboard: board.id,
    ram: ram.id,
    gpu: gpu.id,
    ssds: chosen.map((ssd) => ssd!.id),
    psu: psu.id,
    cooler: cooler.id,
    pcCase: pcCase.id,
    fans: caseFans(pcCase, rng),
    memoryProfile: true,
    biosUpdated: true,
  }
}

/**
 * Devuelve un montaje sin ningún problema (solo, como mucho, avisos).
 * Se puede pasar un generador propio para que el resultado sea repetible.
 */
export function randomBuild(rng: Rng = Math.random): Build {
  for (let tries = 0; tries < 500; tries++) {
    const build = attempt(rng)
    if (!build) continue
    const report = checkBuild(build)
    if (report.verdict === 'ok' || report.verdict === 'aviso') return build
  }
  throw new Error('No se ha podido montar un PC aleatorio compatible')
}
