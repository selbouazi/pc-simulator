interface Option<T extends string> {
  value: T
  label: string
}

interface SegmentedProps<T extends string> {
  name: string
  legend: string
  /** null si no hay ninguna opción elegida. */
  value: T | null
  options: Option<T>[]
  onChange: (value: T) => void
  /** Color del indicador de la opción elegida. */
  accent?: (value: T) => string
}

/** Grupo de botones de opción con aspecto de interruptor, accesible con teclado. */
export function Segmented<T extends string>({ name, legend, value, options, onChange, accent }: SegmentedProps<T>) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="sr-only">{legend}</legend>
      <div className="flex rounded-lg bg-ink-800/90 p-0.5 ring-1 ring-white/10">
        {options.map((option) => {
          const selected = option.value === value
          return (
            <label
              key={option.value}
              className={`relative cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-flow-datos ${
                selected ? 'bg-ink-600 text-white shadow' : 'text-ink-400 hover:text-ink-100'
              }`}
            >
              <input
                type="radio"
                className="sr-only"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
              />
              {selected && accent && (
                <span
                  className="mr-1.5 inline-block size-1.5 -translate-y-px rounded-full align-middle"
                  style={{ background: accent(option.value) }}
                  aria-hidden="true"
                />
              )}
              {option.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
