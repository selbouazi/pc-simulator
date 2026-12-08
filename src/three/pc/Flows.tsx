import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  SphereGeometry,
  SpriteMaterial,
  TubeGeometry,
  Vector3,
  type Mesh,
  type Sprite,
} from 'three'
import { scenes } from '../../data/scenes'
import { flowColors } from '../../data/visual'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useAppStore } from '../../store/useAppStore'
import type { Vec3 } from '../../types'
import { simClock } from '../simClock'
import { POST_CYCLE, POST_STEPS, postClock, type PostStep } from './bootSequence'
import { phaseAt, smooth, type Phase } from './choreography'
import { live } from './layout'
import { CPU_SPOT, type Rig } from './rig'
import { useRig } from './rigContext'

/**
 * Lo que viaja por dentro del PC en las escenas de la energía, el encendido y el arranque:
 * pulsos de cada tensión por los cables y las pistas, las señales del POST y los datos del SSD a la RAM.
 * Los colores son los de visual.ts, los mismos en toda la web.
 */

const sceneIndex = (id: string) => scenes.findIndex((scene) => scene.id === id)
const SCENES = { energia: sceneIndex('energia'), post: sceneIndex('post'), arranque: sceneIndex('arranque') }
type FlowScene = keyof typeof SCENES

const MAX_PARTICLES = 900

/** Recorrido con puntos a la misma distancia, para mover partículas a velocidad constante. */
class Path {
  readonly points: Vector3[]
  readonly lengths: number[]
  readonly length: number

  constructor(points: Vector3[]) {
    this.points = points
    this.lengths = [0]
    for (let i = 1; i < points.length; i++) this.lengths.push(this.lengths[i - 1] + points[i].distanceTo(points[i - 1]))
    this.length = this.lengths[this.lengths.length - 1] || 1
  }

  at(t: number, out: Vector3) {
    const target = Math.min(Math.max(t, 0), 1) * this.length
    let i = 1
    while (i < this.lengths.length - 1 && this.lengths[i] < target) i++
    const a = this.lengths[i - 1]
    const span = this.lengths[i] - a || 1
    return out.lerpVectors(this.points[i - 1], this.points[i], (target - a) / span)
  }
}

const v = (p: Vec3) => new Vector3(p[0], p[1], p[2])
/** Tramo curvo (un cable): se muestrea su curva para que las partículas vayan por encima del tubo. */
const curve = (points: Vec3[]) => new CatmullRomCurve3(points.map(v)).getSpacedPoints(40)
const line = (...parts: (Vec3 | Vector3[])[]) =>
  new Path(parts.flatMap((part) => (Array.isArray(part) && part[0] instanceof Vector3 ? (part as Vector3[]) : [v(part as Vec3)])))

interface Flow {
  scene: FlowScene
  path: Path
  color: Color
  /** El mismo color, más intenso para el bloom. */
  bright?: Color
  /** Radio de cada partícula (cm). */
  size: number
  count: number
  /** cm/s */
  speed: number
  /** Solo en el POST: tramo del ciclo en el que pasa la ráfaga. */
  step?: PostStep
  /** Ondulación de la corriente alterna (cm). */
  wobble?: number
}

interface Halo {
  scene: FlowScene
  position: Vector3
  color: Color
  size: number
  /** En el POST, cuándo se enciende (y sigue encendido hasta el final del ciclo). */
  from?: number
  /** Late con este periodo (s) fuera del POST. */
  pulse?: number
}

/** Por encima de 1 para que el bloom haga brillar las partículas. */
const GLOW = 2.4

const C = {
  v12: new Color(flowColors.energia12.color),
  v5: new Color(flowColors.energia5.color),
  v33: new Color(flowColors.energia33.color),
  datos: new Color(flowColors.datos.color),
  instrucciones: new Color(flowColors.instrucciones.color),
  control: new Color(flowColors.control.color),
  ok: new Color('#4ade80'),
  alterna: new Color('#fde68a'),
}
const bright = (color: Color) => color.clone().multiplyScalar(GLOW)

