import { useEffect, useMemo, useRef, useState } from 'react'
import { checkBuild, severityLabel } from '../../catalog/compat.ts'
import { presetNames } from '../../catalog/presets.ts'
import { useAppStore } from '../../store/useAppStore'
import type { PcId } from '../../types'
import { BuildReport } from './BuildReport'
import { severityStyle } from './severityStyle'
import { categories, type Category } from './categories'
import { FanEditor } from './FanEditor'

const TABS = [...categories.map((category) => ({ key: category.key, label: category.label })), { key: 'fans', label: 'Ventiladores' }]

/** Panel «Monta tu PC»: catálogo por categorías, ajustes de la BIOS e informe de compatibilidad en directo. */
export function Builder() {
  const open = useAppStore((state) => state.builderOpen)
  const setOpen = useAppStore((state) => state.setBuilderOpen)
  const build = useAppStore((state) => state.build)
  const preset = useAppStore((state) => state.preset)
  const setBuild = useAppStore((state) => state.setBuild)
  const loadPreset = useAppStore((state) => state.loadPreset)
  const [tab, setTab] = useState('cpu')
  const panel = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    panel.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  if (!open) return null
  const category = categories.find((item) => item.key === tab)

  return (
    <aside
      ref={panel}
      tabIndex={-1}
      aria-labelledby="montador-titulo"
      className="glass fixed inset-y-0 right-0 z-40 flex w-full flex-col outline-none sm:w-[min(560px,100vw)] sm:rounded-l-2xl"
    >
      <header className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <h2 id="montador-titulo" className="mr-auto text-base font-semibold text-white">
          Monta tu PC
        </h2>
        {(['A', 'B'] as PcId[]).map((pc) => (
          <button
            key={pc}
            type="button"
            onClick={() => loadPreset(pc)}
            aria-pressed={preset === pc}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 ring-white/10 ${preset === pc ? 'bg-ink-600 text-white' : 'bg-ink-800/90 text-ink-200 hover:bg-ink-700'}`}
          >
            {presetNames[pc].split(' · ')[0]}
          </button>
        ))}
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-200 hover:bg-ink-700" aria-label="Cerrar el montador">
          ✕
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
        <BuildReport build={build} />

        <div className="mt-4 flex flex-wrap gap-3 text-xs text-ink-200">
          <label className="flex items-center gap-1.5">
            <input type="checkbox" className="accent-cyan-400" checked={build.memoryProfile} onChange={(event) => setBuild({ memoryProfile: event.target.checked })} />
            Perfil XMP/EXPO activado
          </label>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" className="accent-cyan-400" checked={build.biosUpdated} onChange={(event) => setBuild({ biosUpdated: event.target.checked })} />
            BIOS actualizada
          </label>
        </div>

        <div role="tablist" aria-label="Categorías de piezas" className="mt-4 flex flex-wrap gap-1">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              aria-controls="montador-lista"
              onClick={() => setTab(item.key)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold ${tab === item.key ? 'bg-ink-600 text-white' : 'bg-ink-800/90 text-ink-400 hover:text-ink-100'}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div id="montador-lista" role="tabpanel" className="mt-3 pb-6">
          {category ? (
            <PartList category={category} />
          ) : (
            <FanEditor build={build} onChange={(fans) => setBuild({ fans })} />
          )}
        </div>
      </div>
    </aside>
  )
}

/** Lista de piezas de una categoría. Cada una muestra qué pasaría con el montaje si se eligiera. */
function PartList({ category }: { category: Category }) {
  const build = useAppStore((state) => state.build)
  const setBuild = useAppStore((state) => state.setBuild)
  const entries = useMemo(() => {
    const list: { id: string | null; name: string; specs: string }[] = category.noneLabel ? [{ id: null, name: category.noneLabel, specs: '' }] : []
    return [...list, ...category.items].map((item) => ({
      ...item,
      selected: category.isSelected(build, item.id),
      verdict: checkBuild({ ...build, ...category.apply(build, item.id) }).verdict,
    }))
  }, [build, category])

  return (
    <ul className="space-y-1.5">
      {entries.map((item) => (
        <li key={item.id ?? 'ninguna'}>
          <button
            type="button"
            aria-pressed={item.selected}
            onClick={() => setBuild(category.apply(build, item.id))}
            className={`w-full rounded-lg p-2.5 text-left ring-1 transition-colors ${
              item.selected ? 'bg-ink-700 ring-flow-datos/70' : 'bg-ink-900/70 ring-white/5 hover:bg-ink-800'
            }`}
          >
            <span className="flex items-start gap-2">
              <span className="mr-auto text-sm font-semibold text-white">
                {category.multiple && <span className="mr-1.5 text-flow-datos">{item.selected ? '☑' : '☐'}</span>}
                {item.name}
              </span>
              <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${severityStyle[item.verdict]}`}>{severityLabel[item.verdict]}</span>
            </span>
            {item.specs && <span className="mt-0.5 block text-xs text-ink-400">{item.specs}</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}
