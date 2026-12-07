import { catalog, getCase } from '../../catalog/index.ts'
import type { Build, FanMount, FanPosition } from '../../catalog/types.ts'

/** Ventiladores de la caja: modelo, hueco, si meten o sacan aire y velocidad. */
export function FanEditor({ build, onChange }: { build: Build; onChange: (fans: FanMount[]) => void }) {
  const pcCase = getCase(build.pcCase)
  const positions = pcCase.fanSlots.map((slot) => slot.position)
  const update = (index: number, changes: Partial<FanMount>) => onChange(build.fans.map((fan, i) => (i === index ? { ...fan, ...changes } : fan)))
  const select = 'min-w-0 rounded-md bg-ink-800 px-1.5 py-1 text-xs text-ink-100 ring-1 ring-white/10'

  return (
    <div className="space-y-2">
      <p className="text-xs text-ink-400">
        Huecos de esta caja: {pcCase.fanSlots.map((slot) => `${slot.position} ${slot.count} × ${slot.sizes.join('/')} mm`).join(' · ')}
      </p>
      {build.fans.map((fan, index) => (
        <fieldset key={index} className="grid grid-cols-[1fr_auto] gap-1.5 rounded-lg bg-ink-900/70 p-2 ring-1 ring-white/5">
          <legend className="sr-only">Ventilador {index + 1}</legend>
          <select aria-label="Modelo" className={select} value={fan.fan} onChange={(event) => update(index, { fan: event.target.value })}>
            {catalog.fans.filter((item) => !item.caseId || item.caseId === build.pcCase || item.id === fan.fan).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.size} mm · {item.cfm} CFM
              </option>
            ))}
          </select>
          <button type="button" className="rounded-md px-2 text-xs text-ink-400 hover:text-red-300" onClick={() => onChange(build.fans.filter((_, i) => i !== index))}>
            Quitar
          </button>
          <div className="col-span-2 flex flex-wrap items-center gap-1.5">
            <select aria-label="Posición" className={select} value={fan.position} onChange={(event) => update(index, { position: event.target.value as FanPosition })}>
              {[...new Set([...positions, fan.position])].map((position) => (
                <option key={position} value={position}>
                  {position}
                </option>
              ))}
            </select>
            <select
              aria-label="Dirección"
              className={select}
              value={fan.direction}
              onChange={(event) => update(index, { direction: event.target.value as FanMount['direction'] })}
            >
              <option value="entrada">mete aire</option>
              <option value="salida">saca aire</option>
            </select>
            <label className="flex flex-1 items-center gap-1.5 text-xs text-ink-400">
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={fan.speed}
                onChange={(event) => update(index, { speed: Number(event.target.value) })}
                className="min-w-16 flex-1 accent-cyan-400"
              />
              <span className="w-9 font-mono text-ink-100">{fan.speed} %</span>
            </label>
          </div>
        </fieldset>
      ))}
      <button
        type="button"
        className="w-full rounded-lg border border-dashed border-white/15 py-1.5 text-xs font-semibold text-ink-200 hover:border-flow-datos hover:text-white"
        onClick={() => onChange([...build.fans, { fan: 'fan-01', position: positions[0], direction: 'entrada', speed: 60 }])}
      >
        + Añadir ventilador
      </button>
    </div>
  )
}
