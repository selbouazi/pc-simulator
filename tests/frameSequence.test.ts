import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { FRAME_CYCLE, FRAME_STAGES, FRAME_STEPS, frameClock, frameStep, stageIndex, stepProgress } from '../src/three/pc/frameSequence.ts'
import { PIXELS, pixelsDone, RACE_CYCLE } from '../src/three/pc/gpuDiagram.ts'

describe('guion de un fotograma', () => {
  it('los pasos van seguidos y caben en el ciclo', () => {
    const steps = Object.values(FRAME_STEPS)
    for (let i = 1; i < steps.length; i++) assert.equal(steps[i][0], steps[i - 1][1])
    assert.ok(steps[steps.length - 1][1] <= FRAME_CYCLE)
  })

  it('primero llegan los datos, luego las cinco etapas en orden y al final la salida', () => {
    assert.equal(stageIndex(0.5), -1)
    FRAME_STAGES.forEach((stage, i) => assert.equal(stageIndex(FRAME_STEPS[stage.step][0] + 0.1), i))
    assert.equal(stageIndex(FRAME_STEPS.salida[0] + 0.1), FRAME_STAGES.length)
    assert.equal(frameStep(FRAME_CYCLE - 0.01), 'salida')
  })

  it('el reloj da la vuelta y el avance de cada paso va de 0 a 1', () => {
    assert.equal(frameClock(FRAME_CYCLE + 1), 1)
    assert.equal(stepProgress(FRAME_STEPS.raster[0], 'raster'), 0)
    assert.equal(stepProgress(FRAME_STEPS.raster[1], 'raster'), 1)
  })
})

describe('carrera entre la CPU y la GPU', () => {
  it('la GPU termina el fotograma dentro de la vuelta y la CPU con 8 núcleos no', () => {
    const total = PIXELS.cols * PIXELS.rows
    const end = pixelsDone(8, RACE_CYCLE - 0.01)
    assert.equal(end.gpu, total)
    assert.ok(end.cpu < total)
  })

  it('con más núcleos la CPU va más deprisa, pero siempre por detrás de la GPU', () => {
    assert.ok(pixelsDone(16, 2).cpu > pixelsDone(4, 2).cpu)
    assert.ok(pixelsDone(16, 1).cpu < pixelsDone(16, 1).gpu)
  })
})
