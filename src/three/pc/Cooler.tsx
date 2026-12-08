import { useMemo } from 'react'
import { CatmullRomCurve3, CurvePath, LineCurve3, MeshStandardMaterial, QuadraticBezierCurve3, TubeGeometry, Vector3, type Material } from 'three'
import type { Vec3 } from '../../types'
import { Logo, Rounded } from './cases/chassis'
import type { Badge, CoolerLook } from './looks'
import { ledMaterial, mat, paint } from './materials'
import { BoardBox, Fan, OnBoard } from './primitives'
import { CPU_SPOT as CPU, CPU_TOP, type CoolerShape, type Rig } from './rig'
import { useRig } from './rigContext'
import { Scatter, type ScatterItem } from './Scatter'
import { createLabel } from './textures'

const pumpLed = ledMaterial('#a78bfa', 2)
const radiatorBody = new MeshStandardMaterial({ color: '#202327', metalness: 0.5, roughness: 0.5 })

/** Rótulo con el estilo de la marca. */
function BadgeText({ badge, width, glow }: { badge: Badge; width: number; glow?: number }) {
  return <Logo text={badge.text} width={width} color={badge.color} font={badge.font} weight={badge.weight} italic={badge.italic} spacing={badge.spacing} glow={glow} />
}

/** Recorrido de un tubo de calor: tramos rectos unidos por codos redondeados. */
function bentPath(points: Vector3[], radius: number) {
  const path = new CurvePath<Vector3>()
  let from = points[0]
  for (let i = 1; i < points.length - 1; i++) {
    const corner = points[i]
    const inDir = corner.clone().sub(points[i - 1])
    const outDir = points[i + 1].clone().sub(corner)
    const r = Math.min(radius, inDir.length() / 2, outDir.length() / 2)
    const a = corner.clone().addScaledVector(inDir.normalize(), -r)
    const b = corner.clone().addScaledVector(outDir.normalize(), r)
    path.add(new LineCurve3(from, a))
    path.add(new QuadraticBezierCurve3(a, corner, b))
    from = b
  }
  path.add(new LineCurve3(from, points[points.length - 1]))
  return path
}

/** Tubo de calor doblado en U, con sus puntas cerradas. */
function HeatPipe({ points, material, tips }: { points: Vec3[]; material: Material; tips: boolean }) {
  const geometry = useMemo(
    () =>
      new TubeGeometry(
        bentPath(
          points.map((p) => new Vector3(...p)),
          0.9,
        ),
        80,
        0.3,
        12,
        false,
      ),
    [points],
  )
  return (
    <group>
      <mesh geometry={geometry} material={material} castShadow />
      {tips &&
        [points[0], points[points.length - 1]].map((p) => (
          <mesh key={p.join()} position={p} material={material}>
            <sphereGeometry args={[0.3, 16, 12]} />
          </mesh>
        ))}
    </group>
  )
}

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

/** Grapas de alambre: enganchan las esquinas del ventilador a las muescas de la torre. */
function Clips({ rig, u, h, size, color }: { rig: Rig; u: number; h: number; size: number; color: string }) {
  const wire = paint(color, 0.9, 0.3)
  const reach = size * 0.21 + 1.2
  return (
    <group>
      {[-1, 1].flatMap((side) =>
        [-1, 1].map((corner) => (
          <mesh key={`${side}${corner}`} position={rig.bp(u, CPU.v + side * (size / 2 + 0.07), h + corner * size * 0.4)} rotation-x={Math.PI / 2} material={wire}>
            <cylinderGeometry args={[0.06, 0.06, reach, 6]} />
          </mesh>
        )),
      )}
    </group>
  )
}

