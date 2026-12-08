import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { checkBuild, type Report } from '../src/catalog/compat.ts'
import { efficiencyByCertification } from '../src/catalog/data/power-cooling.ts'
import { catalog } from '../src/catalog/index.ts'
import { presets } from '../src/catalog/presets.ts'
import { memoryStats, powerStats, ssdStats } from '../src/catalog/stats.ts'
import type { Build } from '../src/catalog/types.ts'

const fromA = (changes: Partial<Build>): Build => ({ ...presets.A, ...changes })
const fromB = (changes: Partial<Build>): Build => ({ ...presets.B, ...changes })

/** Montaje mini-ITX de AM5 en la caja más pequeña, para probar tamaños. */
const itx: Build = {
  cpu: 'cpu-08',
  motherboard: 'mb-07',
  ram: 'ram-07',
  gpu: 'gpu-06',
  ssds: ['ssd-05'],
  psu: 'psu-06',
  cooler: 'cool-03',
  pcCase: 'case-01',
  fans: [
    { fan: 'fan-01', position: 'inferior', direction: 'entrada', speed: 70 },
    { fan: 'fan-01', position: 'techo', direction: 'salida', speed: 70 },
  ],
  memoryProfile: true,
  biosUpdated: true,
}

const rules = (report: Report) => report.issues.map((issue) => issue.rule)
const issue = (report: Report, rule: string) => report.issues.find((item) => item.rule === rule)

describe('catálogo', () => {
  it('tiene el número de piezas previsto', () => {
    const counts = Object.fromEntries(Object.entries(catalog).map(([key, list]) => [key, list.length]))
    assert.deepEqual(counts, { cpus: 30, motherboards: 36, ramKits: 30, gpus: 30, ssds: 18, psus: 30, coolers: 30, fans: 28, cases: 30 })
  })

  it('los ventiladores de serie de cada caja existen y caben en sus huecos', () => {
    for (const pcCase of catalog.cases) {
      for (const stock of pcCase.stockFans) {
        const fan = catalog.fans.find((item) => item.id === stock.fan)
        assert.ok(fan, `${pcCase.name}: no existe ${stock.fan}`)
        const slot = pcCase.fanSlots.find((item) => item.position === stock.position)
        assert.ok(slot?.sizes.includes(fan.size), `${pcCase.name}: ${fan.name} no cabe en ${stock.position}`)
      }
    }
  })

  it('no repite identificadores', () => {
    const ids = Object.values(catalog).flatMap((list) => list.map((item) => item.id))
    assert.equal(new Set(ids).size, ids.length)
  })

  it('la eficiencia de cada fuente coincide con su certificación', () => {
    for (const psu of catalog.psus) assert.equal(psu.efficiency, efficiencyByCertification[psu.certification], psu.name)
  })
})

describe('montajes de ejemplo', () => {
  it('el ejemplo A funciona con la gráfica integrada', () => {
    const report = checkBuild(presets.A)
    assert.equal(report.verdict, 'limites')
    assert.deepEqual(rules(report), ['grafica-integrada'])
  })

  it('el ejemplo B no tiene ningún problema', () => {
    assert.deepEqual(checkBuild(presets.B), { verdict: 'ok', stoppedAt: null, issues: [] })
  })

  it('el montaje mini-ITX de prueba es válido', () => {
    assert.equal(checkBuild(itx).verdict, 'ok')
  })
})

