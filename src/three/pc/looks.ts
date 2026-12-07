/**
 * Aspecto de cada modelo del catálogo, sacado de fotos de las piezas reales: colores, forma de las cubiertas,
 * tipo de frontal, luces… Los modelos 3D combinan estas fichas con las medidas del esqueleto (rig.ts),
 * así que cada pieza se reconoce y no es solo «la misma con otro tamaño».
 */

export interface FanLook {
  frame: string
  blades: string
  bladeCount: number
  /** Anchura de las aspas respecto a la normal (las Arctic P son muy anchas). */
  bladeWidth?: number
  /** Aro de luz ARGB por fuera. */
  ring?: string
  /** Segundo aro de luz alrededor del buje (Lian Li). */
  innerRing?: string
  /** Buje que se ilumina (aspas translúcidas con LED en el centro). */
  hubLight?: string
  /** Aletas antivórtice en las esquinas del marco (AirGuide de Corsair). */
  vanes?: boolean
  /** Color de la pegatina del buje. */
  hub?: string
  /** Marca impresa en la pegatina del buje. */
  hubText?: Badge
  /** Tacos de goma antivibración en las esquinas (Noctua). */
  pads?: string
}

const BLACK_FAN: FanLook = { frame: '#141619', blades: '#1a1c20', bladeCount: 7 }
/** Noctua: marco beis, aspas marrones, tacos de goma marrones y su pegatina en el buje. */
const NOCTUA_FAN: FanLook = { frame: '#d6c1a3', blades: '#6d4a3a', bladeCount: 7, hub: '#d6c1a3', hubText: { text: 'NOCTUA', color: '#5a3b2e', weight: 800, spacing: 0.08 }, pads: '#7a5141' }
const NOCTUA_BLACK: FanLook = { frame: '#1b1b1d', blades: '#232326', bladeCount: 7, pads: '#141416' }
const ARCTIC_TEXT: Badge = { text: 'ARCTIC', color: '#e5e7eb', weight: 800, spacing: 0.1 }
const FRACTAL_TEXT: Badge = { text: 'FRACTAL', color: '#111214', weight: 700, spacing: 0.1 }
const CORSAIR_TEXT: Badge = { text: 'CORSAIR', color: '#9ca3af', weight: 800, spacing: 0.12 }
const LIAN_LI_TEXT: Badge = { text: 'LIAN LI', color: '#c9ccd1', weight: 800, spacing: 0.1 }

export const fanLooks: Record<string, FanLook> = {
  // Arctic P: cinco aspas muy anchas, pensadas para empujar el aire a presión.
  'fan-01': { frame: '#121315', blades: '#17181b', bladeCount: 5, bladeWidth: 1.25, hub: '#17181b', hubText: ARCTIC_TEXT },
  'fan-02': { frame: '#121315', blades: '#17181b', bladeCount: 5, bladeWidth: 1.25, hub: '#17181b', hubText: ARCTIC_TEXT },
  // Las A12x25 llevan nueve aspas; las A14, siete.
  'fan-03': { ...NOCTUA_FAN, bladeCount: 9 },
  'fan-04': NOCTUA_FAN,
  // Aspas blancas translúcidas con luz y aro ARGB.
  'fan-05': { frame: '#141619', blades: '#e8ecf2', bladeCount: 9, ring: '#8ab4ff' },
  // De serie con las cajas.
  'fan-06': { frame: '#111214', blades: '#141518', bladeCount: 7, hub: '#2b2d31', hubText: { text: 'COOLER MASTER', color: '#c9ccd1', weight: 700, spacing: 0.06 } },
  'fan-07': { frame: '#121315', blades: '#17181b', bladeCount: 7, hub: '#1c1d20', hubText: { text: 'COOLER MASTER', color: '#9ca3af', weight: 700, spacing: 0.06 } },
  'fan-08': { frame: '#0e0f10', blades: '#141516', bladeCount: 7, hub: '#e5e7eb', hubText: FRACTAL_TEXT },
  'fan-09': { frame: '#0e0f10', blades: '#141516', bladeCount: 7, hub: '#e5e7eb', hubText: FRACTAL_TEXT },
  'fan-10': { frame: '#101010', blades: '#151515', bladeCount: 9, hub: '#1c1c1c', hubText: { ...FRACTAL_TEXT, color: '#9ca3af' } },
  'fan-11': { frame: '#0f1012', blades: '#141518', bladeCount: 9, vanes: true, hub: '#1a1b1d', hubText: CORSAIR_TEXT },
  'fan-12': { frame: '#111214', blades: '#16171a', bladeCount: 7, hub: '#1f2023', hubText: { text: 'NZXT', color: '#f3f4f6', weight: 800, spacing: 0.14 } },
  'fan-13': { frame: '#0f1012', blades: '#1d1f24', bladeCount: 9, ring: '#c084fc', innerRing: '#60a5fa' },
  'fan-14': { frame: '#0f1012', blades: '#16171a', bladeCount: 9, hub: '#1a1b1d', hubText: LIAN_LI_TEXT },
  'fan-15': { frame: '#121315', blades: '#d8dde6', bladeCount: 7, ring: '#60a5fa', hubLight: '#93c5fd' },
  'fan-16': { frame: '#121314', blades: '#18191b', bladeCount: 7, hub: '#9ca3af', hubText: { text: 'be quiet!', color: '#111214', weight: 800 } },
  'fan-17': { frame: '#0f1012', blades: '#141518', bladeCount: 9, vanes: true, hub: '#1a1b1d', hubText: CORSAIR_TEXT },
}

