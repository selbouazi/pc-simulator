import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  FrontSide,
  MeshBasicMaterial,
  PointsMaterial,
  Quaternion,
  Vector3,
  type Group,
} from 'three'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useAppStore } from '../../store/useAppStore'
import { simClock } from '../simClock'
import { introWeight, phaseAt } from './choreography'
import { createSoftDot, seeded } from './textures'

const SOURCE = new Vector3(46, 118, 14)
const TARGET = new Vector3(0, 18, 0)
const LENGTH = SOURCE.distanceTo(TARGET)
const RADIUS = 22
const DUST = 700

/** Con mezcla aditiva, el negro no suma nada: el degradado va en los colores de los vértices. */
const beam = new MeshBasicMaterial({
  color: '#fff1d6',
  vertexColors: true,
  transparent: true,
  blending: AdditiveBlending,
  depthWrite: false,
  side: FrontSide,
  fog: false,
})

const dustMaterial = new PointsMaterial({
  map: createSoftDot(),
  color: '#ffe8c4',
  size: 0.55,
  transparent: true,
  opacity: 0.8,
  blending: AdditiveBlending,
  depthWrite: false,
})

/** Portada: haz de luz cayendo sobre la torre y motas de polvo flotando dentro. */
export function IntroAtmosphere() {
  const reducedMotion = useReducedMotion()
  const group = useRef<Group>(null)

  const { orientation, midpoint } = useMemo(() => {
    const dir = new Vector3().subVectors(TARGET, SOURCE).normalize()
    return {
      orientation: new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), dir),
      midpoint: new Vector3().addVectors(SOURCE, TARGET).multiplyScalar(0.5),
    }
  }, [])

  const beamGeometry = useMemo(() => {
    const geometry = new CylinderGeometry(1.5, RADIUS, LENGTH, 64, 24, true)
    const position = geometry.getAttribute('position')
    const colors = new Float32Array(position.count * 3)
    for (let i = 0; i < position.count; i++) {
      // u: 0 junto a la fuente de luz, 1 al llegar a la torre.
      const u = 0.5 - position.getY(i) / LENGTH
      const f = Math.min(u * 6, 1) * (1 - u) ** 1.4
      colors.set([f, f, f], i * 3)
    }
    geometry.setAttribute('color', new BufferAttribute(colors, 3))
    return geometry
  }, [])

  const dust = useMemo(() => {
    const rand = seeded(7)
    const base = new Float32Array(DUST * 3)
    const dir = new Vector3().subVectors(TARGET, SOURCE)
    const side = new Vector3(1, 0, 0).cross(dir).normalize()
    const side2 = new Vector3().crossVectors(dir, side).normalize()
    const p = new Vector3()
    for (let i = 0; i < DUST; i++) {
      const t = 0.3 + rand() * 0.7
      const r = Math.sqrt(rand()) * RADIUS * t * 0.85
      const a = rand() * Math.PI * 2
      p.copy(SOURCE)
        .addScaledVector(dir, t)
        .addScaledVector(side, Math.cos(a) * r)
        .addScaledVector(side2, Math.sin(a) * r)
      base.set([p.x, p.y, p.z], i * 3)
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(base.slice(), 3))
    return { base, geometry }
  }, [])

  useFrame(() => {
    const weight = introWeight(phaseAt(useAppStore.getState().progress, reducedMotion))
    if (group.current) group.current.visible = weight > 0.01
    if (weight <= 0.01) return
    beam.opacity = 0.09 * weight
    dustMaterial.opacity = 0.8 * weight
    if (reducedMotion) return
    // Deriva lenta y desordenada de cada mota.
    const attr = dust.geometry.getAttribute('position') as BufferAttribute
    const time = simClock.time
    for (let i = 0; i < DUST; i++) {
      const k = i * 3
      const phase = i * 1.37
      attr.array[k] = dust.base[k] + Math.sin(time * 0.21 + phase) * 1.4
      attr.array[k + 1] = dust.base[k + 1] + Math.sin(time * 0.13 + phase * 2.1) * 1.8
      attr.array[k + 2] = dust.base[k + 2] + Math.cos(time * 0.17 + phase * 0.7) * 1.4
    }
    attr.needsUpdate = true
  })

  return (
    <group ref={group}>
      <mesh position={midpoint} quaternion={orientation} geometry={beamGeometry} material={beam} renderOrder={20} />
      <points geometry={dust.geometry} material={dustMaterial} frustumCulled={false} renderOrder={21} />
    </group>
  )
}
