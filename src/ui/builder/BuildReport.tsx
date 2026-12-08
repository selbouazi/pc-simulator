import { useState } from 'react'
import { severityLabel, severityOrder, type Report, type Severity } from '../../catalog/compat.ts'
import { airflowStats, coolingStats, memoryStats, powerStats } from '../../catalog/stats.ts'
import type { Build } from '../../catalog/types.ts'
import { BUILDER_LAYOUT } from './steps'
import { severityStyle } from './severityStyle'

/** Las tres luces del semáforo y cuándo se encienden. */
const LIGHTS: { on: (verdict: Severity | 'ok') => boolean; color: string; label: string }[] = [
  { on: (v) => v === 'no-monta' || v === 'no-arranca', color: 'bg-red-500 shadow-[0_0_10px] shadow-red-500/80', label: 'rojo' },
  { on: (v) => v === 'limites' || v === 'aviso', color: 'bg-amber-300 shadow-[0_0_10px] shadow-amber-300/80', label: 'ámbar' },
  { on: (v) => v === 'ok', color: 'bg-emerald-400 shadow-[0_0_10px] shadow-emerald-400/80', label: 'verde' },
]

/**
 * Tira de abajo del montador: semáforo con el veredicto, cuántos problemas hay de cada tipo y las cifras clave.
 * Al pulsarla se despliega la lista de problemas con su explicación.
 */
export function BuildReport({ build, report }: { build: Build; report: Report }) {
  const [open, setOpen] = useState(false)
  const stats = report.stoppedAt ? null : keyStats(build)
  const counts = severityOrder.map((severity) => [severity, report.issues.filter((issue) => issue.severity === severity).length] as const).filter(([, n]) => n > 0)

  return (
    <footer className="pointer-events-auto relative">
      {open && report.issues.length > 0 && (
        <ul id="problemas" className="glass absolute inset-x-3 bottom-full mb-2 max-h-[40vh] space-y-2 overflow-y-auto rounded-xl p-3 lg:right-auto lg:left-1/2 lg:w-[min(720px,calc(100vw-2rem))] lg:-translate-x-1/2">
          {report.issues.map((issue, i) => (
            <li key={`${issue.rule}-${i}`} className="rounded-lg bg-ink-900/70 p-2.5 text-xs leading-snug ring-1 ring-white/5">
              <span className={`mr-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${severityStyle[issue.severity]}`}>{severityLabel[issue.severity]}</span>
              <span className="font-semibold text-white">{issue.title}.</span> <span className="text-ink-200">{issue.detail}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="glass flex items-center gap-4 overflow-x-auto border-t border-white/10 px-4" style={{ height: BUILDER_LAYOUT.bottom }}>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          disabled={report.issues.length === 0}
          aria-expanded={open}
          aria-controls="problemas"
          className="flex shrink-0 items-center gap-3 rounded-lg px-2 py-1.5 text-left enabled:hover:bg-ink-800/80"
        >
          <span className="flex gap-1 rounded-full bg-ink-950/80 px-1.5 py-1 ring-1 ring-white/10" aria-hidden="true">
            {LIGHTS.map((light) => (
              <span key={light.label} className={`size-2.5 rounded-full ${light.on(report.verdict) ? light.color : 'bg-ink-700'}`} />
            ))}
          </span>
          <span>
            <span className="block text-sm font-semibold text-white">
              {severityLabel[report.verdict]}
              {report.stoppedAt && <span className="font-normal text-ink-300"> · falla al {report.stoppedAt === 'montaje' ? 'montarlo' : 'arrancar'}</span>}
            </span>
            <span className="flex gap-1">
              {counts.length === 0 ? (
                <span className="text-[11px] text-ink-400">Sin problemas</span>
              ) : (
                counts.map(([severity, n]) => (
                  <span key={severity} className={`rounded px-1 text-[10px] font-semibold ring-1 ${severityStyle[severity]}`}>
                    {n} {severityLabel[severity].toLowerCase()}
                  </span>
                ))
              )}
              {counts.length > 0 && <span className="text-[10px] text-ink-400">{open ? '▾ ocultar' : '▴ ver'}</span>}
            </span>
          </span>
        </button>

        {stats && (
          <dl className="flex shrink-0 gap-5 text-xs">
            {stats.map(([label, value, warn]) => (
              <div key={label}>
                <dt className="text-[10px] font-semibold tracking-wide text-ink-400 uppercase">{label}</dt>
                <dd className={`font-mono ${warn ? 'text-amber-200' : 'text-ink-100'}`}>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </footer>
  )
}

/** Cifras clave del montaje: [etiqueta, valor, si conviene vigilarla]. */
function keyStats(build: Build): [string, string, boolean][] {
  const power = powerStats(build)
  const mem = memoryStats(build)
  const cooling = coolingStats(build)
  const air = airflowStats(build)
  return [
    ['Consumo', `${Math.round(power.load)} W`, false],
    ['Fuente', `${power.recommended} W recomendada`, false],
    ['CPU', cooling.throttling ? `${Math.round(cooling.performance * 100)} % (se calienta)` : `${Math.round(cooling.heat)} / ${cooling.capacity} W`, cooling.throttling],
    ['RAM', `${mem.speed} MT/s · ${mem.channels === 2 ? 'doble canal' : 'canal simple'}`, mem.channels !== 2],
    ['Aire', `${Math.round(air.intake)} entra / ${Math.round(air.exhaust)} sale`, air.pressure === 'sin flujo'],
  ]
}