// ---------------------------------------------------------------- cajas

export type CaseFront = 'malla-triangular' | 'malla-facetada' | 'listones-madera' | 'perforado' | 'malla-fina'

export interface CaseLook {
  body: string
  /** Material del frontal. */
  front: CaseFront
  frontColor: string
  /** Lateral de cristal o de chapa ventilada (NR200P). */
  side: 'cristal' | 'chapa-ventilada'
  /** Tira de luz en el frontal. */
  light?: { color: string; where: 'canto' | 'centro' | 'abajo' }
  /** Patas largas de madera o metal (North) o tiras de goma. */
  feet: 'tiras' | 'patas'
  /** Cubierta de cables junto a la placa (Lancool, 7000D…). */
  cableCover?: boolean
  /** Lateral con malla en la cubierta de la fuente. */
  shroudVents?: boolean
  /** Hueco entre el techo y el canto de arriba de la placa (cm): cada caja la atornilla a su altura. */
  topGap: number
  /** Si tapa la fuente con una cubierta y cuánto aire deja encima de ella. */
  shroud: false | { gap: number }
}

export const caseLooks: Record<string, CaseLook> = {
  // NR200P: caja pequeña tipo «sándwich», laterales de chapa con ranuras.
  'case-01': { body: '#1a1c1f', front: 'perforado', frontColor: '#1a1c1f', side: 'chapa-ventilada', feet: 'tiras', topGap: 2, shroud: false },
  // Q300L: frontal de chapa con filtro magnético de agujeros hexagonales.
  'case-02': { body: '#141517', front: 'perforado', frontColor: '#1c1d20', side: 'cristal', feet: 'tiras', topGap: 2.6, shroud: false },
  // Meshify 2 Compact: malla facetada en diagonal, la seña de Fractal.
  'case-03': { body: '#121315', front: 'malla-facetada', frontColor: '#202226', side: 'cristal', feet: 'tiras', shroudVents: true, topGap: 3, shroud: { gap: 1 } },
  // North: listones de nogal sobre malla y patas metálicas.
  'case-04': { body: '#262626', front: 'listones-madera', frontColor: '#5c3a22', side: 'cristal', feet: 'patas', topGap: 3.5, shroud: { gap: 1.4 } },
  // 4000D Airflow: malla de triángulos con un marco liso.
  'case-05': { body: '#151618', front: 'malla-triangular', frontColor: '#1d1f22', side: 'cristal', feet: 'tiras', cableCover: true, topGap: 4, shroud: { gap: 1.2 } },
  // H5 Flow: frontal perforado con ventilación en la cubierta de la fuente.
  'case-06': { body: '#111214', front: 'perforado', frontColor: '#151618', side: 'cristal', feet: 'tiras', shroudVents: true, topGap: 1.2, shroud: { gap: 1.6 } },
  // Lancool 216: dos ventiladores de 160 mm con aro ARGB tras un frontal perforado.
  'case-07': { body: '#131416', front: 'perforado', frontColor: '#18191c', side: 'cristal', feet: 'tiras', cableCover: true, light: { color: '#c084fc', where: 'abajo' }, topGap: 6, shroud: { gap: 1.4 } },
  // Eclipse G360A: malla fina con cuatro ventiladores ARGB detrás.
  'case-08': { body: '#141517', front: 'malla-fina', frontColor: '#202226', side: 'cristal', feet: 'tiras', light: { color: '#60a5fa', where: 'canto' }, topGap: 3, shroud: { gap: 0.6 } },
  // Pure Base 500DX: malla con una tira de luz vertical en el centro.
  'case-09': { body: '#151618', front: 'malla-fina', frontColor: '#1e2023', side: 'cristal', feet: 'tiras', light: { color: '#f0f4ff', where: 'centro' }, topGap: 4.5, shroud: { gap: 1.4 } },
  // 7000D Airflow: torre completa, malla triangular grande y cubierta de cables.
  'case-10': { body: '#121315', front: 'malla-triangular', frontColor: '#1b1d20', side: 'cristal', feet: 'tiras', cableCover: true, topGap: 7.5, shroud: { gap: 3 } },
}

