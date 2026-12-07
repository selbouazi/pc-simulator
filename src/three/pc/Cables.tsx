import { useMemo } from 'react'
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import type { Vec3 } from '../../types'
import { mat } from './materials'
import { useRig } from './rigContext'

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

const SPREAD_24: Vec3 = [0, 0.95, 0]
const SPREAD_8: Vec3 = [0, 0, 0.6]
const SPREAD_PCIE: Vec3 = [0, 0, 0.55]

/** Cables de la placa: 24 pines por el canto delantero y 8 pines de la CPU por arriba, hasta detrás de la bandeja. */
export function MainboardCables() {
  const { cables } = useRig()
  return (
    <group>
      <Bundle points={cables.atx24} count={3} radius={0.42} spread={SPREAD_24} />
      <Bundle points={cables.eps} count={2} radius={0.3} spread={SPREAD_8} />
    </group>
  )
}

/** Un cable por cada conector de la gráfica (8 pines o 16 pines), hasta la fuente. */
export function GpuCable() {
  const { cables, gpu } = useRig()
  const sixteen = gpu?.power.kind === '16 pines'
  return (
    <group>
      {cables.gpu.map((points) => (
        <Bundle key={points[0].join()} points={points} count={sixteen ? 3 : 2} radius={sixteen ? 0.2 : 0.3} spread={sixteen ? [0, 0, 0.42] : SPREAD_PCIE} />
      ))}
    </group>
  )
}