/** Remate de cada torre según el modelo: aleta grabada, tapa lisa, tapas con estrías o una tapa facetada para las dos. */
function TowerTop({ rig, c, look }: { rig: Rig; c: CoolerShape; look: CoolerLook }) {
  const [v0, v1] = c.finV
  const vm = (v0 + v1) / 2
  const style = look.top ?? 'lisa'
  const capMat = paint(look.cap, 0.8, style === 'aleta' ? 0.22 : 0.42)
  const twin = c.fins.length > 1

  if (style === 'facetas') {
    // Una sola tapa negra para las dos torres, con aristas en diagonal y el logo en medio.
    const u0 = c.fins[0].u0 - 0.15
    const u1 = c.fins[c.fins.length - 1].u1 + 0.15
    const um = (u0 + u1) / 2
    const ridge = paint('#3a3d42', 0.8, 0.3)
    return (
      <group>
        <Rounded args={[0.6, v1 - v0 + 0.3, u1 - u0]} radius={0.25} position={rig.bp(um, vm, c.top + 0.3)} material={capMat} />
        <OnBoard at={rig.bp(um, vm, c.top + 0.61)}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (u1 - u0) * 0.27, 0, 0]} rotation-z={s * 0.5} material={ridge}>
              <boxGeometry args={[0.12, (v1 - v0) * 0.95, 0.04]} />
            </mesh>
          ))}
          {look.topText && (
            <group position-z={0.03}>
              <BadgeText badge={look.topText} width={4.6} />
            </group>
          )}
        </OnBoard>
      </group>
    )
  }

  return (
    <group>
      {c.fins.map((stack, i) => {
        const um = (stack.u0 + stack.u1) / 2
        const width = stack.u1 - stack.u0
        const thick = style === 'aleta' ? 0.12 : style === 'rayas' ? 0.5 : 0.35
        // En las dobles torres el logo va en la de delante.
        const showText = look.topText && (!twin || i === c.fins.length - 1 || style === 'aleta')
        return (
          <group key={stack.u0}>
            {style === 'rayas' ? (
              <Rounded args={[thick, v1 - v0 + 0.2, width + 0.2]} radius={0.18} position={rig.bp(um, vm, c.top + thick / 2)} material={capMat} />
            ) : (
              <BoardBox u={[stack.u0 - 0.05, stack.u1 + 0.05]} v={[v0 - 0.05, v1 + 0.05]} h={[c.top, c.top + thick]} material={capMat} />
            )}
            <OnBoard at={rig.bp(um, vm, c.top + thick + 0.01)} along>
              {style === 'rayas' &&
                // Estrías plateadas a lo largo de la tapa.
                [-1, 1].map((s) => (
                  <mesh key={s} position={[0, s * width * 0.36, 0]} material={paint('#9ca3af', 0.9, 0.3)}>
                    <boxGeometry args={[v1 - v0 - 0.8, 0.12, 0.03]} />
                  </mesh>
                ))}
              {showText && look.topText && <BadgeText badge={look.topText} width={style === 'aleta' ? 3.6 : twin ? 4.2 : 5.2} />}
            </OnBoard>
          </group>
        )
      })}
    </group>
  )
}

