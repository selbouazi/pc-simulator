import { useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import type { Level, PcId, Quality, Speed } from '../types'
import { Segmented } from './Segmented'

const pcAccent = (pc: PcId) => (pc === 'A' ? 'var(--color-pc-a)' : 'var(--color-pc-b)')

export function TopBar() {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const pc = useAppStore((s) => s.pc)
  const setPc = useAppStore((s) => s.setPc)
  const paused = useAppStore((s) => s.paused)
  const togglePaused = useAppStore((s) => s.togglePaused)

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 p-3 sm:p-4">
      <div className="glass pointer-events-auto mx-auto flex max-w-7xl flex-wrap items-center gap-2 rounded-xl px-3 py-2 sm:gap-3">
        <p className="mr-auto flex items-center gap-2 text-sm font-semibold tracking-tight">
          <span className="grid size-6 place-items-center rounded-md bg-ink-700 ring-1 ring-white/10" aria-hidden="true">
            <span className="size-2.5 rounded-sm bg-flow-datos" />
          </span>
          <span className="hidden sm:inline">Cómo funciona un PC por dentro</span>
          <span className="sm:hidden">PC por dentro</span>
        </p>

        <Segmented<PcId>
          name="pc"
          legend="Elige el PC"
          value={pc}
          onChange={setPc}
          accent={pcAccent}
          options={[
            { value: 'A', label: 'PC A · iGPU' },
            { value: 'B', label: 'PC B · GPU dedicada' },
          ]}
        />

        <div className="hidden items-center gap-2 lg:flex">
          <SecondaryControls />
        </div>

        <button
          type="button"
          onClick={togglePaused}
          aria-pressed={paused}
          className="rounded-lg bg-ink-800/90 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/10 hover:bg-ink-700"
        >
          {paused ? '▶ Reanudar' : '❚❚ Pausa'}
        </button>

        <button
          type="button"
          className="rounded-lg bg-ink-800/90 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/10 hover:bg-ink-700 lg:hidden"
          aria-expanded={settingsOpen}
          aria-controls="ajustes"
          onClick={() => setSettingsOpen((open) => !open)}
        >
          Ajustes
        </button>
      </div>

      {settingsOpen && (
        <div id="ajustes" className="glass pointer-events-auto mx-auto mt-2 flex max-w-7xl flex-wrap gap-3 rounded-xl p-3 lg:hidden">
          <SecondaryControls />
        </div>
      )}
    </header>
  )
}

function SecondaryControls() {
  const level = useAppStore((s) => s.level)
  const setLevel = useAppStore((s) => s.setLevel)
  const speed = useAppStore((s) => s.speed)
  const setSpeed = useAppStore((s) => s.setSpeed)
  const quality = useAppStore((s) => s.quality)
  const setQuality = useAppStore((s) => s.setQuality)
  const sound = useAppStore((s) => s.sound)
  const toggleSound = useAppStore((s) => s.toggleSound)

  return (
    <>
      <Segmented<Level>
        name="nivel"
        legend="Nivel de explicación"
        value={level}
        onChange={setLevel}
        options={[
          { value: 'simple', label: 'Simple' },
          { value: 'tecnico', label: 'Técnico' },
        ]}
      />
      <Segmented<Speed>
        name="velocidad"
        legend="Velocidad de la animación"
        value={speed}
        onChange={setSpeed}
        options={[
          { value: 'lento', label: 'Lento' },
          { value: 'normal', label: 'Normal' },
          { value: 'real', label: 'Real' },
        ]}
      />
      <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-400">
        Calidad
        <select
          value={quality}
          onChange={(event) => setQuality(event.target.value as Quality)}
          className="rounded-lg bg-ink-800 px-2 py-1.5 text-ink-100 ring-1 ring-white/10"
        >
          <option value="auto">Auto</option>
          <option value="alta">Alta</option>
          <option value="baja">Baja</option>
        </select>
      </label>
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={sound}
        className="rounded-lg bg-ink-800/90 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/10 hover:bg-ink-700"
      >
        {sound ? 'Sonido: sí' : 'Sonido: no'}
      </button>
    </>
  )
}
