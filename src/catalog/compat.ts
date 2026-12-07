import { getCase, getCooler, getCpu, getFan, getGpu, getMotherboard, getPsu, getRam, getSsd } from './index.ts'
import { PSU_MARGIN, airflowStats, coolingStats, gpuLink, memoryStats, powerStats, ssdStats } from './stats.ts'
import type { BoardSize, Build } from './types.ts'

/**
 * Reglas de compatibilidad. Se comprueban en tres etapas: primero si las piezas entran,
 * luego si el PC arranca y por último cuánto rinde. Si una etapa falla, las siguientes no se evalúan.
 */

export type Stage = 'montaje' | 'arranque' | 'rendimiento'
export type Severity = 'no-monta' | 'no-arranca' | 'limites' | 'aviso'

export interface Issue {
  rule: string
  stage: Stage
  severity: Severity
  title: string
  detail: string
}

export interface Report {
  /** El peor resultado encontrado, u «ok» si todo está bien. */
  verdict: Severity | 'ok'
  /** Etapa en la que se detuvo la comprobación, si alguna falló. */
  stoppedAt: Stage | null
  issues: Issue[]
}

export const severityOrder: Severity[] = ['no-monta', 'no-arranca', 'limites', 'aviso']

export const severityLabel: Record<Severity | 'ok', string> = {
  'no-monta': 'No se monta',
  'no-arranca': 'No arranca',
  limites: 'Funciona con límites',
  aviso: 'Aviso',
  ok: 'Todo correcto',
}

const BOARD_ORDER: BoardSize[] = ['mini-itx', 'matx', 'atx', 'e-atx']
const BOARD_NAME: Record<BoardSize, string> = { 'mini-itx': 'mini-ITX', matx: 'mATX', atx: 'ATX', 'e-atx': 'E-ATX' }

type Check = (build: Build, add: (issue: Omit<Issue, 'stage'>) => void) => void