/** Torre (o torres) de aletas atravesadas por tubos de calor en U. */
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
  const n = look.pipeCount ?? 5
  const covered = look.top === 'rayas' || look.top === 'facetas'
  const pipes = useMemo(() => {
    const tip = covered ? c.top - 0.1 : c.top + 0.4
    const baseH = CPU_TOP + 0.55
    const knee = baseH + 1.7
    const span = c.finV[1] - c.finV[0] - 2.4
    const legV = (k: number, count: number) => c.finV[0] + 1.2 + (count === 1 ? span / 2 : (k * span) / (count - 1))
    // Las puntas van en dos filas al tresbolillo.
    const row = (k: number) => (k % 2 ? 0.9 : -0.9)
    const list: [number, number, number][][] = []
    if (c.fins.length > 1) {
      // Doble torre: cada tubo cruza la base a lo largo y sube por una torre y por la otra.
      const [a, b] = c.fins
      for (let k = 0; k < n; k++) {
        const v = legV(k, n)
        const ua = (a.u0 + a.u1) / 2 + row(k)
        const ub = (b.u0 + b.u1) / 2 + row(k)
        const vb = CPU.v + (k - (n - 1) / 2) * 0.62
        list.push([
          [ua, v, tip],
          [ua, v, knee],
          [CPU.u - 1.6, vb, baseH],
          [CPU.u + 1.6, vb, baseH],
          [ub, v, knee],
          [ub, v, tip],
        ])
      }
    } else {
      // Torre simple: cada tubo cruza la base de lado a lado y sube por los dos extremos de la torre.
      const mid = (c.fins[0].u0 + c.fins[0].u1) / 2
      for (let i = 0; i < n; i++) {
        const left = n - 1 - i
        const right = n + i
        const ub = CPU.u + (i - (n - 1) / 2) * 0.66
        list.push([
          [mid + row(left), legV(left, 2 * n), tip],
          [mid + row(left), legV(left, 2 * n), knee],
          [ub, CPU.v - 1.6, baseH],
          [ub, CPU.v + 1.6, baseH],
          [mid + row(right), legV(right, 2 * n), knee],
          [mid + row(right), legV(right, 2 * n), tip],
        ])
      }
    }
    return list.map((points) => points.map(([u, v, h]) => rig.bp(u, v, h)))
  }, [rig, c, n, covered])
  const baseTop = CPU_TOP + 0.75
  const width = c.fins[0].u1 - c.fins[0].u0
  const pipeMat = paint(look.pipes, 0.9, 0.3)

  return (
    <group>
      <Base top={baseTop} />
      <BoardBox u={[CPU.u - 0.5, CPU.u + 0.5]} v={[CPU.v - 3.6, CPU.v + 3.6]} h={[baseTop, baseTop + 0.25]} material={mat.aluminumDark} />
      {pipes.map((points, i) => (
        <HeatPipe key={i} points={points} material={pipeMat} tips={!covered} />
      ))}
      <Scatter items={fins} material={paint(look.fins, 0.9, 0.35)} cast>
        <boxGeometry args={[0.05, c.finV[1] - c.finV[0], width]} />
      </Scatter>
      <TowerTop rig={rig} c={c} look={look} />
      {c.fans.map((fan) => (
        <group key={fan.u}>
          <CoolerFan rig={rig} u={fan.u} h={fan.h} size={fan.size} look={look} />
          {look.clips && <Clips rig={rig} u={fan.u} h={fan.h} size={fan.size} color={look.clips} />}
        </group>
      ))}
    </group>
  )
}

/** Aletas radiales de los disipadores de serie, alrededor de un núcleo. */
function RadialFins({ rig, c, look, finTop }: { rig: Rig; c: CoolerShape; look: CoolerLook; finTop: number }) {
  const radius = (c.finV[1] - c.finV[0]) / 2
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
      <mesh position={rig.bp(CPU.u, CPU.v, (c.finH0 + finTop) / 2)} rotation-z={Math.PI / 2} material={look.pipes === '#c07a45' ? mat.copper : mat.aluminumDark}>
        <cylinderGeometry args={[1.4, 1.4, finTop - c.finH0, 24]} />
      </mesh>
      <Scatter items={fins} material={paint(look.fins, 0.9, 0.35)} cast>
        <boxGeometry args={[finTop - c.finH0, 0.08, radius * 0.9]} />
      </Scatter>
    </group>
  )
}

