import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { crossed, fanLevel } from '../src/audio/sound.ts'

describe('sonido', () => {
  it('detecta cuándo el reloj del ciclo pasa por un instante, también al dar la vuelta', () => {
    assert.equal(crossed(1, 2, 1.5), true)
    assert.equal(crossed(1, 1.4, 1.5), false)
    assert.equal(crossed(9.8, 0.3, 0.15), true)
    assert.equal(crossed(9.8, 0.1, 0.15), false)
    assert.equal(crossed(9.5, 0.1, 9.7), true)
  })

  it('el zumbido de los ventiladores sube con su velocidad y nunca es demasiado fuerte', () => {
    assert.ok(fanLevel(0.5) < fanLevel(2))
    assert.ok(fanLevel(10) <= 0.12)
  })
})
