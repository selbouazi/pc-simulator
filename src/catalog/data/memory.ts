import type { RamKit, Ssd } from '../types.ts'

export const ramKits: RamKit[] = [
  { id: 'ram-01', name: 'Kingston ValueRAM 8 GB', type: 'DDR4', capacity: 8, modules: 1, speed: 2666, cl: 19, profile: 'JEDEC', height: 31 },
  { id: 'ram-02', name: 'Crucial 16 GB', type: 'DDR4', capacity: 16, modules: 2, speed: 3200, cl: 22, profile: 'JEDEC', height: 31 },
  { id: 'ram-03', name: 'Corsair Vengeance LPX 16 GB', type: 'DDR4', capacity: 16, modules: 2, speed: 3200, cl: 16, profile: 'XMP', height: 34 },
  { id: 'ram-04', name: 'G.Skill Ripjaws V 32 GB', type: 'DDR4', capacity: 32, modules: 2, speed: 3600, cl: 16, profile: 'XMP', height: 42 },
  { id: 'ram-05', name: 'Corsair Vengeance LPX 64 GB', type: 'DDR4', capacity: 64, modules: 2, speed: 3200, cl: 16, profile: 'XMP', height: 34 },
  { id: 'ram-06', name: 'Kingston Fury Beast 16 GB', type: 'DDR5', capacity: 16, modules: 2, speed: 5200, cl: 40, profile: 'XMP', height: 35 },
  { id: 'ram-07', name: 'Corsair Vengeance 32 GB', type: 'DDR5', capacity: 32, modules: 2, speed: 5600, cl: 36, profile: 'XMP', height: 35 },
  { id: 'ram-08', name: 'G.Skill Trident Z5 RGB 32 GB', type: 'DDR5', capacity: 32, modules: 2, speed: 6000, cl: 30, profile: 'XMP/EXPO', height: 44 },
  { id: 'ram-09', name: 'G.Skill Trident Z5 RGB 64 GB', type: 'DDR5', capacity: 64, modules: 2, speed: 6400, cl: 32, profile: 'XMP/EXPO', height: 44 },
  { id: 'ram-10', name: 'Corsair Vengeance 96 GB', type: 'DDR5', capacity: 96, modules: 2, speed: 6000, cl: 30, profile: 'XMP/EXPO', height: 35 },
]

export const ssds: Ssd[] = [
  { id: 'ssd-01', name: 'Kingston A400', capacity: 240, interface: 'SATA', form: '2.5', read: 500, write: 350 },
  { id: 'ssd-02', name: 'Crucial MX500', capacity: 500, interface: 'SATA', form: '2.5', read: 560, write: 510 },
  { id: 'ssd-03', name: 'WD Blue SN580', capacity: 500, interface: 'NVMe', pcieGen: 4, form: 'M.2', read: 4000, write: 3600 },
  { id: 'ssd-04', name: 'Samsung 970 EVO Plus', capacity: 1000, interface: 'NVMe', pcieGen: 3, form: 'M.2', read: 3500, write: 3300 },
  { id: 'ssd-05', name: 'Samsung 990 Pro', capacity: 2000, interface: 'NVMe', pcieGen: 4, form: 'M.2', read: 7450, write: 6900 },
  { id: 'ssd-06', name: 'Crucial T705', capacity: 4000, interface: 'NVMe', pcieGen: 5, form: 'M.2', read: 14500, write: 12700, heatsink: true },
]