const assembly: Check[] = [
  (b, add) => {
    const cpu = getCpu(b.cpu)
    const board = getMotherboard(b.motherboard)
    if (cpu.socket !== board.socket)
      add({
        rule: 'socket',
        severity: 'no-monta',
        title: 'La CPU no encaja en el zócalo',
        detail: `${cpu.name} usa ${cpu.socket} y la placa tiene ${board.socket}: los contactos no coinciden.`,
      })
  },
  (b, add) => {
    const ram = getRam(b.ram)
    const board = getMotherboard(b.motherboard)
    if (ram.type !== board.memory)
      add({
        rule: 'tipo-ram',
        severity: 'no-monta',
        title: `La memoria ${ram.type} no entra`,
        detail: `La placa es de ${board.memory}. La muesca de los módulos ${ram.type} está en otro sitio y no bajan a la ranura.`,
      })
    if (ram.modules > board.ramSlots)
      add({
        rule: 'ranuras-ram',
        severity: 'no-monta',
        title: 'No hay ranuras para todos los módulos',
        detail: `El kit tiene ${ram.modules} módulos y la placa solo ${board.ramSlots} ranuras.`,
      })
  },
  (b, add) => {
    const board = getMotherboard(b.motherboard)
    const pcCase = getCase(b.pcCase)
    if (BOARD_ORDER.indexOf(board.size) > BOARD_ORDER.indexOf(pcCase.maxBoard))
      add({
        rule: 'formato-placa',
        severity: 'no-monta',
        title: 'La placa no cabe en la caja',
        detail: `La placa es ${BOARD_NAME[board.size]} y la caja admite como mucho ${BOARD_NAME[pcCase.maxBoard]}.`,
      })
  },
  (b, add) => {
    const psu = getPsu(b.psu)
    const pcCase = getCase(b.pcCase)
    if (pcCase.psu.includes(psu.size)) return
    if (psu.size === 'SFX' && pcCase.psu.includes('ATX'))
      add({
        rule: 'formato-fuente',
        severity: 'aviso',
        title: 'Fuente SFX en un hueco ATX',
        detail: 'Cabe, pero necesita un soporte adaptador de SFX a ATX.',
      })
    else
      add({
        rule: 'formato-fuente',
        severity: 'no-monta',
        title: 'La fuente no cabe',
        detail: `La fuente es ${psu.size} y la caja solo admite ${pcCase.psu.join(' o ')}.`,
      })
  },
  (b, add) => {
    if (!b.gpu) return
    const gpu = getGpu(b.gpu)
    const pcCase = getCase(b.pcCase)
    if (gpu.length > pcCase.gpuMaxLength)
      add({
        rule: 'longitud-grafica',
        severity: 'no-monta',
        title: 'La gráfica es demasiado larga',
        detail: `Mide ${gpu.length} mm y en la caja caben ${pcCase.gpuMaxLength} mm: choca con el frontal.`,
      })
    if (Math.ceil(gpu.slots) > pcCase.expansionSlots)
      add({
        rule: 'grosor-grafica',
        severity: 'no-monta',
        title: 'La gráfica es demasiado gruesa',
        detail: `Ocupa ${gpu.slots} ranuras y la caja tiene ${pcCase.expansionSlots}.`,
      })
  },
  (b, add) => {
    const cpu = getCpu(b.cpu)
    const cooler = getCooler(b.cooler)
    const pcCase = getCase(b.pcCase)
    if (!cooler.sockets.includes(cpu.socket))
      add({
        rule: 'socket-disipador',
        severity: 'no-monta',
        title: 'El disipador no se puede fijar',
        detail: `${cooler.name} no tiene anclajes para ${cpu.socket}.`,
      })
    if (cooler.height && cooler.height > pcCase.coolerMaxHeight)
      add({
        rule: 'altura-disipador',
        severity: 'no-monta',
        title: 'El disipador es demasiado alto',
        detail: `Mide ${cooler.height} mm y la caja admite ${pcCase.coolerMaxHeight} mm: la tapa lateral no cierra.`,
      })
    if (cooler.radiator && cooler.radiator > pcCase.radiatorMax)
      add({
        rule: 'radiador',
        severity: 'no-monta',
        title: 'El radiador no cabe',
        detail: pcCase.radiatorMax
          ? `El radiador es de ${cooler.radiator} mm y la caja admite hasta ${pcCase.radiatorMax} mm.`
          : 'La caja no tiene soporte para radiadores.',
      })
  },
  (b, add) => {
    const board = getMotherboard(b.motherboard)
    const list = b.ssds.map(getSsd)
    const m2 = list.filter((ssd) => ssd.form === 'M.2').length
    const sata = list.length - m2
    if (m2 > board.m2Slots)
      add({ rule: 'ranuras-m2', severity: 'no-monta', title: 'Faltan ranuras M.2', detail: `Hay ${m2} SSD M.2 y la placa tiene ${board.m2Slots} ranuras.` })
    if (sata > board.sataPorts)
      add({ rule: 'puertos-sata', severity: 'no-monta', title: 'Faltan puertos SATA', detail: `Hay ${sata} SSD SATA y la placa tiene ${board.sataPorts} puertos.` })
  },
  (b, add) => {
    const pcCase = getCase(b.pcCase)
    for (const slot of pcCase.fanSlots) {
      const mounted = b.fans.filter((mount) => mount.position === slot.position)
      if (mounted.length > slot.count)
        add({
          rule: 'huecos-ventiladores',
          severity: 'no-monta',
          title: `Demasiados ventiladores en ${slot.position}`,
          detail: `Hay ${mounted.length} y caben ${slot.count}.`,
        })
      const wrong = mounted.find((mount) => !slot.sizes.includes(getFan(mount.fan).size))
      if (wrong)
        add({
          rule: 'huecos-ventiladores',
          severity: 'no-monta',
          title: `Ventilador de tamaño incorrecto en ${slot.position}`,
          detail: `Ahí van ventiladores de ${slot.sizes.join(' o ')} mm.`,
        })
    }
    const unknown = b.fans.find((mount) => !pcCase.fanSlots.some((slot) => slot.position === mount.position))
    if (unknown)
      add({ rule: 'huecos-ventiladores', severity: 'no-monta', title: 'Hueco inexistente', detail: `La caja no tiene huecos para ventiladores en ${unknown.position}.` })
  },
  (b, add) => {
    const cooler = getCooler(b.cooler)
    const ram = getRam(b.ram)
    if (cooler.ramClearance && ram.height > cooler.ramClearance)
      add({
        rule: 'altura-ram',
        severity: 'aviso',
        title: 'La RAM roza con el disipador',
        detail: `Los módulos miden ${ram.height} mm y bajo el disipador caben ${cooler.ramClearance} mm: hay que subir el ventilador.`,
      })
  },
]