describe('montaje físico', () => {
  it('una CPU de otro zócalo no se monta y no se sigue comprobando', () => {
    const report = checkBuild(fromB({ cpu: 'cpu-06' }))
    assert.equal(report.verdict, 'no-monta')
    assert.equal(report.stoppedAt, 'montaje')
    assert.ok(report.issues.every((item) => item.stage === 'montaje'))
  })

  it('la DDR5 no entra en una placa DDR4', () => {
    assert.equal(issue(checkBuild(fromB({ ram: 'ram-07' })), 'tipo-ram')?.severity, 'no-monta')
  })

  it('una placa ATX no cabe en una caja mini-ITX', () => {
    assert.equal(issue(checkBuild({ ...itx, motherboard: 'mb-06' }), 'formato-placa')?.severity, 'no-monta')
  })

  it('una fuente ATX no cabe en una caja que solo admite SFX', () => {
    assert.equal(issue(checkBuild({ ...itx, psu: 'psu-04' }), 'formato-fuente')?.severity, 'no-monta')
  })

  it('una fuente SFX en una caja ATX necesita adaptador', () => {
    assert.equal(issue(checkBuild(fromA({ psu: 'psu-02' })), 'formato-fuente')?.severity, 'aviso')
  })

  it('una gráfica larga y gruesa no cabe en la caja pequeña', () => {
    const report = checkBuild({ ...itx, gpu: 'gpu-10', psu: 'psu-06' })
    assert.ok(rules(report).includes('longitud-grafica'))
    assert.ok(rules(report).includes('grosor-grafica'))
  })

  it('un disipador demasiado alto o un radiador grande no caben', () => {
    assert.equal(issue(checkBuild({ ...itx, cooler: 'cool-08' }), 'altura-disipador')?.severity, 'no-monta')
    assert.equal(issue(checkBuild({ ...itx, cooler: 'cool-10' }), 'radiador')?.severity, 'no-monta')
  })

  it('los disipadores de serie montan en el zócalo nuevo de su marca', () => {
    assert.equal(issue(checkBuild({ ...itx, cooler: 'cool-02' }), 'socket-disipador'), undefined)
    assert.ok(rules(checkBuild({ ...itx, cooler: 'cool-01' })).includes('socket-disipador'))
  })

  it('no se pueden poner más SSD M.2 que ranuras', () => {
    assert.equal(issue(checkBuild(fromA({ ssds: ['ssd-03', 'ssd-04', 'ssd-05'] })), 'ranuras-m2')?.severity, 'no-monta')
  })

  it('un ventilador de 140 mm no entra en un hueco de 120 mm', () => {
    const fans = [{ fan: 'fan-02', position: 'trasera', direction: 'salida', speed: 60 }] satisfies Build['fans']
    assert.equal(issue(checkBuild(fromA({ fans })), 'huecos-ventiladores')?.severity, 'no-monta')
  })

  it('avisa si la RAM alta roza con un disipador de doble torre', () => {
    assert.equal(issue(checkBuild(fromB({ ram: 'ram-04', cooler: 'cool-07' })), 'altura-ram')?.severity, 'aviso')
  })
})

describe('arranque', () => {
  it('una CPU de 14.ª gen en una B660 necesita actualizar la BIOS', () => {
    const report = checkBuild(fromB({ cpu: 'cpu-04', biosUpdated: false }))
    assert.equal(report.verdict, 'no-arranca')
    assert.equal(report.stoppedAt, 'arranque')
    assert.equal(issue(checkBuild(fromB({ cpu: 'cpu-04', biosUpdated: true })), 'bios'), undefined)
  })

  it('sin gráfica y con una CPU sin iGPU no hay imagen', () => {
    assert.equal(issue(checkBuild(fromA({ cpu: 'cpu-02' })), 'sin-video')?.severity, 'no-arranca')
  })

  it('la misma CPU sin iGPU arranca con una tarjeta gráfica', () => {
    assert.equal(checkBuild(fromB({ cpu: 'cpu-02' })).verdict, 'ok')
  })

  it('módulos de 32 GB no arrancan en una placa que admite 16 GB por ranura', () => {
    const build: Build = { ...fromA({}), cpu: 'cpu-07', motherboard: 'mb-01', ram: 'ram-05', biosUpdated: true }
    assert.equal(issue(checkBuild(build), 'capacidad-ram')?.severity, 'no-arranca')
  })

  it('una fuente corta apaga el PC en carga', () => {
    const build = fromB({ cpu: 'cpu-04', motherboard: 'mb-11', ram: 'ram-07', gpu: 'gpu-09', psu: 'psu-04', cooler: 'cool-09' })
    assert.equal(issue(checkBuild(build), 'potencia-fuente')?.severity, 'no-arranca')
  })

  it('una gráfica de 16 pines no arranca sin cables suficientes', () => {
    const build = fromB({ motherboard: 'mb-11', ram: 'ram-07', gpu: 'gpu-10', psu: 'psu-07', cooler: 'cool-09' })
    assert.equal(issue(checkBuild(build), 'conectores-grafica')?.severity, 'aviso')
    assert.equal(issue(checkBuild({ ...build, psu: 'psu-04' }), 'conectores-grafica')?.severity, 'no-arranca')
    assert.equal(issue(checkBuild({ ...build, psu: 'psu-09' }), 'conectores-grafica'), undefined)
  })
})

