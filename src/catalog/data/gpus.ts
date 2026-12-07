import type { Gpu } from '../types.ts'

/** Longitudes y grosores típicos de modelos de fabricantes asociados: varían de una marca a otra. */
export const gpus: Gpu[] = [
  { id: 'gpu-01', name: 'NVIDIA GeForce GT 1030', brand: 'NVIDIA', vram: 2, vramType: 'GDDR5', tdp: 30, power: { pin8: 0, pin16: false }, pcie: { gen: 3, lanes: 4 }, length: 150, slots: 1, recommendedPsu: 300 },
  { id: 'gpu-02', name: 'NVIDIA GeForce GTX 1650', brand: 'NVIDIA', vram: 4, vramType: 'GDDR5', tdp: 75, power: { pin8: 0, pin16: false }, pcie: { gen: 3, lanes: 16 }, length: 200, slots: 2, recommendedPsu: 300 },
  { id: 'gpu-03', name: 'NVIDIA GeForce GTX 1660 Super', brand: 'NVIDIA', vram: 6, vramType: 'GDDR6', tdp: 125, power: { pin8: 1, pin16: false }, pcie: { gen: 3, lanes: 16 }, length: 245, slots: 2, recommendedPsu: 450 },
  { id: 'gpu-04', name: 'AMD Radeon RX 6600', brand: 'AMD', vram: 8, vramType: 'GDDR6', tdp: 132, power: { pin8: 1, pin16: false }, pcie: { gen: 4, lanes: 8 }, length: 240, slots: 2, recommendedPsu: 450 },
  { id: 'gpu-05', name: 'NVIDIA GeForce RTX 3060', brand: 'NVIDIA', vram: 12, vramType: 'GDDR6', tdp: 170, power: { pin8: 1, pin16: false }, pcie: { gen: 4, lanes: 16 }, length: 242, slots: 2, recommendedPsu: 550 },
  { id: 'gpu-06', name: 'NVIDIA GeForce RTX 4060', brand: 'NVIDIA', vram: 8, vramType: 'GDDR6', tdp: 115, power: { pin8: 1, pin16: false }, pcie: { gen: 4, lanes: 8 }, length: 240, slots: 2, recommendedPsu: 450 },
  { id: 'gpu-07', name: 'AMD Radeon RX 7700 XT', brand: 'AMD', vram: 12, vramType: 'GDDR6', tdp: 245, power: { pin8: 2, pin16: false }, pcie: { gen: 4, lanes: 16 }, length: 290, slots: 2.5, recommendedPsu: 700 },
  { id: 'gpu-08', name: 'NVIDIA GeForce RTX 4070 Super', brand: 'NVIDIA', vram: 12, vramType: 'GDDR6X', tdp: 220, power: { pin8: 0, pin16: true }, adapterPin8: 2, pcie: { gen: 4, lanes: 16 }, length: 270, slots: 2.5, recommendedPsu: 650 },
  { id: 'gpu-09', name: 'AMD Radeon RX 7900 XTX', brand: 'AMD', vram: 24, vramType: 'GDDR6', tdp: 355, power: { pin8: 2, pin16: false }, pcie: { gen: 4, lanes: 16 }, length: 320, slots: 3.5, recommendedPsu: 800 },
  { id: 'gpu-10', name: 'NVIDIA GeForce RTX 5090', brand: 'NVIDIA', vram: 32, vramType: 'GDDR7', tdp: 575, power: { pin8: 0, pin16: true }, adapterPin8: 4, pcie: { gen: 5, lanes: 16 }, length: 340, slots: 3.5, recommendedPsu: 1000 },
]
