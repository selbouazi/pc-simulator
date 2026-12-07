import { useMemo } from 'react'
import { ExtrudeGeometry, Path, Shape } from 'three'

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