// ---------------------------------------------------------------- gráficas

export type GpuStyle = 'perfil-bajo' | 'doble-marca' | 'triple-marca' | 'founders' | 'amd-referencia'

export interface GpuLook {
  style: GpuStyle
  /** Modelo real en el que se basa (ensambladora y serie). */
  model: string
  shroud: string
  accent: string
  backplate: string
  fan: FanLook
  /** Luz en el canto que se ve a través del cristal. */
  light?: string
  /** Rótulos del canto: el primero junto a la escuadra y el segundo hacia el frontal. */
  edge: Badge[]
  /** El primer rótulo del canto va iluminado (Founders, referencia de AMD). */
  edgeGlow?: number
  /** Logo de la placa trasera. */
  backplateText?: Badge
  /** Ventiladores (en la Founders, uno abajo y otro arriba). */
  fans: number
}

const WHITE_TEXT = '#e8ebee'

export const gpuLooks: Record<string, GpuLook> = {
  // MSI GT 1030 Low Profile: PCB corta, disipador de aluminio y un ventilador pequeño.
  'gpu-01': { style: 'perfil-bajo', model: 'MSI GT 1030 LP OC', shroud: '#1b1d20', accent: '#3a3e45', backplate: '#1b1d20', fan: { ...BLACK_FAN, bladeCount: 9 }, edge: [], fans: 1 },
  // MSI Ventus XS: negra con remates grises y «GEFORCE GTX» en el canto.
  'gpu-02': { style: 'doble-marca', model: 'MSI GTX 1650 VENTUS XS', shroud: '#1d1f23', accent: '#8b929b', backplate: '#1c1f23', fan: { ...BLACK_FAN, bladeCount: 9, hub: '#2a2d31' }, edge: [{ text: 'GEFORCE GTX', color: WHITE_TEXT, weight: 800, italic: true, spacing: 0.06 }, { text: 'msi', color: '#c9ccd1', weight: 800, italic: true }], backplateText: { text: 'msi', color: '#9ca3af', weight: 800, italic: true }, fans: 2 },
  // Gigabyte Windforce 2X: negra con piezas plateadas en ángulo y el logo en el canto.
  'gpu-03': { style: 'doble-marca', model: 'GIGABYTE GTX 1660 SUPER OC', shroud: '#202328', accent: '#b8bec6', backplate: '#2a2d31', fan: { ...BLACK_FAN, bladeCount: 9 }, edge: [{ text: 'GIGABYTE', color: WHITE_TEXT, weight: 800, spacing: 0.1 }, { text: 'WINDFORCE', color: '#9ca3af', weight: 700, spacing: 0.12 }], backplateText: { text: 'GIGABYTE', color: '#a1a7af', weight: 800, spacing: 0.1 }, fans: 2 },
  // Sapphire Pulse: negra con líneas rojas.
  'gpu-04': { style: 'doble-marca', model: 'SAPPHIRE PULSE RX 6600', shroud: '#141518', accent: '#d61f2c', backplate: '#141518', fan: { ...BLACK_FAN, bladeCount: 9 }, edge: [{ text: 'SAPPHIRE', color: WHITE_TEXT, weight: 700, spacing: 0.16 }, { text: 'PULSE', color: '#d61f2c', weight: 800, italic: true, spacing: 0.08 }], backplateText: { text: 'SAPPHIRE', color: '#c9ccd1', weight: 700, spacing: 0.16 }, fans: 2 },
  // ASUS Dual White: blanca y gris, como tantas 3060.
  'gpu-05': { style: 'doble-marca', model: 'ASUS DUAL RTX 3060 WHITE', shroud: '#d9dde2', accent: '#7d8590', backplate: '#c9ced4', fan: { frame: '#2a2e33', blades: '#2a2e33', bladeCount: 11 }, edge: [{ text: 'DUAL', color: '#2a2e33', weight: 800, spacing: 0.14 }, { text: 'GEFORCE RTX', color: '#4b5058', weight: 800, italic: true, spacing: 0.06 }], backplateText: { text: 'ASUS', color: '#6b7280', weight: 800, spacing: 0.2 }, fans: 2 },
  // MSI Ventus 2X Black.
  'gpu-06': { style: 'doble-marca', model: 'MSI RTX 4060 VENTUS 2X BLACK', shroud: '#1a1c20', accent: '#5b626c', backplate: '#2a2d31', fan: { ...BLACK_FAN, bladeCount: 9, hub: '#2a2d31' }, edge: [{ text: 'GEFORCE RTX', color: WHITE_TEXT, weight: 800, italic: true, spacing: 0.06 }, { text: 'msi', color: '#c9ccd1', weight: 800, italic: true }], backplateText: { text: 'msi', color: '#9ca3af', weight: 800, italic: true }, fans: 2 },
  // Referencia de AMD (la que vende la propia AMD): carcasa gris oscuro, dos ventiladores y franja roja en las aletas.
  'gpu-07': { style: 'amd-referencia', model: 'AMD RX 7700 XT', shroud: '#2b2e33', accent: '#d61f2c', backplate: '#1f2226', fan: { ...BLACK_FAN, bladeCount: 11 }, edge: [{ text: 'RADEON', color: '#d4d7dc', weight: 800, spacing: 0.14 }], backplateText: { text: 'RADEON', color: '#8b929b', weight: 800, spacing: 0.14 }, fans: 2 },
  // Founders Edition de la serie Super: toda negra, con ventilación pasante y «GEFORCE RTX» iluminado.
  'gpu-08': { style: 'founders', model: 'NVIDIA RTX 4070 SUPER FOUNDERS EDITION', shroud: '#101113', accent: '#2a2c30', backplate: '#101113', fan: { frame: '#0c0d0f', blades: '#16171a', bladeCount: 7 }, edge: [{ text: 'GEFORCE RTX', color: '#f4f6f8', weight: 800, italic: true, spacing: 0.06 }], edgeGlow: 1.1, backplateText: { text: 'GEFORCE RTX', color: '#4b4f56', weight: 800, italic: true, spacing: 0.06 }, fans: 2 },
  // Referencia de la 7900 XTX: tres ventiladores, tres aletas rojas, dos tiras de luz y el logo encendido.
  'gpu-09': { style: 'amd-referencia', model: 'AMD RX 7900 XTX', shroud: '#2b2e33', accent: '#d61f2c', backplate: '#1f2226', fan: { ...BLACK_FAN, bladeCount: 9 }, light: '#ff3b3b', edge: [{ text: 'RADEON', color: '#ff4b4b', weight: 800, spacing: 0.14 }], edgeGlow: 1.2, backplateText: { text: 'RADEON', color: '#8b929b', weight: 800, spacing: 0.14 }, fans: 3 },
  // ASUS TUF Gaming: enorme, gris metalizado con remates negros y una tira de luz.
  'gpu-10': { style: 'triple-marca', model: 'ASUS TUF GAMING RTX 5090', shroud: '#3c4047', accent: '#a8b0bb', backplate: '#24272c', fan: { ...BLACK_FAN, bladeCount: 11 }, light: '#ffb547', edge: [{ text: 'TUF GAMING', color: WHITE_TEXT, weight: 800, italic: true, spacing: 0.08 }, { text: 'GEFORCE RTX', color: '#c9ccd1', weight: 800, italic: true, spacing: 0.06 }], backplateText: { text: 'TUF GAMING', color: '#9ca3af', weight: 800, italic: true, spacing: 0.08 }, fans: 3 },
}