const boot: Check[] = [
  (b, add) => {
    const cpu = getCpu(b.cpu)
    const board = getMotherboard(b.motherboard)
    if (board.biosUpdateFor.includes(cpu.family) && !b.biosUpdated)
      add({
        rule: 'bios',
        severity: 'no-arranca',
        title: 'La BIOS no reconoce la CPU',
        detail: `La placa enciende pero no da imagen y el LED marca error de CPU. Hay que actualizar la BIOS para usar ${cpu.name}.`,
      })
  },
  (b, add) => {
    const board = getMotherboard(b.motherboard)
    const mem = memoryStats(b)
    if (mem.moduleSize > mem.perModuleLimit)
      add({
        rule: 'capacidad-ram',
        severity: 'no-arranca',
        title: 'Módulos demasiado grandes para la placa',
        detail: `Cada módulo es de ${mem.moduleSize} GB y la placa admite ${mem.perModuleLimit} GB por ranura (${board.maxMemory} GB en total).`,
      })
  },
  (b, add) => {
    if (!b.gpu) return
    const gpu = getGpu(b.gpu)
    const psu = getPsu(b.psu)
    if (gpu.power.pin8 > psu.pin8)
      add({
        rule: 'conectores-grafica',
        severity: 'no-arranca',
        title: 'Faltan cables para la gráfica',
        detail: `La tarjeta pide ${gpu.power.pin8} conectores de 8 pines y la fuente tiene ${psu.pin8}.`,
      })
    if (gpu.power.pin16 && !psu.pin16) {
      const needed = gpu.adapterPin8 ?? 4
      if (needed <= psu.pin8)
        add({
          rule: 'conectores-grafica',
          severity: 'aviso',
          title: 'Gráfica de 16 pines con adaptador',
          detail: `La fuente no tiene conector de 16 pines: se usa el adaptador de la tarjeta con ${needed} cables de 8 pines. Si no está bien enchufado, la tarjeta no arranca.`,
        })
      else
        add({
          rule: 'conectores-grafica',
          severity: 'no-arranca',
          title: 'La gráfica no tiene alimentación',
          detail: `Necesita un conector de 16 pines o ${needed} de 8 pines para el adaptador, y la fuente tiene ${psu.pin8}.`,
        })
    }
  },
  (b, add) => {
    const cpu = getCpu(b.cpu)
    if (!b.gpu && !cpu.igpu)
      add({
        rule: 'sin-video',
        severity: 'no-arranca',
        title: 'No hay imagen',
        detail: `${cpu.name} no tiene gráfica integrada y no hay tarjeta gráfica: el PC enciende, la placa marca error de vídeo y suenan los pitidos.`,
      })
  },
  (b, add) => {
    const psu = getPsu(b.psu)
    const power = powerStats(b)
    if (power.load > psu.watts)
      add({
        rule: 'potencia-fuente',
        severity: 'no-arranca',
        title: 'La fuente se queda corta',
        detail: `En carga el PC pide unos ${Math.round(power.load)} W y la fuente da ${psu.watts} W: se apaga o se reinicia al exigirle.`,
      })
  },
]

