import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { POST_CHECKS, POST_CYCLE, POST_STEPS, postClock, postScreenOn } from '../src/three/pc/bootSequence.ts'

describe('guion del encendido', () => {
  it('los pasos van seguidos y caben en el ciclo', () => {
    const steps = Object.values(POST_STEPS)
    for (let i = 0; i < steps.length; i++) {
      assert.ok(steps[i][0] < steps[i][1])
      if (i > 0) assert.equal(steps[i][0], steps[i - 1][1])
    }
    assert.ok(steps[steps.length - 1][1] < POST_CYCLE)
  })

  it('el monitor da los OK en orden y solo con imagen', () => {
    const times = POST_CHECKS.map(([, at]) => at)
    assert.deepEqual([...times].sort((a, b) => a - b), times)
    assert.equal(postScreenOn(POST_STEPS.boton[1]), false)
    assert.equal(postScreenOn(times[0]), true)
  })

  it('el reloj vuelve a empezar en cada ciclo', () => {
    assert.equal(postClock(POST_CYCLE + 1.5), 1.5)
    assert.equal(postClock(0), 0)
  })
})