// ---------------------------------------------------------------- placas base

export type BoardStyle = 'desnuda' | 'basica' | 'pro' | 'tuf' | 'tomahawk' | 'strix' | 'prime'

export interface BoardLook {
  style: BoardStyle
  /** Color de los disipadores del VRM, chipset y M.2. */
  heatsink: string
  /** Detalle de color: rayas, logotipo, pestañas. */
  accent: string
  /** Disipadores sobre los M.2. */
  m2Shields: boolean
  /** Cubierta del panel trasero con luz. */
  ioLight?: string
  /** Texto del disipador del chipset. */
  badge: string
  slotColor: string
  /** Nombre del modelo serigrafiado en la placa, como en la real. */
  model: string
  /** Disipadores del VRM: ninguno (placas baratas), solo el del lado del panel trasero, o en L (lado y arriba). */
  vrm: 'ninguno' | 'lateral' | 'L'
  /** Tapa del panel trasero: sin ella se ven los conectores; baja o alta (con su logo, a veces iluminado). */
  ioCover: 'ninguna' | 'baja' | 'alta'
  /** Lo que va escrito en la tapa del panel trasero. */
  ioText?: string
  /** Lo que va escrito en el disipador del M.2. */
  m2Text?: string
  /** Líneas serigrafiadas en diagonal sobre la mitad de abajo (Prime). */
  stripes?: string
}

