import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { cpus, getCpu } from '../src/catalog/index.ts'
import { cpuTopology } from '../src/catalog/topology.ts'

describe('núcleos e hilos de cada CPU', () => {
  it('cuadran con los núcleos, los hilos y la caché de la ficha', () => {
    for (const cpu of cpus) {
      const t = cpuTopology(cpu)
      assert.equal(t.pCores + t.eCores, cpu.cores, cpu.name)
      assert.equal(t.pCores * t.threadsPerP + t.eCores, cpu.threads, cpu.name)
      if (t.build === 'chiplets') {
        assert.equal(t.ccds.reduce((sum, ccd) => sum + ccd.l3, 0), cpu.l3, cpu.name)
        assert.equal(t.ccds.reduce((sum, ccd) => sum + ccd.cores, 0), cpu.cores, cpu.name)
      }
    }
  })

  it('distingue los tipos de chip', () => {
    assert.deepEqual(cpuTopology(getCpu('cpu-19')), { pCores: 8, eCores: 16, threadsPerP: 2, build: 'monolitico', ccds: [] })
    assert.equal(cpuTopology(getCpu('cpu-21')).build, 'tiles')
    assert.equal(cpuTopology(getCpu('cpu-07')).build, 'monolitico')
    const x3d = cpuTopology(getCpu('cpu-27'))
    assert.deepEqual(
      x3d.ccds.map((ccd) => [ccd.cores, ccd.l3, ccd.vcache]),
      [
        [8, 96, true],
        [8, 32, false],
      ],
    )
  })
})
