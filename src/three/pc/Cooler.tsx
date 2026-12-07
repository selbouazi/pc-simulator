import { useMemo } from 'react'
import { CatmullRomCurve3, MeshStandardMaterial, TubeGeometry, Vector3 } from 'three'
import type { Vec3 } from '../../types'
import type { CoolerLook } from './looks'
import { ledMaterial, mat, paint } from './materials'
import { BoardBox, Fan } from './primitives'
import { CPU_SPOT as CPU, CPU_TOP, type CoolerShape, type Rig } from './rig'
import { useRig } from './rigContext'
import { Scatter, type ScatterItem } from './Scatter'
import { createLabel } from './textures'

const pumpLed = ledMaterial('#a78bfa', 2)
const radiatorBody = new MeshStandardMaterial({ color: '#202327', metalness: 0.5, roughness: 0.5 })

/** Base de cobre y bloque niquelado con la fijación al zócalo. */
function Base({ top }: { top: number }) {
  return (
    <group>
      <BoardBox u={[CPU.u - 2, CPU.u + 2]} v={[CPU.v - 2.4, CPU.v + 2.4]} h={[CPU_TOP, CPU_TOP + 0.25]} material={mat.copper} />
      <BoardBox u={[CPU.u - 2.1, CPU.u + 2.1]} v={[CPU.v - 2.5, CPU.v + 2.5]} h={[CPU_TOP + 0.25, top]} material={mat.nickel} />
    </group>
  )
}

/** Ventilador de disipador colocado en el marco de la placa. Sopla hacia atrás (torres) o hacia la placa (bajo perfil). */
function CoolerFan({ rig, u, h, size, down, look }: { rig: Rig; u: number; h: number; size: number; down?: boolean; look: CoolerLook }) {
  return (
    <group position={rig.bp(u, CPU.v, h)} rotation-y={down ? -Math.PI / 2 : 0}>
      <Fan size={size} speed={1.3} look={look.fan} />
    </group>
  )
}

/** Torre (o torres) de aletas atravesadas por tubos de calor de cobre. */
function Towers({ rig, c, look }: { rig: Rig; c: CoolerShape; look: CoolerLook }) {
  const fins = useMemo<ScatterItem[]>(() => {
    const items: ScatterItem[] = []
    const count = Math.round((c.top - c.finH0) * 2.9)
    const pitch = (c.top - c.finH0) / count
    for (const stack of c.fins) {
      for (let i = 0; i < count; i++) items.push({ position: rig.bp((stack.u0 + stack.u1) / 2, (c.finV[0] + c.finV[1]) / 2, c.finH0 + (i + 0.5) * pitch) })
    }
    return items
  }, [rig, c])
  const pipes = useMemo(() => {
    const list: [number, number][] = []
    for (const stack of c.fins) {
      const a = stack.u0 + 1.2
      const b = stack.u1 - 1.2
      list.push([a, CPU.v - 2.1], [b, CPU.v - 1.1], [a, CPU.v], [b, CPU.v + 1.1], [a, CPU.v + 2.1])
    }
    return list
  }, [c])
  const baseTop = CPU_TOP + 0.75
  const pipeLength = c.top + 0.4 - (CPU_TOP + 0.2)
  const width = c.fins[0].u1 - c.fins[0].u0

  return (
    <group>
      <Base top={baseTop} />
      <BoardBox u={[CPU.u - 0.5, CPU.u + 0.5]} v={[CPU.v - 3.6, CPU.v + 3.6]} h={[baseTop, baseTop + 0.25]} material={mat.aluminumDark} />
      {pipes.map(([u, v]) => (
        <group key={`${u}${v}`}>
          <mesh position={rig.bp(u, v, CPU_TOP + 0.2 + pipeLength / 2)} rotation-z={Math.PI / 2} material={paint(look.pipes, 0.9, 0.3)} castShadow>
            <cylinderGeometry args={[0.3, 0.3, pipeLength, 20]} />
          </mesh>
          <mesh position={rig.bp(u, v, c.top + 0.42)} rotation-z={Math.PI / 2} material={paint(look.pipes, 0.9, 0.25)}>
            <sphereGeometry args={[0.3, 16, 12]} />
          </mesh>
        </group>
      ))}
      <Scatter items={fins} material={paint(look.fins, 0.9, 0.35)} cast>
        <boxGeometry args={[0.05, c.finV[1] - c.finV[0], width]} />
      </Scatter>
      {c.fins.map((stack) => (
        <BoardBox key={stack.u0} u={[stack.u0 - 0.05, stack.u1 + 0.05]} v={[c.finV[0] - 0.05, c.finV[1] + 0.05]} h={[c.top, c.top + 0.3]} material={paint(look.cap, 0.8, 0.3)} />
      ))}
      {c.fans.map((fan) => (
        <CoolerFan key={fan.u} rig={rig} u={fan.u} h={fan.h} size={fan.size} look={look} />
      ))}
    </group>
  )
}