const performance: Check[] = [
  (b, add) => {
    const cpu = getCpu(b.cpu)
    if (b.gpu || !cpu.igpu) return
    const mem = memoryStats(b)
    add({
      rule: 'grafica-integrada',
      severity: 'limites',
      title: `Imagen con la gráfica integrada (${cpu.igpu.name})`,
      detail:
        'No hay VRAM propia: la gráfica usa parte de la RAM del sistema y compite con la CPU por el bus de memoria.' +
        (mem.channels === 1 ? ' Con un solo módulo, el ancho de banda se queda a la mitad y se nota mucho.' : '') +
        (cpu.igpu.tier === 'basica' ? ' Sirve para el escritorio y vídeo, no para juegos exigentes.' : ''),
    })
  },
  (b, add) => {
    const ram = getRam(b.ram)
    const mem = memoryStats(b)
    if (mem.speed >= ram.speed) return
    const reason =
      ram.profile !== 'JEDEC' && !b.memoryProfile
        ? `sin activar el perfil ${ram.profile} va a la velocidad base`
        : 'la placa o la CPU no admiten más'
    add({ rule: 'velocidad-ram', severity: 'limites', title: 'La RAM va más lenta de lo anunciado', detail: `El kit es de ${ram.speed} MT/s, pero ${reason}: ${mem.speed} MT/s.` })
  },
  (b, add) => {
    const mem = memoryStats(b)
    if (mem.channels === 1)
      add({ rule: 'canal-simple', severity: 'limites', title: 'Un solo módulo de RAM', detail: 'Funciona en canal simple: la mitad de ancho de banda que con dos módulos.' })
  },
  (b, add) => {
    const link = gpuLink(b)
    if (!link?.limited || !b.gpu) return
    const gpu = getGpu(b.gpu)
    add({
      rule: 'pcie-grafica',
      severity: link.lanes <= 8 ? 'limites' : 'aviso',
      title: `La gráfica va a PCIe ${link.gen}.0`,
      detail:
        `La tarjeta es PCIe ${gpu.pcie.gen}.0 x${link.lanes} y la ranura de la placa es ${link.gen}.0.` +
        (link.lanes <= 8 ? ' Con solo 8 líneas o menos, se nota en rendimiento.' : ' Con 16 líneas la pérdida es pequeña.'),
    })
  },
  (b, add) => {
    for (const stats of ssdStats(b)) {
      if (!stats.limited) continue
      const ssd = getSsd(stats.id)
      add({
        rule: 'pcie-ssd',
        severity: 'limites',
        title: `${ssd.name} limitado por la ranura`,
        detail: `Es PCIe ${ssd.pcieGen}.0 y la ranura M.2 es ${stats.gen}.0: lee a unos ${stats.read} MB/s en vez de ${ssd.read}.`,
      })
    }
  },
  (b, add) => {
    const cpu = getCpu(b.cpu)
    const power = powerStats(b)
    if (power.cpuLimitedByVrm)
      add({
        rule: 'vrm',
        severity: 'limites',
        title: 'La alimentación de la placa limita a la CPU',
        detail: `${cpu.name} puede pedir ${cpu.maxPower} W y el VRM de la placa aguanta unos ${power.cpuPower} W sostenidos: se calienta y la CPU reduce su potencia.`,
      })
  },
  (b, add) => {
    const cooling = coolingStats(b)
    if (cooling.throttling)
      add({
        rule: 'capacidad-disipador',
        severity: 'limites',
        title: 'El disipador no da abasto',
        detail: `La CPU genera unos ${Math.round(cooling.heat)} W de calor y el disipador saca unos ${cooling.capacity} W: la CPU baja de frecuencia (thermal throttling) y rinde en torno al ${Math.round(cooling.performance * 100)} %.`,
      })
  },
  (b, add) => {
    const psu = getPsu(b.psu)
    const power = powerStats(b)
    if (power.load <= psu.watts && power.load * PSU_MARGIN > psu.watts)
      add({
        rule: 'margen-fuente',
        severity: 'aviso',
        title: 'Fuente sin margen',
        detail: `La carga es de unos ${Math.round(power.load)} W: conviene una fuente de al menos ${power.recommended} W.`,
      })
    if (b.gpu) {
      const gpu = getGpu(b.gpu)
      if (psu.watts < gpu.recommendedPsu)
        add({
          rule: 'fuente-recomendada',
          severity: 'aviso',
          title: 'Fuente por debajo de lo recomendado',
          detail: `El fabricante de ${gpu.name} recomienda ${gpu.recommendedPsu} W y la fuente es de ${psu.watts} W.`,
        })
    }
  },
  (b, add) => {
    if (!b.gpu) return
    const gpu = getGpu(b.gpu)
    if (gpu.slots >= 3)
      add({
        rule: 'grafica-gruesa',
        severity: 'aviso',
        title: 'Gráfica muy gruesa',
        detail: `Ocupa ${gpu.slots} ranuras: tapa los huecos de debajo y estorba al paso del aire.`,
      })
  },
  (b, add) => {
    const air = airflowStats(b)
    const intake = b.fans.filter((mount) => mount.direction === 'entrada').length
    const exhaust = b.fans.length - intake
    if (b.fans.length === 0 || air.total === 0)
      add({
        rule: 'flujo-aire',
        severity: 'limites',
        title: 'Sin ventiladores de caja',
        detail: 'Solo hay convección natural: el calor se acumula y las piezas se calientan hasta frenarse.',
      })
    else if (exhaust === 0)
      add({ rule: 'flujo-aire', severity: 'aviso', title: 'Todos los ventiladores meten aire', detail: 'No hay salida: el aire caliente se queda dentro y sube el ruido.' })
    else if (intake === 0)
      add({ rule: 'flujo-aire', severity: 'aviso', title: 'Todos los ventiladores sacan aire', detail: 'La caja chupa aire por cualquier rendija, sin filtro: entra más polvo y el flujo no pasa por las piezas.' })
  },
]

const stages: [Stage, Check[]][] = [
  ['montaje', assembly],
  ['arranque', boot],
  ['rendimiento', performance],
]

export function checkBuild(build: Build): Report {
  const issues: Issue[] = []
  let stoppedAt: Stage | null = null
  for (const [stage, checks] of stages) {
    const before = issues.length
    for (const check of checks) check(build, (issue) => issues.push({ ...issue, stage }))
    const blocking = issues.slice(before).some((issue) => issue.severity === 'no-monta' || issue.severity === 'no-arranca')
    if (blocking) {
      stoppedAt = stage
      break
    }
  }
  const worst = severityOrder.find((severity) => issues.some((issue) => issue.severity === severity))
  return { verdict: worst ?? 'ok', stoppedAt, issues }
}