export const boardLooks: Record<string, BoardLook> = {
  // MSI A320M-A PRO: sin disipadores en el VRM y un disipador pequeño y plateado en el chipset.
  'mb-01': { style: 'desnuda', heatsink: '#a3a9b0', accent: '#d6dade', m2Shields: false, badge: 'PRO', slotColor: '#1d2125', model: 'A320M-A PRO', vrm: 'ninguno', ioCover: 'ninguna' },
  // Gigabyte B450M DS3H: un único disipador gris junto al panel trasero, «Ultra Durable».
  'mb-02': { style: 'basica', heatsink: '#596068', accent: '#ff7a1a', m2Shields: false, badge: 'GIGABYTE', slotColor: '#1d2125', model: 'B450M DS3H', vrm: 'lateral', ioCover: 'ninguna' },
  // TUF Gaming B550-Plus: disipadores grises en L con las rayas amarillas de TUF, sin tapa trasera de verdad.
  'mb-03': { style: 'tuf', heatsink: '#34383d', accent: '#d4a72c', m2Shields: true, badge: 'TUF GAMING', slotColor: '#2e3237', model: 'TUF GAMING B550-PLUS', vrm: 'L', ioCover: 'ninguna', m2Text: 'TUF GAMING' },
  // Gigabyte B650M DS3H: negro con disipadores grises de aire industrial, sin tapa trasera.
  'mb-04': { style: 'basica', heatsink: '#4b5158', accent: '#ff7a1a', m2Shields: true, badge: 'GIGABYTE', slotColor: '#1d2125', model: 'B650M DS3H', vrm: 'L', ioCover: 'ninguna' },
  // ASRock B650M-HDV/M.2: disipadores grises sencillos y solo dos ranuras de memoria.
  'mb-05': { style: 'basica', heatsink: '#3c4046', accent: '#8f98a3', m2Shields: false, badge: 'ASRock', slotColor: '#1d2125', model: 'B650M-HDV/M.2', vrm: 'L', ioCover: 'ninguna' },
  // ROG Strix: disipadores negros con cortes en diagonal, M.2 tapados y la tapa trasera con el ojo de ROG iluminado.
  'mb-06': { style: 'strix', heatsink: '#1b1d21', accent: '#b4bac2', m2Shields: true, ioLight: '#ff2d55', badge: 'ROG STRIX', slotColor: '#2a2d31', model: 'ROG STRIX X670E-E GAMING WIFI', vrm: 'L', ioCover: 'alta', ioText: 'ROG STRIX', m2Text: 'ROG STRIX' },
  'mb-07': { style: 'strix', heatsink: '#1b1d21', accent: '#b4bac2', m2Shields: true, ioLight: '#ff2d55', badge: 'ROG STRIX', slotColor: '#2a2d31', model: 'ROG STRIX B650E-I', vrm: 'L', ioCover: 'alta', ioText: 'ROG STRIX', m2Text: 'STRIX' },
  // MSI PRO H610M-E: sin disipadores en el VRM, el panel trasero a la vista.
  'mb-08': { style: 'desnuda', heatsink: '#a3a9b0', accent: '#d6dade', m2Shields: false, badge: 'PRO', slotColor: '#1d2125', model: 'PRO H610M-E DDR4', vrm: 'ninguno', ioCover: 'ninguna' },
  // MSI PRO B660M-A: disipadores plateados con líneas finas y el M.2 tapado.
  'mb-09': { style: 'pro', heatsink: '#a9b0b8', accent: '#e4e7eb', m2Shields: true, badge: 'PRO', slotColor: '#1d2125', model: 'PRO B660M-A DDR4', vrm: 'L', ioCover: 'baja', m2Text: 'PRO' },
  // MAG Tomahawk: negro con detalles plateados angulosos y la tapa trasera con su nombre.
  'mb-10': { style: 'tomahawk', heatsink: '#2c2f34', accent: '#a7aeb7', m2Shields: true, badge: 'MAG', slotColor: '#2a2d31', model: 'MAG B760 TOMAHAWK WIFI', vrm: 'L', ioCover: 'alta', ioText: 'TOMAHAWK', m2Text: 'TOMAHAWK' },
  'mb-11': { style: 'strix', heatsink: '#1d1f23', accent: '#c6ccd3', m2Shields: true, ioLight: '#ff2d55', badge: 'ROG', slotColor: '#2a2d31', model: 'ROG STRIX Z790-E GAMING WIFI', vrm: 'L', ioCover: 'alta', ioText: 'ROG STRIX', m2Text: 'ROG STRIX' },
  // Prime Z890-P: placa negra con líneas blancas en diagonal abajo y disipadores de aluminio cepillado.
  'mb-12': { style: 'prime', heatsink: '#c3c8ce', accent: '#8fa0b3', m2Shields: true, badge: 'PRIME', slotColor: '#d0d4d8', model: 'PRIME Z890-P WIFI', vrm: 'L', ioCover: 'baja', m2Text: 'PRIME', stripes: '#e8eaed' },
}

