import { DoubleSide, MeshStandardMaterial, type MeshPhysicalMaterial, type Texture } from 'three'
import { glassMaterial } from '../materials'
import { createHexAlpha, createMeshAlpha, createSlotAlpha, createTriangleAlpha, createWoodTexture } from '../textures'

export type Pattern = 'triangulos' | 'redondos' | 'hexagonos' | 'fina' | 'ranuras'

const patterns: Partial<Record<Pattern, Texture>> = {}
const patternTexture = (kind: Pattern) =>
  (patterns[kind] ??=
    kind === 'triangulos'
      ? createTriangleAlpha(16)
      : kind === 'hexagonos'
        ? createHexAlpha(22)
        : kind === 'ranuras'
          ? createSlotAlpha(30)
          : kind === 'fina'
            ? createMeshAlpha(120)
            : createMeshAlpha(40))

/** Tamaño real de cada celda del dibujo (cm por repetición de la textura). */
const CELL: Record<Pattern, number> = { triangulos: 8, redondos: 7, hexagonos: 9, fina: 22, ranuras: 12 }

const perforated = new Map<string, MeshStandardMaterial>()

/** Material de chapa perforada a escala real para un panel de w × h cm. */
export function perforatedMaterial(kind: Pattern, w: number, h: number, color: string, metalness = 0.6) {
  const key = `${kind}|${w.toFixed(1)}|${h.toFixed(1)}|${color}|${metalness}`
  let material = perforated.get(key)
  if (!material) {
    const alpha = patternTexture(kind).clone()
    alpha.needsUpdate = true
    alpha.repeat.set(w / CELL[kind], h / CELL[kind])
    material = new MeshStandardMaterial({ color, metalness, roughness: 0.45, alphaMap: alpha, alphaTest: 0.5, side: DoubleSide })
    perforated.set(key, material)
  }
  return material
}

/** Cristal más oscuro (TG Dark de la North): copia la opacidad del cristal común para quitarse a la vez. */
export const darkGlass = glassMaterial.clone()
darkGlass.color.set('#06080a')

/** Metacrilato transparente (Q300L): más claro que el cristal tintado. */
export const acrylic = glassMaterial.clone()
acrylic.color.set('#1d252d')
acrylic.clearcoatRoughness = 0.15
acrylic.userData.opacityScale = 0.5

/** Pone a un cristal propio la misma opacidad que el templado común (que es el que anima el despiece). */
export function followGlass(material: MeshPhysicalMaterial) {
  const scale = (material.userData.opacityScale as number | undefined) ?? 1.08
  material.opacity = Math.min(1, glassMaterial.opacity * scale)
}

const woods = new Map<string, MeshStandardMaterial>()
/** Madera maciza (listones de la North) del tono que se pida. */
export function woodMaterial(color: string) {
  let material = woods.get(color)
  if (!material) {
    material = new MeshStandardMaterial({ map: createWoodTexture(color), roughness: 0.62, metalness: 0 })
    woods.set(color, material)
  }
  return material
}

const fading = new Map<string, MeshStandardMaterial>()
/** Chapa perforada que se desvanece con el lateral en el despiece (laterales ventilados en vez de cristal). */
export function fadingPerforated(kind: Pattern, w: number, h: number, color: string) {
  const key = `${kind}|${w.toFixed(1)}|${h.toFixed(1)}|${color}`
  let material = fading.get(key)
  if (!material) {
    material = perforatedMaterial(kind, w, h, color).clone()
    material.transparent = true
    fading.set(key, material)
  }
  return material
}

/** Opacidad de un lateral opaco según la del cristal común (0,85 es su valor en reposo). */
export function followFade(material: MeshStandardMaterial) {
  material.opacity = Math.min(1, glassMaterial.opacity / 0.85)
}