/** Pila de aletas verticales atravesada por dos tubos que salen de la base, suben y vuelven hacia el centro (NH-L9x65). */
function StackedFins({ rig, c, look, finTop }: { rig: Rig; c: CoolerShape; look: CoolerLook; finTop: number }) {
  const [v0, v1] = c.finV
  const u0 = c.fins[0].u0
  const u1 = c.fins[0].u1
  const bottom = c.finH0 + 0.8
  const fins = useMemo<ScatterItem[]>(() => {
    const count = Math.round((u1 - u0) / 0.2)
    return Array.from({ length: count }, (_, i) => ({ position: rig.bp(u0 + (i + 0.5) * ((u1 - u0) / count), (v0 + v1) / 2, (bottom + finTop) / 2) }))
  }, [rig, u0, u1, v0, v1, bottom, finTop])
  const n = look.pipeCount ?? 2
  const pipes = useMemo(() => {
    const baseH = CPU_TOP + 0.45
    const out = (u1 - u0) / 2 - 0.6
    return Array.from({ length: n }, (_, k) => {
      const v = CPU.v + (k - (n - 1) / 2) * 2.6
      const hk = bottom + ((k + 1) / (n + 1)) * (finTop - bottom)
      return (
        [
          [CPU.u - 0.6, v, hk],
          [CPU.u - out, v, hk],
          [CPU.u - out, v, baseH],
          [CPU.u + out, v, baseH],
          [CPU.u + out, v, hk],
          [CPU.u + 0.6, v, hk],
        ] as Vec3[]
      ).map(([u, vv, h]) => rig.bp(u, vv, h))
    })
  }, [rig, n, u0, u1, bottom, finTop])
  const pipeMat = paint(look.pipes, 0.9, 0.3)
  return (
    <group>
      {pipes.map((points, i) => (
        <HeatPipe key={i} points={points} material={pipeMat} tips={false} />
      ))}
      <Scatter items={fins} material={paint(look.fins, 0.9, 0.35)} cast>
        <boxGeometry args={[finTop - bottom, v1 - v0, 0.04]} />
      </Scatter>
    </group>
  )
}

/** Disipador de bajo perfil: aletas bajas y un ventilador encima que sopla hacia la placa. */
function LowProfile({ rig, c, look }: { rig: Rig; c: CoolerShape; look: CoolerLook }) {
  const fan = c.fans[0]
  const finTop = fan.h - fan.size * 0.105
  const hubFace = fan.h + (fan.size * 0.21) / 2 + 0.02
  return (
    <group>
      <Base top={c.finH0} />
      {look.low === 'apilado' ? <StackedFins rig={rig} c={c} look={look} finTop={finTop} /> : <RadialFins rig={rig} c={c} look={look} finTop={finTop} />}
      {look.shroud && (
        // Disipador de serie: carcasa redonda de plástico alrededor del ventilador.
        <mesh position={rig.bp(CPU.u, CPU.v, fan.h)} rotation-z={Math.PI / 2} material={paint(look.shroud, 0.1, 0.6)} castShadow>
          <cylinderGeometry args={[fan.size * 0.52, fan.size * 0.55, fan.size * 0.24, 48, 1, true]} />
        </mesh>
      )}
      <CoolerFan rig={rig} u={fan.u} h={fan.h} size={fan.size} down look={look} />
      {look.hubText && (
        // Logo de la marca en el buje, del lado de los brazos del motor (que no gira).
        <OnBoard at={rig.bp(fan.u, CPU.v, hubFace)}>
          <mesh material={paint('#0e0f11', 0.2, 0.5)}>
            <circleGeometry args={[fan.size * 0.15, 32]} />
          </mesh>
          <group position-z={0.01}>
            <BadgeText badge={look.hubText} width={fan.size * 0.19} />
          </group>
        </OnBoard>
      )}
    </group>
  )
}

/** Tubo flexible de la refrigeración líquida. */
function Tube({ points }: { points: Vec3[] }) {
  const geometry = useMemo(() => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 40, 0.45, 12, false), [points])
  return <mesh geometry={geometry} material={mat.sleeve} castShadow />
}

