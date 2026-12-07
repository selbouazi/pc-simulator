import type { ComponentType } from 'react'
import { Corsair4000D, Corsair7000D } from './cases/CorsairAirflow'
import { CoolerMasterNR200P, CoolerMasterQ300L } from './cases/CoolerMaster'
import { FractalMeshify } from './cases/FractalMeshify'
import { FractalNorth } from './cases/FractalNorth'
import { GenericCase } from './cases/GenericCase'
import { BeQuiet500DX, Lancool216, NzxtH5Flow, PhanteksG360A } from './cases/MidTowers'
import { useRig } from './rigContext'

/** Cajas modeladas a mano, pieza a pieza, a partir de fotos y medidas reales. */
const MODELS: Record<string, ComponentType> = {
  'case-01': CoolerMasterNR200P,
  'case-02': CoolerMasterQ300L,
  'case-03': FractalMeshify,
  'case-04': FractalNorth,
  'case-05': Corsair4000D,
  'case-06': NzxtH5Flow,
  'case-07': Lancool216,
  'case-08': PhanteksG360A,
  'case-09': BeQuiet500DX,
  'case-10': Corsair7000D,
}

/** La caja elegida: su modelo propio si lo tiene, o la genérica con su ficha visual. */
export function Case() {
  const { parts } = useRig()
  const Model = MODELS[parts.pcCase.id] ?? GenericCase
  return <Model />
}
