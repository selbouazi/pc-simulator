import { Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'

/**
 * Materiales PBR compartidos por todas las piezas. Se crean una sola vez:
 * compartirlos ahorra memoria y llamadas de compilación de shaders.
 */
const std = (color: string, metalness: number, roughness: number, extra: Partial<MeshStandardMaterial> = {}) =>
  Object.assign(new MeshStandardMaterial({ color, metalness, roughness }), extra)

export const mat = {
  /** Chapa de acero pintada en negro (chasis). */
  steel: std('#17191c', 0.55, 0.48),
  steelInner: std('#101215', 0.4, 0.6),
  plastic: std('#121417', 0, 0.62),
  plasticSoft: std('#1b1e22', 0, 0.75),
  rubber: std('#0b0c0e', 0, 0.9),
  /** Aluminio en bruto (aletas de disipadores). */
  aluminum: std('#c3c8ce', 1, 0.34),
  aluminumDark: std('#3b4048', 0.9, 0.36),
  /** Aluminio cepillado oscuro (cubiertas, disipadores de la placa). */
  brushed: std('#24282e', 0.85, 0.32),
  copper: std('#c07a45', 1, 0.28),
  nickel: std('#cfd3d8', 1, 0.2),
  gold: std('#d9ac52', 1, 0.24),
  /** Plástico de ranuras y conectores. */
  slot: std('#1d2125', 0.05, 0.55),
  slotLight: std('#c9ccd0', 0.05, 0.5),
  /** Encapsulado negro de los chips. */
  chip: std('#0f1113', 0.1, 0.42),
  /** Sustrato verde de la CPU. */
  substrate: std('#1f5a3a', 0.1, 0.45),
  pcbGreen: std('#17402c', 0.1, 0.5),
  pcbBlack: std('#16191c', 0.15, 0.5),
  smd: std('#2a2620', 0.2, 0.5),
  smdLight: std('#8a8f96', 0.8, 0.35),
  sleeve: std('#0d0e10', 0, 0.82),
  fanBlade: std('#16181b', 0, 0.55, { side: DoubleSide }),
  fanFrame: std('#15171a', 0, 0.6),
  battery: std('#bfc3c8', 1, 0.22),
}

/** Cristal templado tintado del lateral. */
export const glassMaterial = new MeshPhysicalMaterial({
  color: new Color('#0f151c'),
  metalness: 0,
  roughness: 0.04,
  transparent: true,
  opacity: 0.85,
  clearcoat: 1,
  clearcoatRoughness: 0.03,
  depthWrite: false,
})

/** Material emisivo para LEDs y difusores (el bloom los hace brillar). */
export const ledMaterial = (color: string, intensity = 2.5) =>
  new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, toneMapped: false })

const painted = new Map<string, MeshStandardMaterial>()

/**
 * Material de un color concreto (acabados de cada modelo: gris de una placa, beis de Noctua…).
 * Se guarda en caché: el mismo acabado se comparte entre todas las piezas que lo usan.
 */
export function paint(color: string, metalness = 0.4, roughness = 0.5, emissive = 0) {
  const key = `${color}|${metalness}|${roughness}|${emissive}`
  let material = painted.get(key)
  if (!material) {
    material =
      emissive > 0
        ? new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: emissive, toneMapped: false })
        : new MeshStandardMaterial({ color, metalness, roughness, side: DoubleSide })
    painted.set(key, material)
  }
  return material
}
