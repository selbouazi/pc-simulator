import { useMemo } from 'react'
import { ExtrudeGeometry, Path, Shape } from 'three'
import type { Vec3 } from '../../types'
import { Logo } from './cases/chassis'
import { ON_GPU } from './dims'
import type { GpuLook } from './looks'
import { mat, paint } from './materials'
import { Fan, OnBoard } from './primitives'
import type { GpuShape, Rig } from './rig'
import { useRig } from './rigContext'
import { Scatter, type ScatterItem } from './Scatter'

/** Placa de plástico o metal con un agujero por ventilador (en el plano local XY). */
function plateGeometry(length: number, height: number, holes: { x: number; r: number }[], corner: number) {
  const w = length / 2
  const h = height / 2
  const c = Math.min(corner, h * 0.4)
  const shape = new Shape()
  shape.moveTo(-w + c, -h)
  shape.lineTo(w - c, -h)
  shape.lineTo(w, -h + c)
  shape.lineTo(w, h - c)
  shape.lineTo(w - c, h)
  shape.lineTo(-w + c, h)
  shape.lineTo(-w, h - c)
  shape.lineTo(-w, -h + c)
  shape.closePath()
  for (const hole of holes) {
    const path = new Path()
    path.absarc(hole.x, 0, hole.r, 0, Math.PI * 2, true)
    shape.holes.push(path)
  }
  return new ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 64 })
}

interface Parts {
  rig: Rig
  g: GpuShape
  look: GpuLook
}

/** Rótulos del canto que se ve a través del cristal, con la letra de cada marca. */
function EdgeBadges({ rig, g, look, at }: Parts & { at: number[] }) {
  const length = g.u1 - g.u0
  const thick = g.pcbV - g.shroudV
  const tall = Math.min(1.1, thick * 0.26)
  return (
    <group>
      {look.edge.map((badge, i) => {
        const width = Math.min(length * 0.3, [...badge.text].length * 0.62 * tall * (1 + (badge.spacing ?? 0)))
        return (
          <OnBoard key={badge.text} at={rig.bp(g.u0 + length * at[i], g.shroudV + thick * 0.56, g.ht + 0.04)}>
            <Logo text={badge.text} width={width} color={badge.color} font={badge.font} weight={badge.weight} italic={badge.italic} spacing={badge.spacing} glow={i === 0 ? look.edgeGlow : 0} />
          </OnBoard>
        )
      })}
    </group>
  )
}

/** Aletas del radiador a lo largo de la tarjeta. Algunas se pintan (las tres rojas de la referencia de AMD). */
function Fins({ rig, g, from, to, painted, tint }: { rig: Rig; g: GpuShape; from: number; to: number; painted?: { at: number[]; color: string }; tint?: string }) {
  const { plain, colored } = useMemo(() => {
    const count = Math.max(8, Math.round((to - from) * 3.6))
    const hc = (g.hb + g.ht) / 2 - 0.2
    const v = (g.shroudV + 0.5 + g.pcbV) / 2
    const plainItems: ScatterItem[] = []
    const coloredItems: ScatterItem[] = []
    for (let i = 0; i < count; i++) {
      const u = from + 0.6 + i * ((to - from - 1.2) / (count - 1))
      const item = { position: rig.bp(u, v, hc) }
      if (painted?.at.some((at) => Math.abs(at - u) < 0.16)) coloredItems.push(item)
      else plainItems.push(item)
    }
    return { plain: plainItems, colored: coloredItems }
  }, [rig, g, from, to, painted])
  const span = g.ht - g.hb - 1.2
  const height = g.pcbV - (g.shroudV + 0.5)
  return (
    <group>
      <Scatter items={plain} material={tint ? paint(tint, 0.8, 0.4) : mat.aluminum}>
        <boxGeometry args={[span, height, 0.05]} />
      </Scatter>
      {colored.length > 0 && painted && (
        <Scatter items={colored} material={paint(painted.color, 0.3, 0.4)}>
          <boxGeometry args={[span + 0.1, height, 0.12]} />
        </Scatter>
      )}
    </group>
  )
}