describe('rendimiento', () => {
  it('sin activar XMP la RAM va a la velocidad base', () => {
    const build = fromB({ memoryProfile: false })
    assert.equal(memoryStats(build).speed, 2133)
    assert.equal(issue(checkBuild(build), 'velocidad-ram')?.severity, 'limites')
  })

  it('un solo módulo trabaja en canal simple, con la mitad de ancho de banda', () => {
    const single = memoryStats(fromA({ ram: 'ram-01' }))
    assert.equal(single.channels, 1)
    assert.ok(rules(checkBuild(fromA({ ram: 'ram-01' }))).includes('canal-simple'))
  })

  it('un SSD PCIe 5.0 en una ranura 3.0 va a velocidad de 3.0', () => {
    const build: Build = { ...fromA({}), cpu: 'cpu-07', motherboard: 'mb-01', ssds: ['ssd-06'], biosUpdated: true }
    assert.equal(ssdStats(build)[0].read, 3500)
    assert.equal(issue(checkBuild(build), 'pcie-ssd')?.severity, 'limites')
  })

  it('una gráfica PCIe 4.0 x8 en una ranura 3.0 rinde menos', () => {
    const build: Build = { ...fromB({}), cpu: 'cpu-06', motherboard: 'mb-02', biosUpdated: true }
    assert.equal(issue(checkBuild(build), 'pcie-grafica')?.severity, 'limites')
  })

  it('un i7 K en una placa básica queda limitado por el VRM', () => {
    const build = fromB({ cpu: 'cpu-04', motherboard: 'mb-08', ram: 'ram-03', biosUpdated: true })
    assert.equal(powerStats(build).cpuPower, 95)
    assert.ok(rules(checkBuild(build)).includes('vrm'))
  })

  it('un disipador de serie con un i7 K provoca thermal throttling', () => {
    const build = fromB({ cpu: 'cpu-04', motherboard: 'mb-11', ram: 'ram-07', cooler: 'cool-01' })
    assert.equal(issue(checkBuild(build), 'capacidad-disipador')?.severity, 'limites')
  })

  it('el consumo de la pared es la carga entre la eficiencia', () => {
    const power = powerStats(presets.A)
    assert.equal(power.load, 89 + 50)
    assert.equal(power.wall, (89 + 50) / 0.8)
    for (const [cert, eff] of Object.entries(efficiencyByCertification)) assert.ok(Math.round(400 / eff) > 400, cert)
  })

  it('sin ventiladores o con todos en entrada hay problemas de flujo', () => {
    assert.equal(issue(checkBuild(fromA({ fans: [] })), 'flujo-aire')?.severity, 'limites')
    const allIn = presets.B.fans.map((mount) => ({ ...mount, direction: 'entrada' as const }))
    assert.equal(issue(checkBuild(fromB({ fans: allIn })), 'flujo-aire')?.severity, 'aviso')
  })
})
