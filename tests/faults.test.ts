import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { presets } from '../src/catalog/presets.ts'
import type { Build } from '../src/catalog/types.ts'
import { FAULT_DEMOS, buildFaults, faultInScene } from '../src/data/faults.ts'

const fromA = (changes: Partial<Build>): Build => ({ ...presets.A, ...changes })

describe('fallos que se ven en el monitor', () => {
  it('los montajes de ejemplo no se quedan sin imagen ni se apagan', () => {
    for (const build of [presets.A, presets.B]) {
      const kinds = buildFaults(build).map((fault) => fault.kind)
      assert.ok(!kinds.includes('sin-imagen'))
      assert.ok(!kinds.includes('apagon'))
    }
  })

  it('una CPU que no encaja deja el monitor sin señal', () => {
    const faults = buildFaults(fromA({ cpu: 'cpu-06' }))
    assert.equal(faults[0]?.kind, 'sin-imagen')
  })

  it('el fallo simulado manda en sus escenas y fuera de ellas se ve el del montaje', () => {
    const demo = FAULT_DEMOS.find((item) => item.kind === 'apagon') ?? null
    const real = buildFaults(fromA({ cpu: 'cpu-06' }))
    assert.equal(faultInScene('grafica', demo, real)?.simulated, true)
    assert.equal(faultInScene('post', demo, real)?.fault.kind, 'sin-imagen')
    assert.equal(faultInScene('post', demo, real)?.simulated, false)
    assert.equal(faultInScene('ram', demo, real), null)
  })
})