/** Cubierta inferior con un hueco por ventilador, en el color del modelo. */
function Shroud({ rig, g, look, holes, length, center }: Parts & { holes: number[]; length: number; center: number }) {
  const hc = (g.hb + g.ht) / 2
  const geometry = useMemo(
    () => plateGeometry(length, g.ht - g.hb, holes.map((u) => ({ x: u - center, r: g.fanSize * 0.49 })), look.style === 'doble-marca' || look.style === 'triple-marca' ? 1.8 : 0.6),
    [length, g, holes, center, look.style],
  )
  return (
    <group position={rig.bp(center, g.shroudV, hc)} quaternion={ON_GPU}>
      <mesh geometry={geometry} material={paint(look.shroud, look.style === 'founders' ? 0.7 : 0.3, 0.45)} castShadow receiveShadow />
    </group>
  )
}

/** Ventiladores que miran hacia abajo, bajo la cubierta. */
function BottomFans({ rig, g, look, at }: Parts & { at: number[] }) {
  const hc = (g.hb + g.ht) / 2
  return (
    <group>
      {at.map((u) => (
        <group key={u} position={rig.bp(u, g.shroudV + 0.3, hc)} rotation-x={Math.PI / 2}>
          <Fan size={g.fanSize} frame={false} speed={1.6} look={look.fan} />
        </group>
      ))}
    </group>
  )
}

/** Tarjeta de marca (dos o tres ventiladores): cubierta angulosa con franjas de color y, las grandes, barra de luz. */
function PartnerCard(p: Parts) {
  const { rig, g, look } = p
  const length = g.u1 - g.u0
  const center = (g.u0 + g.u1) / 2
  const thick = g.pcbV - g.shroudV
  const accent = paint(look.accent, 0.5, 0.35)
  return (
    <group>
      <Fins rig={rig} g={g} from={g.u0} to={g.u1} />
      <Shroud {...p} holes={g.fanU} length={length} center={center} />
      <BottomFans {...p} at={g.fanU} />
      {/* Franjas en diagonal entre los ventiladores */}
      {g.fanU.slice(0, -1).map((u, i) => (
        <mesh key={u} position={rig.bp((u + g.fanU[i + 1]) / 2, g.shroudV - 0.12, (g.hb + g.ht) / 2)} rotation-y={0.5} material={accent}>
          <boxGeometry args={[0.35, 0.08, g.ht - g.hb - 1]} />
        </mesh>
      ))}
      {/* Canto: lateral de la cubierta, línea de color y pegatina */}
      <mesh position={rig.bp(center, (g.shroudV + g.pcbV) / 2, g.ht - 0.15)} material={paint(look.shroud, 0.3, 0.45)} castShadow>
        <boxGeometry args={[0.3, thick, length]} />
      </mesh>
      {/* La cubierta cierra también el extremo delantero */}
      <mesh position={rig.bp(g.u1 - 0.15, (g.shroudV + g.pcbV) / 2, (g.hb + g.ht) / 2)} material={paint(look.shroud, 0.3, 0.45)}>
        <boxGeometry args={[g.ht - g.hb, thick, 0.3]} />
      </mesh>
      <mesh position={rig.bp(center, g.shroudV + 0.5, g.ht + 0.01)} material={accent}>
        <boxGeometry args={[0.05, 0.3, length - 1]} />
      </mesh>
      <EdgeBadges {...p} at={look.light ? [0.24, 0.5] : [0.26, 0.66]} />
      {look.light && (
        <mesh position={rig.bp(center + length * 0.28, g.shroudV + thick * 0.3, g.ht + 0.03)} material={paint(look.light, 0, 0, 1.3)}>
          <boxGeometry args={[0.05, 0.22, length * 0.3]} />
        </mesh>
      )}
    </group>
  )
}

/**
 * Founders Edition: marco negro de metal, un ventilador abajo junto a la escuadra y otro arriba al final,
 * que hace pasar el aire a través del radiador (se ve por el hueco de la placa trasera).
 */