/** Disipador de bajo perfil: aletas radiales bajas y un ventilador encima que sopla hacia la placa. */
function LowProfile({ rig, c, look }: { rig: Rig; c: CoolerShape; look: CoolerLook }) {
  const fan = c.fans[0]
  const radius = (c.finV[1] - c.finV[0]) / 2
  const finTop = fan.h - fan.size * 0.105
  const fins = useMemo<ScatterItem[]>(
    () =>
      Array.from({ length: 36 }, (_, i) => {
        const angle = (i / 36) * Math.PI * 2
        return {
          position: rig.bp(CPU.u + Math.cos(angle) * radius * 0.55, CPU.v + Math.sin(angle) * radius * 0.55, (c.finH0 + finTop) / 2),
          rotation: [-angle, 0, 0] as Vec3,
        }
      }),
    [rig, c, radius, finTop],
  )
  return (
    <group>
      <Base top={c.finH0} />
      <mesh position={rig.bp(CPU.u, CPU.v, (c.finH0 + finTop) / 2)} rotation-z={Math.PI / 2} material={mat.aluminumDark}>
        <cylinderGeometry args={[1.4, 1.4, finTop - c.finH0, 24]} />
      </mesh>
      <Scatter items={fins} material={paint(look.fins, 0.9, 0.35)} cast>
        <boxGeometry args={[finTop - c.finH0, 0.08, radius * 0.9]} />
      </Scatter>
      {look.shroud && (
        // Disipador de serie: carcasa redonda de plástico alrededor del ventilador.
        <mesh position={rig.bp(CPU.u, CPU.v, fan.h)} rotation-z={Math.PI / 2} material={paint(look.shroud, 0.1, 0.6)} castShadow>
          <cylinderGeometry args={[fan.size * 0.52, fan.size * 0.55, fan.size * 0.24, 48, 1, true]} />
        </mesh>
      )}
      <CoolerFan rig={rig} u={fan.u} h={fan.h} size={fan.size} down look={look} />
    </group>
  )
}

/** Tubo flexible de la refrigeración líquida. */
function Tube({ points }: { points: Vec3[] }) {
  const geometry = useMemo(() => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 40, 0.45, 12, false), [points])
  return <mesh geometry={geometry} material={mat.sleeve} castShadow />
}

/** Líquida todo en uno: bomba sobre la CPU, dos tubos y radiador con sus ventiladores en el techo. */
function Liquid({ rig, c, look }: { rig: Rig; c: CoolerShape; look: CoolerLook }) {
  const r = c.radiator
  const pumpTop = c.pump?.top ?? CPU_TOP + 3.4
  const screen = useMemo(
    () =>
      look.pump === 'pantalla'
        ? new MeshStandardMaterial({ map: createLabel(['42 °C', 'CPU · 1450 RPM'], { bg: '#0b1020', accent: '#7c3aed', width: 256, height: 256 }), emissive: '#ffffff', emissiveIntensity: 0.6, toneMapped: false })
        : null,
    [look.pump],
  )
  if (!r) return null
  return (
    <group>
      <Base top={CPU_TOP + 0.6} />
      <mesh position={rig.bp(CPU.u, CPU.v, (CPU_TOP + 0.6 + pumpTop) / 2)} rotation-z={Math.PI / 2} material={mat.plastic} castShadow>
        <cylinderGeometry args={[3, 3, pumpTop - CPU_TOP - 0.6, 48]} />
      </mesh>
      {screen ? (
        // Bomba con pantalla redonda (temperatura y revoluciones).
        <mesh position={rig.bp(CPU.u, CPU.v, pumpTop + 0.01)} rotation-y={Math.PI / 2} material={screen}>
          <circleGeometry args={[2.6, 48]} />
        </mesh>
      ) : (
        <mesh position={rig.bp(CPU.u, CPU.v, pumpTop + 0.01)} rotation-y={Math.PI / 2} material={pumpLed}>
          <ringGeometry args={[2.2, 2.5, 48]} />
        </mesh>
      )}
      {look.pump === 'ventilador' && (
        // Ventilador pequeño en la bomba que refresca el VRM.
        <group position={rig.bp(CPU.u, CPU.v + 3.6, (CPU_TOP + pumpTop) / 2 + 0.4)} rotation-x={-Math.PI / 2}>
          <Fan size={4} speed={2.4} look={look.fan} />
        </group>
      )}
      {c.tubes?.map((points, i) => (
        <Tube key={i} points={points} />
      ))}
      <mesh position={r.center} material={radiatorBody} castShadow receiveShadow>
        <boxGeometry args={[r.width, r.thickness, r.length]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[r.center[0], r.center[1], r.center[2] + side * (r.length / 2 - 0.8)]} material={mat.plastic}>
          <boxGeometry args={[r.width + 0.2, r.thickness + 0.3, 1.6]} />
        </mesh>
      ))}
      {r.fans.map((position) => (
        <group key={position.join()} position={position} rotation-x={Math.PI / 2}>
          <Fan size={r.fanSize} speed={1.2} look={look.fan} />
        </group>
      ))}
    </group>
  )
}

/**
 * Disipador de CPU de cualquiera de los cuatro tipos del catálogo:
 * bajo perfil, torre, doble torre o líquida todo en uno.
 */
export function Cooler() {
  const rig = useRig()
  const c = rig.cooler
  const look = rig.looks.cooler
  if (c.type === 'liquida') return <Liquid rig={rig} c={c} look={look} />
  if (c.type === 'bajo-perfil') return <LowProfile rig={rig} c={c} look={look} />
  return <Towers rig={rig} c={c} look={look} />
}
