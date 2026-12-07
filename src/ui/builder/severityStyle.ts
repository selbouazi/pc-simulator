import type { Severity } from '../../catalog/compat.ts'

/** Colores de cada gravedad: rojo no se monta, naranja no arranca, ámbar con límites, azul aviso y verde correcto. */
export const severityStyle: Record<Severity | 'ok', string> = {
  'no-monta': 'bg-red-500/15 text-red-300 ring-red-500/40',
  'no-arranca': 'bg-orange-500/15 text-orange-300 ring-orange-500/40',
  limites: 'bg-amber-400/15 text-amber-200 ring-amber-400/40',
  aviso: 'bg-sky-400/15 text-sky-200 ring-sky-400/40',
  ok: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/40',
}