// ---------------------------------------------------------------- disipadores

/** Rótulo plano (logotipo serigrafiado o grabado). */
export interface Badge {
  text: string
  color: string
  font?: string
  weight?: number
  italic?: boolean
  spacing?: number
}

export interface CoolerLook {
  fins: string
  /** Tapa superior de la torre. */
  cap: string
  fan: FanLook
  /** Color de los tubos de calor (cobre, niquelados o pintados de negro en las Black Edition / Dark Rock). */
  pipes: string
  /** Tubos de calor en U: cada uno asoma dos veces por arriba. */
  pipeCount?: number
  /**
   * Remate de la torre: la última aleta niquelada con el logo grabado (Noctua), una tapa lisa (Hyper 212),
   * tapas con estrías (Peerless Assassin) o una sola tapa facetada que cubre las dos torres (Dark Rock Pro).
   */
  top?: 'aleta' | 'lisa' | 'rayas' | 'facetas'
  topText?: Badge
  /** Grapas de alambre que sujetan los ventiladores. */
  clips?: string
  /** Bajo perfil: aletas radiales (de serie) o pila de aletas atravesada por tubos (Noctua NH-L9). */
  low?: 'radial' | 'apilado'
  /** Logo en el buje del ventilador (disipadores de serie). */
  hubText?: Badge
  /** Bomba: con pantalla redonda (Kraken) o con ventilador del VRM (Liquid Freezer). */
  pump?: 'pantalla' | 'ventilador'
  pumpText?: Badge
  /** Grosor del radiador (cm): el de la Liquid Freezer III es de 38 mm. */
  radiatorThickness?: number
  /** Disipador de serie de plástico (Wraith Stealth, Laminar). */
  shroud?: string
}

const NOCTUA_TEXT: Badge = { text: 'noctua', color: '#8a9098', font: 'Trebuchet MS, Verdana, sans-serif', weight: 700, spacing: 0.04 }

