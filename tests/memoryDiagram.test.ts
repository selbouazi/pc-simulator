import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { RamKit } from '../src/catalog/types.ts'
import {
  BLOCKS,
  CELLS,
  cellBit,
  cellCharge,
  HDD_SPEED,
  moduleBandwidth,
  NAND_CHIPS,
  READ_THRESHOLD,
  readSeconds,
  REFRESH_CYCLE,
  sinceRefresh,
  stripeChip,
} from '../src/three/pc/memoryDiagram.ts'

test('una celda recién refrescada está llena y nunca baja del umbral de lectura antes del siguiente refresco', () => {
  for (let row = 0; row < CELLS.rows; row++) {
    const refreshed = (row / CELLS.rows) * REFRESH_CYCLE
    assert.ok(cellCharge(row, refreshed + REFRESH_CYCLE) > 0.99)
    for (let t = 0; t < REFRESH_CYCLE * 2; t += 0.05) {
      assert.ok(cellCharge(row, t) > READ_THRESHOLD, `fila ${row}, t ${t}`)
      assert.ok(sinceRefresh(row, t) >= 0 && sinceRefresh(row, t) < REFRESH_CYCLE)
    }
  }
})

test('la carga baja mientras no llega el refresco', () => {
  assert.ok(cellCharge(0, 1) < cellCharge(0, 0.5))
})

test('el patrón de bits tiene unos y ceros', () => {
  let ones = 0
  for (let r = 0; r < CELLS.rows; r++) for (let c = 0; c < CELLS.cols; c++) ones += cellBit(r, c)
  assert.ok(ones > 20 && ones < CELLS.rows * CELLS.cols - 20)
})

test('un módulo DDR5-5600 da unos 45 GB/s', () => {
  const ram = { speed: 5600 } as RamKit
  assert.equal(moduleBandwidth(ram), 44.8)
})

test('el controlador reparte los bloques por turnos y cada chip recibe los mismos', () => {
  const perChip = new Array(NAND_CHIPS).fill(0)
  for (let b = 0; b < BLOCKS; b++) perChip[stripeChip(b)]++
  assert.deepEqual(perChip, new Array(NAND_CHIPS).fill(BLOCKS / NAND_CHIPS))
  assert.notEqual(stripeChip(0), stripeChip(1))
})

test('un disco duro tarda 50 s en leer 10 GB y un SSD de 7 GB/s menos de 2 s', () => {
  assert.equal(readSeconds(HDD_SPEED), 50)
  assert.ok(readSeconds(7000) < 2)
})