function buildFlows(rig: Rig) {
  const { bp, board: b, psu, cables, anchors, gpu } = rig
  const { h, d } = rig.case
  const flows: Flow[] = []
  const halos: Halo[] = []
  const H = 0.55
  /** Pista sobre la placa: primero a lo largo y luego a lo alto, como las de verdad. */
  const trace = (from: [number, number], to: [number, number]): Vec3[] => [bp(from[0], from[1], H), bp(to[0], from[1], H), bp(to[0], to[1], H)]

  const psuC = v(psu.center)
  // Por detrás de la bandeja de la placa, donde va el mazo de cables (no se ve).
  const back = rig.boardX - 1.6
  const fromPsu = (end: Vec3): Vec3[] => [psu.center, [back, psu.center[1], psu.center[2]], [back, end[1], end[2]]]

  const atxConn: [number, number] = [(b.atx24.u0 + b.atx24.u1) / 2, (b.atx24.v0 + b.atx24.v1) / 2]
  const epsConn: [number, number] = [-19.7, 43.1]
  const cpuUV: [number, number] = [CPU_SPOT.u, CPU_SPOT.v]
  const sticks = rig.ram.sticks
  const ramUV: [number, number] = [sticks.reduce((s, u) => s + u, 0) / Math.max(sticks.length, 1), b.ramV]
  const m2 = rig.ssd.m2.length ? b.m2[rig.ssd.m2[0].slot] ?? b.m2[0] : null
  const ssdUV: [number, number] | null = m2 ? [m2.u0 + 1, m2.v] : null
  const pcieUV: [number, number] = [(b.pcie[0].u0 + b.pcie[0].u1) / 2, b.pcie[0].v]
  const atxPath = [...fromPsu(cables.atx24[cables.atx24.length - 1]), curve([...cables.atx24].reverse())]
  const epsPath = [...fromPsu(cables.eps[cables.eps.length - 1]), curve([...cables.eps].reverse())]

  // ── Energía ──
  // La alterna llega por el cable de la pared hasta la parte de atrás de la fuente.
  const plug: Vec3 = [psu.center[0], psu.center[1], psu.z0 - 0.4]
  const wall: Vec3 = [psu.center[0], 0.3, -d / 2 - 14]
  flows.push({ scene: 'energia', path: line(wall, [psu.center[0], 0.3, -d / 2 - 4], [plug[0], plug[1], -d / 2 - 2], plug, psu.center), color: C.alterna, size: 0.54, count: 14, speed: 9, wobble: 0.45 })
  // 12 V a la CPU por el cable de 8 pines y, tras el VRM, hasta el zócalo.
  flows.push({ scene: 'energia', path: line(...epsPath, ...trace(epsConn, [-15.5, 41.5]), ...trace([-15.5, 41.5], cpuUV), bp(cpuUV[0], cpuUV[1], 0.9)), color: C.v12, size: 0.58, count: 18, speed: 13 })
  // Por el de 24 pines llegan las tres tensiones: 12 V a la ranura de la gráfica, 5 V a la RAM y 3,3 V al SSD.
  const atxConnP = bp(atxConn[0], atxConn[1], H)
  flows.push({ scene: 'energia', path: line(...atxPath, atxConnP, ...trace(atxConn, pcieUV), anchors.gpu), color: C.v12, size: 0.51, count: 16, speed: 12 })
  flows.push({ scene: 'energia', path: line(...atxPath, atxConnP, ...trace(atxConn, ramUV), anchors.ram), color: C.v5, size: 0.51, count: 14, speed: 11 })
  if (ssdUV) flows.push({ scene: 'energia', path: line(...atxPath, atxConnP, ...trace(atxConn, ssdUV), anchors.ssd), color: C.v33, size: 0.48, count: 12, speed: 10 })
  else flows.push({ scene: 'energia', path: line(...fromPsu(anchors.ssd), anchors.ssd), color: C.v5, size: 0.48, count: 10, speed: 10 })
  // La gráfica dedicada toma casi toda su energía de sus propios cables.
  for (const cable of cables.gpu) flows.push({ scene: 'energia', path: line(psu.center, curve([...cable].reverse()), anchors.gpu), color: C.v12, size: 0.58, count: 16, speed: 14 })
  halos.push({ scene: 'energia', position: psuC.clone(), color: C.alterna, size: 9, pulse: 1.4 })

  // ── Encendido (POST) ──
  // El botón de la caja, arriba delante, avisa a la placa por el cabezal del panel frontal.
  const button: Vec3 = [0, h - 0.4, d / 2 - 4]
  const header = bp(b.u1 - 2.6, b.v0 + 0.8, H)
  flows.push({ scene: 'post', step: 'boton', path: line(button, [0, h - 3, d / 2 - 3], [0, header[1] + 1, d / 2 - 3], [header[0] + 2, header[1] + 1, header[2] + 1], header), color: C.control, size: 0.85, count: 6, speed: 0 })
  // La placa pide energía a la fuente y la fuente responde por el mismo cable.
  const atxPathP = line(...atxPath, atxConnP)
  flows.push({ scene: 'post', step: 'pedirEnergia', path: line(header, ...trace([b.u1 - 2.6, b.v0 + 0.8], atxConn), [...atxPathP.points].reverse()), color: C.control, size: 0.8, count: 5, speed: 0 })
  flows.push({ scene: 'post', step: 'energia', path: line(...atxPath, atxConnP, ...trace(atxConn, cpuUV), bp(cpuUV[0], cpuUV[1], 0.9)), color: C.v12, size: 0.85, count: 10, speed: 0 })
  flows.push({ scene: 'post', step: 'energia', path: line(...epsPath, ...trace(epsConn, cpuUV), bp(cpuUV[0], cpuUV[1], 0.9)), color: C.v12, size: 0.85, count: 10, speed: 0 })
  // La CPU lee el firmware del chip de la BIOS.
  const bios = bp(b.bios.u, b.bios.v, H)
  flows.push({ scene: 'post', step: 'bios', path: line(bios, ...trace([b.bios.u, b.bios.v], cpuUV), bp(cpuUV[0], cpuUV[1], 0.9)), color: C.instrucciones, size: 0.85, count: 8, speed: 0 })
  halos.push({ scene: 'post', position: v(bios), color: C.instrucciones, size: 4, from: POST_STEPS.bios[0] })
  halos.push({ scene: 'post', position: v(anchors.cpu), color: C.ok, size: 6, from: POST_STEPS.bios[1] })
  // Comprueba la RAM, el almacenamiento y la gráfica.
  flows.push({ scene: 'post', step: 'ram', path: line(...trace(cpuUV, ramUV), anchors.ram), color: C.datos, size: 0.85, count: 8, speed: 0 })
  halos.push({ scene: 'post', position: v(anchors.ram), color: C.ok, size: 7, from: POST_STEPS.ram[1] })
  flows.push({ scene: 'post', step: 'almacenamiento', path: ssdUV ? line(...trace(cpuUV, ssdUV), anchors.ssd) : line(bp(cpuUV[0], cpuUV[1], H), anchors.ssd), color: C.datos, size: 0.85, count: 8, speed: 0 })
  halos.push({ scene: 'post', position: v(anchors.ssd), color: C.ok, size: 6, from: POST_STEPS.almacenamiento[1] })
  if (gpu) {
    flows.push({ scene: 'post', step: 'grafica', path: line(...trace(cpuUV, pcieUV), anchors.gpu), color: C.datos, size: 0.85, count: 8, speed: 0 })
    halos.push({ scene: 'post', position: v(anchors.gpu), color: C.ok, size: 8, from: POST_STEPS.grafica[1] })
  } else {
    // Con la gráfica integrada, la imagen sale de la propia CPU.
    halos.push({ scene: 'post', position: v(anchors.cpu), color: C.ok, size: 8, from: POST_STEPS.grafica[1] })
  }

  // ── Arranque: el sistema se copia del SSD a la RAM pasando por la CPU ──
  const cpuP = bp(cpuUV[0], cpuUV[1], 0.9)
  const ssdToCpu = ssdUV ? [anchors.ssd, ...trace(ssdUV, cpuUV)] : [anchors.ssd, bp(cpuUV[0], cpuUV[1], H)]
  flows.push({ scene: 'arranque', path: line(...ssdToCpu, cpuP, ...trace(cpuUV, ramUV), anchors.ram), color: C.datos, size: 0.6, count: 16, speed: 14 })
  halos.push({ scene: 'arranque', position: v(anchors.ram), color: C.datos, size: 8, pulse: 0.9 })
  halos.push({ scene: 'arranque', position: v(anchors.ssd), color: C.datos, size: 5, pulse: 1.3 })

  // Cable de la pared: se ve desde la escena de la energía hasta el final.
  const powerCord = new CatmullRomCurve3([v(plug), new Vector3(plug[0], plug[1], -d / 2 - 3), new Vector3(plug[0], 0.6, -d / 2 - 6), v(wall)])
  for (const flow of flows) {
    flow.bright = bright(flow.color)
    if (!flow.step) flow.count = Math.max(flow.count, Math.ceil(flow.path.length / 1.4))
  }
  return { flows, halos, powerCord }
}

