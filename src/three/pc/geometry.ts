import { useMemo } from 'react'
import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Path, Shape } from 'three'

/** Marco cuadrado con agujero circular, extruido en Z (centrado en el origen). */
export function useFrameGeometry(size: number, radius: number, depth: number, corner = 0.9) {
  return useMemo(() => {
    const s = size / 2
    const shape = new Shape()
    shape.moveTo(-s + corner, -s)
    shape.lineTo(s - corner, -s)
    shape.quadraticCurveTo(s, -s, s, -s + corner)
    shape.lineTo(s, s - corner)
    shape.quadraticCurveTo(s, s, s - corner, s)
    shape.lineTo(-s + corner, s)
    shape.quadraticCurveTo(-s, s, -s, s - corner)
    shape.lineTo(-s, -s + corner)
    shape.quadraticCurveTo(-s, -s, -s + corner, -s)
    const hole = new Path()
    hole.absarc(0, 0, radius, 0, Math.PI * 2, true)
    shape.holes.push(hole)
    // Agujeros de los tornillos en las esquinas.
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const screw = new Path()
      screw.absarc(x * (s - 0.75), y * (s - 0.75), 0.22, 0, Math.PI * 2, true)
      shape.holes.push(screw)
    }
    const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 48 })
    geometry.translate(0, 0, -depth / 2)
    return geometry
  }, [size, radius, depth, corner])
}

/**
 * Aspa curva de ventilador: una superficie que nace en el buje, se ensancha y se barre hacia atrás
 * al llegar a la punta, con más inclinación cerca del centro (como las aspas de verdad).
 * Queda centrada en el ángulo 0 y mirando a +Z; el material tiene que ser de doble cara.
 */
export function useBladeGeometry(hub: number, radius: number, depth: number, blades: number, width = 1) {
  return useMemo(() => {
    const rows = 10
    const cols = 6
    const span = ((Math.PI * 2) / blades) * 0.78 * width
    const positions: number[] = []
    const uvs: number[] = []
    for (let i = 0; i <= rows; i++) {
      const s = i / rows
      const r = hub * 0.97 + s * (radius - hub * 0.97)
      // La punta se redondea y el aspa se barre hacia atrás con el radio.
      const tip = s > 0.82 ? Math.sqrt(Math.max(0.05, 1 - ((s - 0.82) / 0.18) ** 2)) : 1
      const angular = Math.min(span * (0.62 + 0.5 * s), (span * hub * 2.2) / r + span * 0.35) * tip
      const sweep = -0.42 * span * s ** 1.6
      const pitch = depth * 0.62 * (1 - 0.4 * s)
      for (let j = 0; j <= cols; j++) {
        const t = j / cols - 0.5
        const a = sweep + t * angular
        // Bombeo: el centro de la cuerda sobresale un poco.
        const camber = (0.25 - t * t) * depth * 0.18
        positions.push(Math.cos(a) * r, Math.sin(a) * r, t * pitch + camber)
        uvs.push(j / cols, s)
      }
    }
    const index: number[] = []
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const a = i * (cols + 1) + j
        const b = a + cols + 1
        index.push(a, b, a + 1, b, b + 1, a + 1)
      }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    return geometry
  }, [hub, radius, depth, blades, width])
}
