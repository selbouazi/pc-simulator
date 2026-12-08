import type { PartId } from '../data/parts'
import type { Vec3 } from '../types'
import type { ShotSample } from '../timeline/timeline'
import { live } from './pc/layout'

/** Desde dónde se mira cada pieza en el montador: desplazamiento de la cámara respecto a la pieza (cm) y apertura. */
const VIEW: Partial<Record<PartId, { offset: Vec3; lift?: number; fov: number }>> = {
  cpu: { offset: [30, 8, 20], fov: 30 },
  placa: { offset: [56, 8, 34], lift: 4, fov: 34 },
  ram: { offset: [28, 6, 20], fov: 32 },
  disipador: { offset: [38, 6, 30], fov: 36 },
  // El SSD queda bajo el disipador: se mira desde abajo y de frente, por el hueco.
  ssd: { offset: [27.5, 0, 12.5], fov: 28 },
  gpu: { offset: [34, 0, 28], fov: 36 },
  fuente: { offset: [42, 12, 38], fov: 36 },
}

/** Plano de la cámara del montador para la pieza del paso; sin pieza (caja, ventiladores), la torre entera. */
export function builderShot(part: PartId | null, out: ShotSample): ShotSample {
  const view = part ? VIEW[part] : undefined
  const anchor = part ? live.anchors?.[part] : undefined
  if (view && anchor) {
    out.target = [anchor[0], anchor[1] + (view.lift ?? 0), anchor[2]]
    out.position = [out.target[0] + view.offset[0], out.target[1] + view.offset[1], out.target[2] + view.offset[2]]
    out.fov = view.fov
  } else {
    const { h, d } = live.caseSize
    const k = Math.max(h, d) / 46
    out.target = [0, h * 0.5, 0]
    out.position = [88 * k, h * 0.5 + 24 * k, 72 * k]
    out.fov = 32
  }
  out.transition = 0
  return out
}