/** Peso de una escena: 1 dentro de ella, y sube mientras la cámara llega desde la anterior. */
function sceneWeight(phase: Phase, index: number) {
  if (phase.index === index) return 1 - smooth(phase.transition) * 0.85
  if (phase.index === index - 1) return smooth(phase.transition)
  return 0
}

let glowTexture: CanvasTexture | null = null
function glow() {
  if (glowTexture) return glowTexture
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.25, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  glowTexture = new CanvasTexture(c)
  return glowTexture
}

function setHalo(sprite: Sprite, opacity: number, scale: number) {
  const material = sprite.material
  material.opacity = opacity
  sprite.visible = opacity > 0.01
  sprite.scale.setScalar(scale)
}

const dummy = new Object3D()
const point = new Vector3()

export function Flows() {
  const rig = useRig()
  const reducedMotion = useReducedMotion()
  const { flows, halos, powerCord } = useMemo(() => buildFlows(rig), [rig])
  const mesh = useRef<InstancedMesh>(null)
  const sprites = useRef<(Sprite | null)[]>([])
  const cordMesh = useRef<Mesh>(null)

  const geometry = useMemo(() => new SphereGeometry(1, 10, 8), [])
  const material = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), [])
  const haloMaterials = useMemo(
    () => halos.map((halo) => new SpriteMaterial({ map: glow(), color: halo.color, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: AdditiveBlending, toneMapped: false })),
    [halos],
  )

  useFrame(() => {
    const instanced = mesh.current
    if (!instanced) return
    const { progress, builderOpen } = useAppStore.getState()
    const phase = phaseAt(progress, reducedMotion)
    const off = builderOpen || live.explode > 0.01
    const weights: Record<FlowScene, number> = {
      energia: off ? 0 : sceneWeight(phase, SCENES.energia),
      post: off ? 0 : sceneWeight(phase, SCENES.post),
      arranque: off ? 0 : sceneWeight(phase, SCENES.arranque),
    }
    if (cordMesh.current) cordMesh.current.visible = !off && phase.index >= SCENES.energia
    const time = reducedMotion ? 0.5 : simClock.time
    const postT = postClock(simClock.time)

    let n = 0
    for (const flow of flows) {
      const weight = weights[flow.scene]
      if (weight <= 0.01) continue
      const len = flow.path.length
      for (let i = 0; i < flow.count && n < MAX_PARTICLES; i++) {
        let t: number
        let fade = 1
        if (flow.step) {
          // Ráfaga: las partículas van en fila y recorren el camino durante su tramo del ciclo.
          const [a, b] = POST_STEPS[flow.step]
          const p = (postT - a) / (b - a)
          t = p * 1.25 - i * 0.045
          if (t < 0 || t > 1) continue
          fade = 1 - i / (flow.count + 2)
        } else {
          t = (time * (flow.speed / len) + i / flow.count) % 1
          // Se encienden al salir y se apagan al llegar.
          fade = Math.min(t * 8, (1 - t) * 8, 1)
        }
        flow.path.at(t, point)
        if (flow.wobble) point.y += Math.sin(t * len * 0.9 - time * 6) * flow.wobble
        dummy.position.copy(point)
        dummy.scale.setScalar(flow.size * weight * fade)
        dummy.updateMatrix()
        instanced.setMatrixAt(n, dummy.matrix)
        instanced.setColorAt(n, flow.bright ?? flow.color)
        n++
      }
    }
    instanced.count = n
    instanced.instanceMatrix.needsUpdate = true
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true

    halos.forEach((halo, i) => {
      const sprite = sprites.current[i]
      if (!sprite) return
      const weight = weights[halo.scene]
      let k = 0
      if (halo.from !== undefined) {
        const since = postT - halo.from
        k = since < 0 ? 0 : Math.min(since * 4, 1) * Math.min((POST_CYCLE - postT) * 2, 1)
      } else if (halo.pulse) k = 0.55 + 0.45 * Math.sin((time / halo.pulse) * Math.PI * 2)
      setHalo(sprite, 0.75 * k * weight, halo.size * (0.85 + 0.15 * k))
    })
  })

  const cordGeometry = useMemo(() => new TubeGeometry(powerCord, 40, 0.35, 8, false), [powerCord])

  return (
    <group>
      <instancedMesh ref={mesh} args={[geometry, material, MAX_PARTICLES]} frustumCulled={false} />
      {halos.map((halo, i) => (
        <sprite
          key={i}
          ref={(el) => {
            sprites.current[i] = el
          }}
          position={halo.position}
          material={haloMaterials[i]}
          visible={false}
          renderOrder={3}
        />
      ))}
      <mesh ref={cordMesh} geometry={cordGeometry} visible={false}>
        <meshStandardMaterial color="#141517" roughness={0.6} />
      </mesh>
    </group>
  )
}
