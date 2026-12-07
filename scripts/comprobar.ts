import { checkBuild, severityLabel } from '../src/catalog/compat.ts'
import { getCase, getCooler, getCpu, getGpu, getMotherboard, getPsu, getRam, getSsd } from '../src/catalog/index.ts'
import { presetNames, presets } from '../src/catalog/presets.ts'
import { airflowStats, coolingStats, gpuLink, memoryStats, powerStats, ssdStats } from '../src/catalog/stats.ts'
import type { Build } from '../src/catalog/types.ts'

/** Imprime el informe de compatibilidad de los montajes de ejemplo y de algunos montajes con fallos. */

const examples: [string, Build][] = [
  [presetNames.A, presets.A],
  [presetNames.B, presets.B],
  ['i5-12400F sin gráfica dedicada', { ...presets.A, cpu: 'cpu-02' }],
  ['i7-14700K en una H610 con la BIOS sin actualizar', { ...presets.B, cpu: 'cpu-04', motherboard: 'mb-08', biosUpdated: false }],
  ['i7-14700K con el disipador de serie', { ...presets.B, cpu: 'cpu-04', motherboard: 'mb-11', ram: 'ram-07', cooler: 'cool-01' }],
  ['RTX 5090 con una fuente de 650 W', { ...presets.B, motherboard: 'mb-11', ram: 'ram-07', gpu: 'gpu-10', psu: 'psu-04', cooler: 'cool-09' }],
  ['Ryzen 5 5600 con memoria DDR5', { ...presets.B, cpu: 'cpu-06' }],
]

const line = (label: string, value: string) => console.log(`  ${label.padEnd(16)} ${value}`)

for (const [title, build] of examples) {
  const report = checkBuild(build)
  console.log(`\n■ ${title}`)
  line('CPU', getCpu(build.cpu).name)
  line('Placa', getMotherboard(build.motherboard).name)
  line('RAM', getRam(build.ram).name)
  line('Gráfica', build.gpu ? getGpu(build.gpu).name : 'ninguna (usa la integrada, si hay)')
  line('SSD', build.ssds.map((id) => getSsd(id).name).join(', '))
  line('Fuente', getPsu(build.psu).name)
  line('Disipador', getCooler(build.cooler).name)
  line('Caja', getCase(build.pcCase).name)
  console.log(`  → ${severityLabel[report.verdict]}${report.stoppedAt ? ` (se detiene en la etapa de ${report.stoppedAt})` : ''}`)
  for (const issue of report.issues) console.log(`    · [${severityLabel[issue.severity]}] ${issue.title}. ${issue.detail}`)

  if (report.stoppedAt) continue
  const power = powerStats(build)
  const mem = memoryStats(build)
  const link = gpuLink(build)
  const cooling = coolingStats(build)
  const air = airflowStats(build)
  console.log('  Datos de la simulación:')
  line('Carga', `${Math.round(power.load)} W (de la pared ${Math.round(power.wall)} W; la fuente pierde ${Math.round(power.psuHeat)} W en calor)`)
  line('RAM', `${mem.capacity} GB a ${mem.speed} MT/s, ${mem.channels} canal(es), ${mem.bandwidth.toFixed(1)} GB/s`)
  if (link) line('PCIe gráfica', `${link.gen}.0 x${link.lanes} · ${link.bandwidth.toFixed(1)} GB/s`)
  line('SSD', ssdStats(build).map((ssd) => `${ssd.read} MB/s`).join(', '))
  line('Refrigeración', `${Math.round(cooling.heat)} W de calor / ${cooling.capacity} W de capacidad`)
  line('Aire', `entra ${Math.round(air.intake)} CFM, sale ${Math.round(air.exhaust)} CFM · presión ${air.pressure}`)
}
