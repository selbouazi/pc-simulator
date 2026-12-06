/**
 * Código de colores de lo que viaja por pistas y cables.
 * Es fijo en toda la web para que el usuario aprenda a «leer» el PC.
 */
export const flowColors = {
  datos: { color: '#22d3ee', label: 'Datos', shape: 'puntos' },
  instrucciones: { color: '#fb923c', label: 'Instrucciones', shape: 'cápsulas' },
  direcciones: { color: '#facc15', label: 'Direcciones', shape: 'rombos' },
  control: { color: '#f8fafc', label: 'Control y reloj', shape: 'destellos' },
  energia12: { color: '#ef4444', label: 'Energía 12 V', shape: 'línea' },
  energia5: { color: '#c2410c', label: 'Energía 5 V', shape: 'línea' },
  energia33: { color: '#a855f7', label: 'Energía 3,3 V', shape: 'línea' },
} as const

export type FlowKind = keyof typeof flowColors
