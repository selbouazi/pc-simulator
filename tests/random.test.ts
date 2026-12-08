import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { checkBuild } from '../src/catalog/compat.ts'
import { randomBuild } from '../src/catalog/random.ts'

/** Generador con semilla para que el test sea repetible. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

describe('PC aleatorio', () => {
  it('siempre sale un montaje sin problemas, como mucho con avisos', () => {
    const rng = seeded(7)
    for (let i = 0; i < 500; i++) {
      const report = checkBuild(randomBuild(rng))
      assert.ok(report.verdict === 'ok' || report.verdict === 'aviso', report.issues.map((issue) => issue.title).join(', '))
    }
  })

  it('no sale siempre el mismo PC', () => {
    const rng = seeded(11)
    const cpus = new Set(Array.from({ length: 50 }, () => randomBuild(rng).cpu))
    assert.ok(cpus.size > 10)
  })
})
