import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { coolers, cpus, gpus } from '../src/catalog/index.ts'
import { AMBIENT, CPU_LIMIT, approach, cpuTarget, fanBoost, gpuTarget, totalPower, type Load } from '../src/three/pc/thermal.ts'
import { AND, NOT, OR, XOR, gate, gateOn, GATE_DEMO, halfAdder, logicInputs, INPUT_STEP } from '../src/three/pc/transistorDiagram.ts'

const loads: Load[] = ['baja', 'media', 'maxima']

describe('modelo térmico', () => {
  it('más carga, más temperatura y más consumo, sin pasar nunca del límite', () => {
    for (const cpu of cpus)
      for (const cooler of coolers) {
        const temps = loads.map((load) => cpuTarget(cpu, cooler, null, load).temp)
        assert.ok(temps[0] < temps[1] && temps[1] <= temps[2], `${cpu.name} con ${cooler.name}`)
        assert.ok(temps.every((t) => t > AMBIENT && t <= CPU_LIMIT))
        assert.ok(totalPower(cpu, null, 'baja') < totalPower(cpu, null, 'maxima'))
      }
  })

  it('un disipador pequeño con una CPU de mucho consumo llega al límite y baja la velocidad', () => {
    const hot = [...cpus].sort((a, b) => b.tdp - a.tdp)[0]
    const small = [...coolers].sort((a, b) => a.capacity - b.capacity)[0]
    assert.equal(cpuTarget(hot, small, null, 'maxima').throttling, true)
    const big = [...coolers].sort((a, b) => b.capacity - a.capacity)[0]
    assert.equal(cpuTarget(hot, big, null, 'baja').throttling, false)
  })

  it('la gráfica dedicada se calienta con la carga y los ventiladores aceleran con el calor', () => {
    const gpu = gpus[0]
    assert.ok(gpuTarget(gpu, 'baja') < gpuTarget(gpu, 'maxima'))
    assert.ok(fanBoost(40) < fanBoost(70) && fanBoost(70) < fanBoost(95))
  })

  it('la temperatura se acerca poco a poco a su objetivo', () => {
    const next = approach(40, 80, 1)
    assert.ok(next > 40 && next < 80)
    assert.ok(Math.abs(approach(40, 80, 60) - 80) < 0.01)
  })
})

describe('transistor y puertas lógicas', () => {
  it('las puertas cumplen su tabla de verdad', () => {
    assert.deepEqual([NOT(0), NOT(1)], [1, 0])
    assert.deepEqual([AND(0, 0), AND(0, 1), AND(1, 0), AND(1, 1)], [0, 0, 0, 1])
    assert.deepEqual([OR(0, 0), OR(0, 1), OR(1, 0), OR(1, 1)], [0, 1, 1, 1])
    assert.deepEqual([XOR(0, 0), XOR(0, 1), XOR(1, 0), XOR(1, 1)], [0, 1, 1, 0])
  })

  it('el sumador de 1 bit suma bien', () => {
    for (const a of [0, 1])
      for (const b of [0, 1]) {
        const { sum, carry } = halfAdder(a, b)
        assert.equal(carry * 2 + sum, a + b)
      }
  })

  it('las entradas recorren las cuatro combinaciones', () => {
    const rows = [0, 1, 2, 3].map((i) => logicInputs(i * INPUT_STEP + 0.1))
    assert.deepEqual(rows.map(({ a, b }) => `${a}${b}`), ['00', '01', '10', '11'])
  })

  it('la puerta se enciende sola hasta que se pulsa el botón y luego obedece al botón', () => {
    assert.equal(gateOn(0.1), false)
    assert.equal(gateOn(GATE_DEMO / 2 + 0.1), true)
    gate.at = 5
    gate.on = false
    assert.equal(gateOn(GATE_DEMO / 2 + 0.1), false)
    gate.on = true
    assert.equal(gateOn(0.1), true)
    gate.at = -1
    gate.on = false
  })
})
