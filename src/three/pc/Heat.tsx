import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, Sprite, SpriteMaterial } from 'three'
import { scenes } from '../../data/scenes'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useAppStore } from '../../store/useAppStore'
import type { Vec3 } from '../../types'
import { simClock } from '../simClock'
import { phaseAt } from './choreography'
import { glow } from './glow'
import { useRig } from './rigContext'
import { AMBIENT, airflow, approach, cpuTarget, fanBoost, gpuTarget, heat, totalPower } from './thermal'

const HEAT_SCENE = scenes.findIndex((scene) => scene.id === 'calor')

/** Color del mapa térmico: azul en frío, amarillo templado y rojo al llegar al límite. */
const COLD = new Color('#3b82f6')
const WARM = new Color('#facc15')
const HOT = new Color('#ef4444')
function heatColor(temp: number, out: Color) {
  const t = Math.min(Math.max((temp - 30) / 65, 0), 1)
  return t < 0.5 ? out.copy(COLD).lerp(WARM, t * 2) : out.copy(WARM).lerp(HOT, (t - 0.5) * 2)
}

function setSprite(material: SpriteMaterial, temp: number, opacity: number) {
  heatColor(temp, material.color).multiplyScalar(1.8)
  material.opacity = opacity
}

/**
 * Calor: lleva el modelo térmico (temperaturas que suben y bajan con la carga, ventiladores que aceleran)
 * y dibuja el mapa térmico sobre las piezas que más calientan en la escena del calor.
 */
export function Heat() {
  const { parts, anchors } = useRig()
  const reducedMotion = useReducedMotion()
  const last = useRef(simClock.time)
  const sprites = useRef<(Sprite | null)[]>([])

  const spots = useMemo(() => {
    const list: { key: string; position: Vec3; size: number; part: 'cpu' | 'gpu' | 'fuente' }[] = [{ key: 'cpu', position: anchors.disipador, size: 13, part: 'cpu' }]
    if (parts.gpu) list.push({ key: 'gpu', position: anchors.gpu, size: 16, part: 'gpu' })
    list.push({ key: 'fuente', position: anchors.fuente, size: 10, part: 'fuente' })
    return list
  }, [anchors, parts.gpu])
  const materials = useMemo(
    () => spots.map(() => new SpriteMaterial({ map: glow(), transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: AdditiveBlending, toneMapped: false })),
    [spots],
  )
  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials])

  useFrame(() => {
    const dt = Math.min(Math.max(simClock.time - last.current, 0), 0.5)
    last.current = simClock.time
    const { progress, builderOpen } = useAppStore.getState()
    const phase = phaseAt(progress, reducedMotion)
    const inScene = !builderOpen && phase.index === HEAT_SCENE
    // Fuera de la escena el PC se queda en carga media, como mientras se navega.
    const load = inScene ? heat.load : 'media'
    const cpu = cpuTarget(parts.cpu, parts.cooler, parts.gpu, load)
    const gpu = parts.gpu ? gpuTarget(parts.gpu, load) : cpu.temp
    heat.cpu = reducedMotion ? cpu.temp : approach(heat.cpu, cpu.temp, dt)
    heat.gpu = reducedMotion ? gpu : approach(heat.gpu, gpu, dt)
    heat.throttling = cpu.throttling && heat.cpu > 99
    heat.power = totalPower(parts.cpu, parts.gpu, load)
    const boost = inScene ? fanBoost(Math.max(heat.cpu, heat.gpu)) : 1
    airflow.boost += (boost - airflow.boost) * Math.min(dt * 2, 1)
    airflow.time += dt * airflow.boost

    const weight = inScene ? 1 - phase.transition : 0
    spots.forEach((spot, i) => {
      const sprite = sprites.current[i]
      if (!sprite) return
      sprite.visible = weight > 0.01
      if (!sprite.visible) return
      const temp = spot.part === 'cpu' ? heat.cpu : spot.part === 'gpu' ? heat.gpu : AMBIENT + 8 + heat.power / 25
      // Late un poco, más deprisa cuanto más caliente está.
      const pulse = 1 + 0.08 * Math.sin(simClock.time * (2 + temp / 20))
      sprite.scale.setScalar(spot.size * (0.7 + 0.5 * Math.min(Math.max((temp - 30) / 65, 0), 1)) * pulse)
      setSprite(materials[i], temp, 0.8 * weight)
    })
  })

  return (
    <group>
      {spots.map((spot, i) => (
        <sprite
          key={spot.key}
          ref={(sprite) => {
            sprites.current[i] = sprite
          }}
          position={spot.position}
          material={materials[i]}
          visible={false}
          renderOrder={6}
        />
      ))}
    </group>
  )
}
