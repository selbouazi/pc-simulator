import { createContext, useContext } from 'react'
import { presets } from '../../catalog/presets.ts'
import { computeRig, type Rig } from './rig'

/** El esqueleto del PC que se está dibujando. Lo crea PcModel a partir del montaje del visitante. */
export const RigContext = createContext<Rig>(computeRig(presets.A))

export const useRig = () => useContext(RigContext)
