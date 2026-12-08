import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { LAYERS, PROGRAM_CYCLE, PROGRAM_STEPS, WINDOW_AT, activeLayer, programClock, programStart } from '../src/three/pc/programSequence.ts'

describe('guion de abrir un programa', () => {
  it('los pasos van seguidos y la ventana se abre al final', () => {
    const steps = Object.values(PROGRAM_STEPS)
    for (let i = 1; i < steps.length; i++) assert.equal(steps[i][0], steps[i - 1][1])
    assert.ok(WINDOW_AT > PROGRAM_STEPS.ejecutar[1] && WINDOW_AT < PROGRAM_CYCLE)
  })

  it('la orden baja capa a capa hasta el SSD y los datos suben de vuelta', () => {
    const down = activeLayer(PROGRAM_STEPS.orden[1] - 0.01)
    assert.deepEqual(down, { index: LAYERS.length - 1, direction: 'baja' })
    const up = activeLayer(WINDOW_AT - 0.01)
    assert.deepEqual(up, { index: 0, direction: 'sube' })
    assert.equal(activeLayer(WINDOW_AT + 0.5), null)
  })

  it('el botón vuelve a empezar desde el doble clic', () => {
    programStart.at = 42
    assert.equal(programClock(42), 0)
    assert.equal(programClock(42 + PROGRAM_CYCLE + 1), 1)
    programStart.at = 0
  })
})