function FoundersCard(p: Parts) {
  const { rig, g, look } = p
  const length = g.u1 - g.u0
  const center = (g.u0 + g.u1) / 2
  const front = g.u0 + length * 0.26
  const back = g.u0 + length * 0.72
  const hc = (g.hb + g.ht) / 2
  const thick = g.pcbV - g.shroudV
  const frame = paint('#1c1d20', 0.85, 0.25)
  return (
    <group>
      <Fins rig={rig} g={g} from={g.u0 + length * 0.5} to={g.u1 - 0.4} tint={look.accent} />
      <Shroud {...p} holes={[front]} length={length} center={center} />
      <BottomFans {...p} at={[front]} />
      {/* Ventilador de paso, en la cara de arriba, visto a través de la placa trasera */}
      <group position={rig.bp(back, g.pcbV + 0.6, hc)} rotation-x={-Math.PI / 2}>
        <Fan size={g.fanSize} frame={false} speed={1.6} look={look.fan} />
      </group>
      {/* Marco del canto con aristas pulidas y el radiador a la vista en la mitad trasera */}
      {[g.shroudV + 0.25, g.pcbV - 0.1].map((v) => (
        <mesh key={v} position={rig.bp(center, v, g.ht - 0.1)} material={frame}>
          <boxGeometry args={[0.4, 0.5, length]} />
        </mesh>
      ))}
      <mesh position={rig.bp(g.u0 + length * 0.25, (g.shroudV + g.pcbV) / 2, g.ht - 0.15)} material={paint(look.shroud, 0.7, 0.4)}>
        <boxGeometry args={[0.3, thick, length * 0.5]} />
      </mesh>
      <EdgeBadges {...p} at={[0.25]} />
    </group>
  )
}

/** Referencia de AMD: carcasa de aluminio gris oscuro, ventiladores enrasados y tres aletas rojas en el canto. */
function AmdReferenceCard(p: Parts) {
  const { rig, g, look } = p
  const length = g.u1 - g.u0
  const center = (g.u0 + g.u1) / 2
  const thick = g.pcbV - g.shroudV
  const painted = useMemo(() => ({ at: [center - 0.6, center, center + 0.6], color: look.accent }), [center, look.accent])
  const window: Vec3 = rig.bp(center, (g.shroudV + g.pcbV) / 2, g.ht - 0.15)
  return (
    <group>
      <Fins rig={rig} g={g} from={g.u0} to={g.u1} painted={painted} />
      <Shroud {...p} holes={g.fanU} length={length} center={center} />
      <BottomFans {...p} at={g.fanU} />
      {/* Canto de aluminio con una ventana central por donde asoman las aletas rojas */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[window[0], window[1], window[2] + side * (length / 4 + 1.2)]} material={paint(look.shroud, 0.7, 0.35)} castShadow>
          <boxGeometry args={[0.3, thick, length / 2 - 2.4]} />
        </mesh>
      ))}
      <EdgeBadges {...p} at={[0.2]} />
      {look.light &&
        [g.shroudV + 0.35, g.pcbV - 0.35].map((v) => (
          <mesh key={v} position={rig.bp(center, v, g.ht + 0.02)} material={paint(look.light ?? '#ff3b3b', 0, 0, 2)}>
            <boxGeometry args={[0.05, 0.12, 4.4]} />
          </mesh>
        ))}
    </group>
  )
}

/** Perfil bajo: PCB corta, disipador de aluminio y un ventilador pequeño. */
function LowProfileCard(p: Parts) {
  const { rig, g, look } = p
  const length = g.u1 - g.u0
  const center = (g.u0 + g.u1) / 2
  const hc = (g.hb + g.ht) / 2
  return (
    <group>
      <Fins rig={rig} g={g} from={g.u0 + 1} to={g.u1 - 1} />
      <mesh position={rig.bp(center, g.shroudV + 0.15, hc)} material={paint(look.shroud, 0.3, 0.5)}>
        <boxGeometry args={[g.ht - g.hb, 0.3, length - 1]} />
      </mesh>
      <BottomFans {...p} at={g.fanU} />
    </group>
  )
}

