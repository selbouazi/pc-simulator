import type { ComponentType } from 'react'
import { Corsair4000D } from './cases/Corsair4000D'
import { FractalNorth } from './cases/FractalNorth'
import { GenericCase } from './cases/GenericCase'
import { useRig } from './rigContext'

/** Cajas modeladas a mano, pieza a pieza, a partir de fotos y medidas reales. */
const MODELS: Record<string, ComponentType> = {
  'case-04': FractalNorth,
  'case-05': Corsair4000D,
}

/** La caja elegida: su modelo propio si lo tiene, o la genérica con su ficha visual. */
export function Case() {
  const { parts } = useRig()
  const Model = MODELS[parts.pcCase.id] ?? GenericCase
  return <Model />
}
