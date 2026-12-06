import { partOrder, parts } from '../../data/parts'
import { useAppStore } from '../../store/useAppStore'
import { cardElement, labelElements } from './layout'

/**
 * Etiquetas flotantes y tarjeta de la pieza señalada. Son HTML normal encima del lienzo:
 * la escena 3D solo actualiza su posición y visibilidad en cada fotograma.
 */
export function PartLabels() {
  const hovered = useAppStore((state) => state.hoveredPart)
  const pc = useAppStore((state) => state.pc)
  const info = hovered ? parts[hovered] : null

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {partOrder.map((id) => (
        <div
          key={id}
          ref={(root) => {
            const analogy = root?.querySelector('span')
            if (root && analogy) labelElements.set(id, { root, analogy })
            else labelElements.delete(id)
          }}
          data-visible="false"
          className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-white/15 bg-ink-950/80 px-2.5 py-1 text-[11px] font-medium text-ink-100 shadow-lg backdrop-blur-sm transition-opacity duration-300 data-[visible=false]:opacity-0"
        >
          {parts[id].name.replace(/ \(.*\)$/, '')}
          <span className="text-flow-instrucciones" style={{ display: 'none' }}>
            {' '}
            · {parts[id].analogy}
          </span>
        </div>
      ))}

      <div
        ref={(el) => {
          cardElement.current = el
        }}
        className="absolute"
      >
        {info && hovered && (
          <div className="glass mt-3 ml-4 w-64 rounded-xl p-3 text-left text-ink-100 shadow-2xl">
            <p className="text-sm font-semibold text-white">{info.name}</p>
            <p className="mt-1 text-xs leading-snug">{info.role}</p>
            {info.perPc && (
              <p className="mt-1.5 text-xs leading-snug" style={{ color: pc === 'A' ? 'var(--color-pc-a)' : 'var(--color-pc-b)' }}>
                PC {pc}: {info.perPc[pc]}
              </p>
            )}
            <p className="mt-1.5 text-xs leading-snug text-ink-400">
              <span className="font-semibold text-ink-200">Curiosidad: </span>
              {info.fact}
            </p>
            <p className="mt-2 text-[11px] text-flow-datos">Pulsa para ir a su escena →</p>
          </div>
        )}
      </div>
    </div>
  )
}