export const coolerLooks: Record<string, CoolerLook> = {
  // Laminar RM1: carcasa negra redonda, aletas oscuras con núcleo de cobre y el logo de Intel en el buje.
  'cool-01': { fins: '#2c2f34', cap: '#17181b', fan: { ...BLACK_FAN, bladeCount: 9 }, pipes: '#c07a45', shroud: '#202226', low: 'radial', hubText: { text: 'intel', color: '#e5e7eb', weight: 600 } },
  // Wraith Stealth: aletas de aluminio en bruto bajo una carcasa negra; AMD en el buje.
  'cool-02': { fins: '#9aa1a9', cap: '#141517', fan: { ...BLACK_FAN, bladeCount: 7 }, pipes: '#c07a45', shroud: '#141517', low: 'radial', hubText: { text: 'AMD', color: '#f4f4f5', weight: 800, italic: true } },
  // NH-L9x65: pila de aletas paralela a la placa con dos tubos en U y un NF-A9x14 encima.
  'cool-03': { fins: '#c3c8ce', cap: '#c3c8ce', fan: NOCTUA_FAN, pipes: '#cfd3d8', pipeCount: 2, low: 'apilado' },
  // Hyper 212 Black Edition: todo negro, cuatro tubos y tapa cepillada con el logo.
  'cool-04': { fins: '#1a1b1e', cap: '#0f1012', fan: { ...BLACK_FAN, hub: '#1c1d20', hubText: { text: 'COOLER MASTER', color: '#9ca3af', weight: 700, spacing: 0.06 } }, pipes: '#2b2d31', pipeCount: 4, top: 'lisa', topText: { text: 'COOLER MASTER', color: '#9ca3af', weight: 700, spacing: 0.08 }, clips: '#16171a' },
  // NH-U12S: cinco tubos niquelados, logo grabado en la aleta de arriba y grapas de acero.
  'cool-05': { fins: '#c3c8ce', cap: '#b8bec5', fan: NOCTUA_FAN, pipes: '#cfd3d8', pipeCount: 5, top: 'aleta', topText: NOCTUA_TEXT, clips: '#d1d5db' },
  // Peerless Assassin 120 SE: aletas plateadas, seis tubos y dos tapas negras con estrías.
  'cool-06': { fins: '#c8ccd1', cap: '#1a1b1e', fan: BLACK_FAN, pipes: '#cfd3d8', pipeCount: 6, top: 'rayas', topText: { text: 'Thermalright', color: '#d1d5db', weight: 700, italic: true }, clips: '#c8ccd1' },
  // NH-D15: seis tubos, dos NF-A15 de 140 y el logo en cada torre.
  'cool-07': { fins: '#c3c8ce', cap: '#c3c8ce', fan: NOCTUA_FAN, pipes: '#cfd3d8', pipeCount: 6, top: 'aleta', topText: NOCTUA_TEXT, clips: '#d1d5db' },
  // Dark Rock Pro 5: todo negro, siete tubos y una tapa facetada que cubre las dos torres.
  'cool-08': { fins: '#141517', cap: '#1d1f22', fan: { ...NOCTUA_BLACK, bladeCount: 7 }, pipes: '#141517', pipeCount: 7, top: 'facetas', topText: { text: 'be quiet!', color: '#c9ccd1', weight: 800 } },
  // Liquid Freezer III 240: bomba cuadrada con ventilador para el VRM y radiador de 38 mm.
  'cool-09': { fins: '#141517', cap: '#141517', fan: { ...BLACK_FAN, bladeCount: 5, bladeWidth: 1.25, hub: '#17181b', hubText: ARCTIC_TEXT }, pipes: '#141517', pump: 'ventilador', pumpText: { text: 'ARCTIC', color: '#e5e7eb', weight: 800, spacing: 0.1 }, radiatorThickness: 3.8 },
  // Kraken Elite 360: bomba redonda con pantalla LCD y ventiladores F120 RGB Core.
  'cool-10': { fins: '#141517', cap: '#141517', fan: { ...BLACK_FAN, ring: '#c4b5fd', bladeCount: 9 }, pipes: '#141517', pump: 'pantalla', pumpText: { text: 'NZXT', color: '#e5e7eb', weight: 800, spacing: 0.12 } },
}

// ---------------------------------------------------------------- memoria

/** Modelo de cada kit: cada uno tiene su disipador (o ninguno) dibujado a mano en Ram.tsx. */
export type RamModel = 'valueram' | 'crucial' | 'vengeance-lpx' | 'ripjaws-v' | 'fury-beast' | 'vengeance' | 'trident-z5'

export interface RamLook {
  model: RamModel
  /** Color del disipador (o del circuito si va sin él). */
  spreader: string
  /** Color de los detalles: logo, franja… */
  accent: string
  /** Color de la barra de luz (kits RGB). */
  light?: string
}

