import type { Animation } from '../../types'
import { openProgram } from './openProgram'

/**
 * Registro de animaciones disponibles. Para añadir una nueva
 * ("pulsar una tecla", "arranque del PC"…), crea su archivo de datos
 * en esta carpeta y añádela a la lista.
 */
export const animations: Animation[] = [openProgram]

export const defaultAnimation = openProgram
