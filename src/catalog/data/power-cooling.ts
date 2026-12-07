import type { Cooler, Fan, Psu } from '../types.ts'

/** Eficiencia al 50 % de carga según la certificación 80 PLUS (norma de 115 V). */
export const efficiencyByCertification = { White: 0.8, Bronze: 0.85, Gold: 0.9, Platinum: 0.92, Titanium: 0.94 } as const

export const psus: Psu[] = [
  { id: 'psu-01', name: 'EVGA 600 W1', watts: 600, certification: 'White', efficiency: 0.8, pin8: 1, pin16: false, size: 'ATX', modular: false },
  { id: 'psu-02', name: 'Corsair SF450 Platinum', watts: 450, certification: 'Platinum', efficiency: 0.92, pin8: 1, pin16: false, size: 'SFX', modular: true },
  { id: 'psu-03', name: 'Corsair CX650', watts: 650, certification: 'Bronze', efficiency: 0.85, pin8: 2, pin16: false, size: 'ATX', modular: false },
  { id: 'psu-04', name: 'Corsair RM650', watts: 650, certification: 'Gold', efficiency: 0.9, pin8: 2, pin16: false, size: 'ATX', modular: true },
  { id: 'psu-05', name: 'Seasonic Prime TX-650', watts: 650, certification: 'Titanium', efficiency: 0.94, pin8: 4, pin16: false, size: 'ATX', modular: true },
  { id: 'psu-06', name: 'Corsair SF750 Platinum', watts: 750, certification: 'Platinum', efficiency: 0.92, pin8: 2, pin16: false, size: 'SFX', modular: true },
  { id: 'psu-07', name: 'be quiet! Straight Power 11 750 W', watts: 750, certification: 'Platinum', efficiency: 0.92, pin8: 4, pin16: false, size: 'ATX', modular: true },
  { id: 'psu-08', name: 'Corsair RM850x', watts: 850, certification: 'Gold', efficiency: 0.9, pin8: 3, pin16: true, size: 'ATX', modular: true },
  { id: 'psu-09', name: 'Corsair HX1000i', watts: 1000, certification: 'Platinum', efficiency: 0.92, pin8: 4, pin16: true, size: 'ATX', modular: true },
  { id: 'psu-10', name: 'Corsair AX1600i', watts: 1600, certification: 'Titanium', efficiency: 0.94, pin8: 8, pin16: false, size: 'ATX', modular: true },
]

const ALL_SOCKETS: Cooler['sockets'] = ['AM4', 'AM5', 'LGA1700', 'LGA1851']

export const coolers: Cooler[] = [
  // AM5 mantiene los anclajes de AM4, y LGA1851 los de LGA1700: los disipadores de serie montan en ambos.
  { id: 'cool-01', name: 'Intel Laminar RM1 (de serie)', type: 'bajo-perfil', fans: [{ size: 90, count: 1 }], height: 55, capacity: 65, sockets: ['LGA1700', 'LGA1851'] },
  { id: 'cool-02', name: 'AMD Wraith Stealth (de serie)', type: 'bajo-perfil', fans: [{ size: 92, count: 1 }], height: 54, capacity: 65, sockets: ['AM4', 'AM5'] },
  { id: 'cool-03', name: 'Noctua NH-L9x65', type: 'bajo-perfil', fans: [{ size: 92, count: 1 }], height: 65, capacity: 95, sockets: ALL_SOCKETS },
  { id: 'cool-04', name: 'Cooler Master Hyper 212 Black Edition', type: 'torre', fans: [{ size: 120, count: 1 }], height: 159, capacity: 150, sockets: ALL_SOCKETS },
  { id: 'cool-05', name: 'Noctua NH-U12S', type: 'torre', fans: [{ size: 120, count: 1 }], height: 158, capacity: 160, sockets: ALL_SOCKETS },
  { id: 'cool-06', name: 'Thermalright Peerless Assassin 120 SE', type: 'doble-torre', fans: [{ size: 120, count: 2 }], height: 155, capacity: 240, sockets: ALL_SOCKETS, ramClearance: 52 },
  { id: 'cool-07', name: 'Noctua NH-D15', type: 'doble-torre', fans: [{ size: 140, count: 2 }], height: 165, capacity: 250, sockets: ALL_SOCKETS, ramClearance: 32 },
  { id: 'cool-08', name: 'be quiet! Dark Rock Pro 5', type: 'doble-torre', fans: [{ size: 135, count: 1 }, { size: 120, count: 1 }], height: 168, capacity: 270, sockets: ALL_SOCKETS, ramClearance: 40 },
  { id: 'cool-09', name: 'Arctic Liquid Freezer III 240', type: 'liquida', fans: [{ size: 120, count: 2 }], radiator: 240, capacity: 280, sockets: ALL_SOCKETS },
  { id: 'cool-10', name: 'NZXT Kraken Elite 360', type: 'liquida', fans: [{ size: 120, count: 3 }], radiator: 360, capacity: 350, sockets: ALL_SOCKETS },
]

export const fans: Fan[] = [
  { id: 'fan-01', name: 'Arctic P12', size: 120, rpm: 1800, cfm: 56 },
  { id: 'fan-02', name: 'Arctic P14 PWM', size: 140, rpm: 1700, cfm: 72 },
  { id: 'fan-03', name: 'Noctua NF-A12x25 PWM', size: 120, rpm: 2000, cfm: 60 },
  { id: 'fan-04', name: 'Noctua NF-A14 PWM', size: 140, rpm: 1500, cfm: 82 },
  { id: 'fan-05', name: 'Thermalright TL-C12C', size: 120, rpm: 1550, cfm: 66 },
]