export const ramLooks: Record<string, RamLook> = {
  'ram-01': { model: 'valueram', spreader: '#1d4d34', accent: '#d71920' },
  'ram-02': { model: 'crucial', spreader: '#1d4d34', accent: '#0a5fa8' },
  'ram-03': { model: 'vengeance-lpx', spreader: '#111214', accent: '#f2c230' },
  'ram-04': { model: 'ripjaws-v', spreader: '#b3121c', accent: '#16171a' },
  'ram-05': { model: 'vengeance-lpx', spreader: '#111214', accent: '#f2c230' },
  'ram-06': { model: 'fury-beast', spreader: '#141517', accent: '#c7cbd1' },
  'ram-07': { model: 'vengeance', spreader: '#141517', accent: '#f2c230' },
  'ram-08': { model: 'trident-z5', spreader: '#c3c7cd', accent: '#17181b', light: '#a5b4fc' },
  'ram-09': { model: 'trident-z5', spreader: '#c3c7cd', accent: '#17181b', light: '#f0abfc' },
  'ram-10': { model: 'vengeance', spreader: '#141517', accent: '#f2c230' },
}

// ---------------------------------------------------------------- fuentes

export interface PsuLook {
  body: string
  label: string
  /** Rejilla del ventilador en la cara de abajo (se ve con la cubierta quitada). */
  grille: string
  /** Rejilla del ventilador: de alambre en círculos o de panal. */
  fanGrille: 'alambre' | 'panal'
  /** Marca y modelo en el lateral que da al cristal. */
  brand: Badge
  model: Badge
  /** Logo de Corsair con sus velas. */
  sails?: boolean
  /** Panel lateral de otro acabado (aluminio de la AX1600i). */
  side?: string
}

const CORSAIR: Badge = { text: 'CORSAIR', color: '#e5e7eb', weight: 700, spacing: 0.16 }
const corsairModel = (text: string): Badge => ({ text, color: '#f4f4f5', weight: 800, spacing: 0.04 })

export const psuLooks: Record<string, PsuLook> = {
  // EVGA 600 W1: caja negra sencilla, sin modular, con el logo de EVGA.
  'psu-01': { body: '#1a1b1e', label: '#e5e7eb', grille: '#2a2d31', fanGrille: 'alambre', brand: { text: 'EVGA', color: '#e5e7eb', weight: 800, italic: true, spacing: 0.04 }, model: { text: '600 W1', color: '#cfd3d8', weight: 700 } },
  'psu-02': { body: '#121315', label: '#facc15', grille: '#232528', fanGrille: 'alambre', brand: CORSAIR, model: corsairModel('SF450'), sails: true },
  'psu-03': { body: '#121315', label: '#9ca3af', grille: '#232528', fanGrille: 'alambre', brand: CORSAIR, model: corsairModel('CX650'), sails: true },
  'psu-04': { body: '#101113', label: '#facc15', grille: '#232528', fanGrille: 'alambre', brand: CORSAIR, model: corsairModel('RM650'), sails: true },
  // Seasonic Prime: «PRIME» en dorado y rejilla de panal.
  'psu-05': { body: '#16171a', label: '#d1d5db', grille: '#3a3d42', fanGrille: 'panal', brand: { text: 'SEASONIC', color: '#cfd3d8', weight: 700, spacing: 0.14 }, model: { text: 'PRIME TX', color: '#d6b46a', weight: 800, spacing: 0.08 } },
  'psu-06': { body: '#121315', label: '#facc15', grille: '#232528', fanGrille: 'alambre', brand: CORSAIR, model: corsairModel('SF750'), sails: true },
  'psu-07': { body: '#141517', label: '#f59e0b', grille: '#1f2023', fanGrille: 'alambre', brand: { text: 'be quiet!', color: '#f4f4f5', weight: 800 }, model: { text: 'STRAIGHT POWER 11', color: '#b8bdc4', weight: 700, spacing: 0.08 } },
  'psu-08': { body: '#101113', label: '#facc15', grille: '#232528', fanGrille: 'alambre', brand: CORSAIR, model: corsairModel('RM850x'), sails: true },
  'psu-09': { body: '#101113', label: '#e5e7eb', grille: '#232528', fanGrille: 'panal', brand: CORSAIR, model: corsairModel('HX1000i'), sails: true },
  // AX1600i: lateral de aluminio cepillado.
  'psu-10': { body: '#0e0f11', label: '#cbd5e1', grille: '#2a2d31', fanGrille: 'panal', brand: CORSAIR, model: corsairModel('AX1600i'), sails: true, side: '#3a3f46' },
}

export const fallbackFan = BLACK_FAN