/** Tarjeta gráfica con el diseño real de cada modelo, a la medida que dice el esqueleto. */
export function Gpu() {
  const rig = useRig()
  const g = rig.gpu
  const gpu = rig.parts.gpu
  const look = rig.looks.gpu
  if (!g || !gpu || !look) return null

  const length = g.u1 - g.u0
  const uc = (g.u0 + g.u1) / 2
  const hc = (g.hb + g.ht) / 2
  const span = g.ht - g.hb
  const pcbTop = g.pcbV + 0.16
  const pinW = g.power.kind === '16 pines' ? 1.6 : 2
  const pinH = g.power.kind === '16 pines' ? 0.6 : 0.9
  const slots = Math.max(1, Math.ceil(gpu.slots))
  const { bp } = rig
  const parts = { rig, g, look }

  return (
    <group>
      {/* PCB (más corta que la cubierta en las Founders) y contactos dorados */}
      <mesh position={bp(g.u0 + (look.style === 'founders' ? length * 0.33 : length / 2) + 0.2, g.pcbV + 0.08, hc)} material={mat.pcbBlack} castShadow receiveShadow>
        <boxGeometry args={[span, 0.16, (look.style === 'founders' ? length * 0.66 : length) - 0.4]} />
      </mesh>
      <mesh position={bp(g.u0 + 5.45, g.pcbV + 0.08, g.hb - 0.35)} material={mat.gold}>
        <boxGeometry args={[0.7, 0.17, gpu.pcie.lanes >= 16 ? 8.9 : gpu.pcie.lanes === 8 ? 5.6 : 3.9]} />
      </mesh>
      {/* Placa trasera (la Founders deja un hueco para el ventilador de paso) */}
      {look.style !== 'perfil-bajo' && (
        <mesh position={bp(look.style === 'founders' ? g.u0 + length * 0.26 : uc + 0.2, pcbTop + 0.14, hc + 0.1)} material={paint(look.backplate, 0.7, 0.35)} castShadow>
          <boxGeometry args={[span - 0.4, 0.2, (look.style === 'founders' ? length * 0.52 : length) - 0.6]} />
        </mesh>
      )}
      {look.backplateText && (
        // Logo de la placa trasera, mirando hacia arriba.
        <group position={bp(g.u0 + length * (look.style === 'founders' ? 0.28 : 0.62), pcbTop + 0.25, hc)} quaternion={ON_GPU}>
          <Logo
            text={look.backplateText.text}
            width={Math.min(length * 0.3, [...look.backplateText.text].length * 0.75 * (1 + (look.backplateText.spacing ?? 0)))}
            color={look.backplateText.color}
            weight={look.backplateText.weight}
            italic={look.backplateText.italic}
            spacing={look.backplateText.spacing}
          />
        </group>
      )}
      {[-0.9, 0.9].map((dh) => (
        <mesh key={dh} position={bp(uc, g.shroudV + Math.min(2.4, (g.pcbV - g.shroudV) * 0.45), hc + dh)} rotation-x={Math.PI / 2} material={mat.copper}>
          <cylinderGeometry args={[0.3, 0.3, length - 2, 16]} />
        </mesh>
      ))}

      {look.style === 'founders' && <FoundersCard {...parts} />}
      {look.style === 'amd-referencia' && <AmdReferenceCard {...parts} />}
      {look.style === 'perfil-bajo' && <LowProfileCard {...parts} />}
      {(look.style === 'doble-marca' || look.style === 'triple-marca') && <PartnerCard {...parts} />}

      {/* Conectores de alimentación en el canto superior (8 o 16 pines) */}
      {g.power.u.map((u) => (
        <mesh key={u} position={bp(u, pcbTop + pinH / 2, g.ht + 0.4)} material={mat.slot}>
          <boxGeometry args={[0.8, pinH, pinW]} />
        </mesh>
      ))}

      {/* Escuadra con las salidas de vídeo: tantas ranuras como ocupa (media altura en las de perfil bajo) */}
      <mesh position={bp(rig.board.u0 - 1.15, g.pcbV - (slots * 2.03) / 2 + 0.5, g.hb + span / 2 - 0.4)} material={mat.nickel} castShadow>
        <boxGeometry args={[span - 0.8, slots * 2.03 - 0.3, 0.1]} />
      </mesh>
      {[-1.2, 0.8, 2.8, 4.8].slice(0, look.style === 'perfil-bajo' ? 2 : 4).map((dh) => (
        <mesh key={dh} position={bp(rig.board.u0 - 1.22, g.pcbV - 1.2, g.hb + 3 + dh)} material={mat.chip}>
          <boxGeometry args={[1.4, 0.55, 0.06]} />
        </mesh>
      ))}
    </group>
  )
}