/** Bomba redonda con pantalla (Kraken) o cuadrada con ventilador para el VRM (Liquid Freezer). */
function Pump({ rig, look, top }: { rig: Rig; look: CoolerLook; top: number }) {
  const screen = useMemo(
    () =>
      look.pump === 'pantalla'
        ? new MeshStandardMaterial({ map: createLabel(['42 °C', '1450 RPM'], { bg: '#0b1020', accent: '#7c3aed', width: 256, height: 256 }), emissive: '#ffffff', emissiveIntensity: 0.6, toneMapped: false })
        : null,
    [look.pump],
  )
  const bottom = CPU_TOP + 0.6
  const mid = (bottom + top) / 2

  if (look.pump === 'ventilador') {
    return (
      <group>
        <Rounded args={[top - bottom, 6.6, 6.6]} radius={0.8} position={rig.bp(CPU.u, CPU.v, mid)} material={mat.plastic} />
        {/* Tapa superior lisa con el logo */}
        <OnBoard at={rig.bp(CPU.u, CPU.v - 0.4, top + 0.01)}>
          <mesh material={paint('#0d0e10', 0.3, 0.35)}>
            <planeGeometry args={[5.4, 5.4]} />
          </mesh>
          {look.pumpText && (
            <group position-z={0.01}>
              <BadgeText badge={look.pumpText} width={3.4} />
            </group>
          )}
        </OnBoard>
        {/* Ventilador pequeño en la bomba que refresca el VRM */}
        <group position={rig.bp(CPU.u, CPU.v + 3.6, mid + 0.4)} rotation-x={-Math.PI / 2}>
          <Fan size={4} speed={2.4} look={look.fan} />
        </group>
      </group>
    )
  }

  return (
    <group>
      <mesh position={rig.bp(CPU.u, CPU.v, mid)} rotation-z={Math.PI / 2} material={mat.plastic} castShadow>
        <cylinderGeometry args={[3, 3, top - bottom, 48]} />
      </mesh>
      {screen ? (
        <group>
          {/* Pantalla redonda (temperatura y revoluciones) con su bisel */}
          <mesh position={rig.bp(CPU.u, CPU.v, top + 0.01)} rotation-y={Math.PI / 2} material={screen}>
            <circleGeometry args={[2.55, 48]} />
          </mesh>
          <mesh position={rig.bp(CPU.u, CPU.v, top + 0.02)} rotation-y={Math.PI / 2} material={paint('#3a3d43', 0.85, 0.3)}>
            <ringGeometry args={[2.55, 3.02, 48]} />
          </mesh>
        </group>
      ) : (
        <mesh position={rig.bp(CPU.u, CPU.v, top + 0.01)} rotation-y={Math.PI / 2} material={pumpLed}>
          <ringGeometry args={[2.2, 2.5, 48]} />
        </mesh>
      )}
      {look.pumpText && (
        // Logo en el costado de la bomba que mira al frontal de la caja.
        <group position={rig.bp(CPU.u + 3.04, CPU.v, mid)}>
          <BadgeText badge={look.pumpText} width={2} />
        </group>
      )}
    </group>
  )
}

/** Líquida todo en uno: bomba sobre la CPU, dos tubos y radiador con sus ventiladores en el techo. */
function Liquid({ rig, c, look }: { rig: Rig; c: CoolerShape; look: CoolerLook }) {
  const r = c.radiator
  const pumpTop = c.pump?.top ?? CPU_TOP + 3.4
  if (!r) return null
  return (
    <group>
      <Base top={CPU_TOP + 0.6} />
      <Pump rig={rig} look={look} top={pumpTop} />
      {c.tubes?.map((points, i) => (
        <Tube key={i} points={points} />
      ))}
      {/* En el techo se tumba a lo largo de z; de pie tras el frontal, a lo largo de y. */}
      <mesh position={r.center} material={radiatorBody} castShadow receiveShadow>
        <boxGeometry args={r.front ? [r.width, r.length, r.thickness] : [r.width, r.thickness, r.length]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={r.front ? [r.center[0], r.center[1] + side * (r.length / 2 - 0.8), r.center[2]] : [r.center[0], r.center[1], r.center[2] + side * (r.length / 2 - 0.8)]}
          material={mat.plastic}
        >
          <boxGeometry args={r.front ? [r.width + 0.2, 1.6, r.thickness + 0.3] : [r.width + 0.2, r.thickness + 0.3, 1.6]} />
        </mesh>
      ))}
      {r.fans.map((position) => (
        <group key={position.join()} position={position} rotation-x={r.front ? 0 : Math.PI / 2}>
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
