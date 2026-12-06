import { useMemo } from 'react'
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import type { Vec3 } from '../../types'
import { mat } from './materials'

function Cable({ points, radius, offset = [0, 0, 0] }: { points: Vec3[]; radius: number; offset?: Vec3 }) {
  const geometry = useMemo(() => {
    const curve = new CatmullRomCurve3(points.map((p) => new Vector3(p[0] + offset[0], p[1] + offset[1], p[2] + offset[2])))
    return new TubeGeometry(curve, 48, radius, 10, false)
  }, [points, radius, offset])
  return <mesh geometry={geometry} material={mat.sleeve} castShadow />
}

/** Mazo de cables paralelos (un cable plano de 24 u 8 pines visto como varios tubos). */
function Bundle({ points, count, radius, spread }: { points: Vec3[]; count: number; radius: number; spread: Vec3 }) {
  const offsets = useMemo(
    () => Array.from({ length: count }, (_, i): Vec3 => {
      const t = i - (count - 1) / 2
      return [spread[0] * t, spread[1] * t, spread[2] * t]
    }),
    [count, spread],
  )
  return (
    <group>
      {offsets.map((offset) => (
        <Cable key={offset.join()} points={points} radius={radius} offset={offset} />
      ))}
    </group>
  )
}

const ATX_24: Vec3[] = [
  [-7.9, 32.8, 2.3],
  [-6.2, 32.8, 3.6],
  [-6.6, 32.6, 6.4],
  [-9.3, 32.4, 7.4],
  [-10.6, 32.4, 7.4],
]
const SPREAD_24: Vec3 = [0, 0.95, 0]

const EPS_8: Vec3[] = [
  [-8, 43.1, -19.7],
  [-6.4, 43.4, -19.4],
  [-6.6, 44.9, -17],
  [-9.4, 45.2, -15],
  [-10.6, 45.2, -15],
]
const SPREAD_8: Vec3 = [0, 0, 0.6]

const PCIE_8: Vec3[] = [
  [3.3, 26.1, 0.4],
  [5.2, 24.4, 0.9],
  [6.2, 16, 1.6],
  [5.5, 11.2, 2],
  [5.5, 8.6, 2],
]
const SPREAD_PCIE: Vec3 = [0, 0, 0.55]

export function MainboardCables() {
  return (
    <group>
      <Bundle points={ATX_24} count={3} radius={0.42} spread={SPREAD_24} />
      <Bundle points={EPS_8} count={2} radius={0.3} spread={SPREAD_8} />
    </group>
  )
}

export function GpuCable() {
  return <Bundle points={PCIE_8} count={2} radius={0.3} spread={SPREAD_PCIE} />
}
