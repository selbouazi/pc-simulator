import { checkBuild, severityLabel } from '../../catalog/compat.ts'
import { airflowStats, coolingStats, gpuLink, memoryStats, powerStats, ssdStats } from '../../catalog/stats.ts'
import type { Build } from '../../catalog/types.ts'
import { severityStyle } from './severityStyle'

/** Veredicto de compatibilidad, lista de problemas y datos de la simulación del montaje. */
export function BuildReport({ build }: { build: Build }) {
  const report = checkBuild(build)
  const stats = report.stoppedAt ? null : collectStats(build)

  return (
    <section aria-labelledby="informe" className="space-y-3">
      <h3 id="informe" className={`rounded-lg px-3 py-2 text-sm font-semibold ring-1 ${severityStyle[report.verdict]}`}>
        {severityLabel[report.verdict]}
        {report.stoppedAt && <span className="font-normal opacity-80"> · falla en la etapa de {report.stoppedAt}</span>}
      </h3>

      {report.issues.length > 0 && (
        <ul className="space-y-2">
          {report.issues.map((issue, i) => (
            <li key={`${issue.rule}-${i}`} className="rounded-lg bg-ink-900/70 p-2.5 text-xs leading-snug ring-1 ring-white/5">
              <span className={`mr-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${severityStyle[issue.severity]}`}>
                {severityLabel[issue.severity]}
              </span>
              <span className="font-semibold text-white">{issue.title}.</span> <span className="text-ink-200">{issue.detail}</span>
            </li>
          ))}
        </ul>
      )}

      {stats && (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg bg-ink-900/70 p-3 text-xs ring-1 ring-white/5">
          {stats.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[10px] font-semibold tracking-wide text-ink-400 uppercase">{label}</dt>
              <dd className="font-mono text-ink-100">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}

function collectStats(build: Build): [string, string][] {
  const power = powerStats(build)
  const mem = memoryStats(build)
  const link = gpuLink(build)
  const cooling = coolingStats(build)
  const air = airflowStats(build)
  return [
    ['Carga', `${Math.round(power.load)} W`],
    ['Desde el enchufe', `${Math.round(power.wall)} W (${Math.round(power.psuHeat)} W en calor)`],
    ['Fuente recomendada', `${power.recommended} W`],
    ['RAM', `${mem.speed} MT/s · ${mem.channels === 2 ? 'doble canal' : 'canal simple'}`],
    ['Ancho de banda RAM', `${mem.bandwidth.toFixed(1)} GB/s`],
    ['Gráfica', link ? `PCIe ${link.gen}.0 x${link.lanes} · ${link.bandwidth.toFixed(1)} GB/s` : 'integrada (RAM compartida)'],
    ['SSD', ssdStats(build).map((ssd) => `${ssd.read} MB/s`).join(' · ')],
    ['CPU', `${Math.round(cooling.heat)} W / ${cooling.capacity} W de disipador${cooling.throttling ? ` · ~${Math.round(cooling.performance * 100)} %` : ''}`],
    ['Aire', `${Math.round(air.intake)} entra / ${Math.round(air.exhaust)} sale (CFM)`],
    ['Presión', air.pressure],
  ]
}
