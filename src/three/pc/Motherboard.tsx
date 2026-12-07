import { useMemo, type ReactNode } from 'react'
import { MeshStandardMaterial } from 'three'
import type { Vec3 } from '../../types'
import { BOARD_THICKNESS as T } from './boardLayout'
import { Logo } from './cases/chassis'
import { ON_BOARD } from './dims'
import { mat, paint } from './materials'
import { BoardBox } from './primitives'
import { CPU_SPOT as CPU, type Rig } from './rig'
import { useRig } from './rigContext'
import { Scatter, type ScatterItem } from './Scatter'
import { boardKeepOut, createBoardTexture, inKeepOut, seeded } from './textures'

/** Componentes de montaje superficial repartidos por las zonas libres de la placa. */
function smdItems(b: Rig['board'], bp: Rig['bp']) {
  const W = b.u1 - b.u0
  const H = b.v1 - b.v0
  const keepOut = boardKeepOut(b)
  const density = (W * H) / (24.4 * 30.5)
  const rand = seeded(23)
  const small: ScatterItem[] = []
  const large: ScatterItem[] = []
  let guard = 0
  while (small.length < 520 * density && guard++ < 6000) {
    const u = b.u0 + 0.6 + rand() * (W - 1.2)
    const v = b.v0 + 0.6 + rand() * (H - 1.2)
    if (inKeepOut(keepOut, u, v, 0.3)) continue
    const vertical = rand() > 0.5
    const s = 0.8 + rand() * 0.6
    small.push({ position: bp(u, v, T + 0.03), scale: [1, vertical ? s : 0.5 * s, vertical ? 0.5 * s : s] })
  }
  guard = 0
  while (large.length < 34 * density && guard++ < 3000) {
    const u = b.u0 + 1 + rand() * (W - 2)
    const v = b.v0 + 1 + rand() * (H - 2)
    if (inKeepOut(keepOut, u, v, 0.6)) continue
    const size = 0.4 + rand() * 0.7
    large.push({ position: bp(u, v, T + 0.06), scale: [1, size, size] })
  }
  return { small, large }
}

/** Fila de bobinas y condensadores sólidos de la etapa de alimentación (VRM). */
function row(bp: Rig['bp'], from: [number, number], to: [number, number], count: number, h: number): ScatterItem[] {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0 : i / (count - 1)
    return { position: bp(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, T + h / 2) }
  })
}

/** Algo plano sobre la cara de la placa (o sobre un disipador): se lee desde el cristal. Girado, se lee de abajo arriba. */
function OnBoard({ at, along = false, children }: { at: Vec3; along?: boolean; children: ReactNode }) {
  return (
    <group position={at} quaternion={ON_BOARD}>
      <group rotation-z={along ? Math.PI / 2 : 0}>{children}</group>
    </group>
  )
}

/** VRM más o menos poblado según la gama de la placa. */
const PHASES = { basica: 4, media: 6, 'media-alta': 7, alta: 9 } as const

/**
 * Placa base de cualquier formato (mini-ITX, mATX, ATX, E-ATX): zócalo, VRM, ranuras de memoria y PCIe,
 * zócalos M.2, chipset y conectores, colocados según la distribución que calcula el esqueleto.
 */
export function Motherboard() {
  const rig = useRig()
  const b = rig.board
  const board = rig.parts.board
  const W = b.u1 - b.u0
  const H = b.v1 - b.v0
  const look = rig.looks.board
  const sink = paint(look.heatsink, 0.8, 0.35)
  const accent = paint(look.accent, 0.6, 0.35)
  const lightHeatsink = parseInt(look.heatsink.slice(1, 3), 16) > 150
  const ink = lightHeatsink ? '#2a2d31' : '#e5e7eb'
  const bare = look.vrm === 'ninguno'
  const big = look.ioCover === 'alta' || look.style === 'tuf'
  const ioTop = look.ioCover === 'alta' ? 3.6 : 3.1

  const pcbTop = useMemo(() => new MeshStandardMaterial({ map: createBoardTexture(b), metalness: 0.25, roughness: 0.55 }), [b])
  const smd = useMemo(() => smdItems(b, rig.bp), [b, rig.bp])
  const phases = PHASES[board.vrm]
  const { bp } = rig
  const { chokes, caps } = useMemo(() => {
    const top = -9.6 - (6 - phases) * 0.4
    return {
      chokes: [...row(bp, [-16, 32], [-16, 39], phases, 0.75), ...row(bp, [-15.2, 39.8], [top, 39.8], phases, 0.75)],
      caps: [
        ...row(bp, [-16.9, 31.8], [-16.9, 38.6], phases + 1, 0.9),
        ...row(bp, [-15.2, 40.3], [top + 0.4, 40.3], phases + 1, 0.9),
        ...(b.caps ? row(bp, b.caps[0], b.caps[1], 4, 0.9) : []),
      ],
    }
  }, [bp, b, phases])

  // Donde va serigrafiado el nombre: entre ranuras PCIe, sin pisar la pila ni los M.2.
  const modelAt = b.size === 'mini-itx' ? rig.bp(-4, b.v0 + 0.9, T + 0.004) : b.size === 'matx' ? rig.bp(-1.8, 23.5, T + 0.004) : rig.bp(-4, 19.4, T + 0.004)
  const slotTop = T + 0.85
  const ram = { v0: b.ramV - 6.65, v1: b.ramV + 6.65 }
  const heatsinkTall = board.vrm === 'alta' || board.vrm === 'media-alta' ? 2.9 : 2.3
  return (
    <group>
      {/* PCB: canto y cara impresa */}
      <BoardBox u={[b.u0, b.u1]} v={[b.v0, b.v1]} h={[0, T]} material={mat.pcbBlack} />
      <mesh position={rig.bp((b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2, T + 0.002)} quaternion={ON_BOARD} material={pcbTop} receiveShadow>
        <planeGeometry args={[W, H]} />
      </mesh>

      {/* Zócalo: marco, placa de carga y palanca */}
      <BoardBox u={[CPU.u - CPU.socket / 2, CPU.u + CPU.socket / 2]} v={[CPU.v - CPU.socket / 2, CPU.v + CPU.socket / 2]} h={[T, T + 0.32]} material={mat.slot} />
      <BoardBox u={[CPU.u - 2.6, CPU.u + 2.6]} v={[CPU.v + 2.25, CPU.v + 2.75]} h={[T + 0.32, T + 0.4]} material={mat.nickel} />
      <BoardBox u={[CPU.u - 2.6, CPU.u + 2.6]} v={[CPU.v - 2.75, CPU.v - 2.25]} h={[T + 0.32, T + 0.4]} material={mat.nickel} />
      <BoardBox u={[CPU.u + 2.9, CPU.u + 3.1]} v={[CPU.v - 2.8, CPU.v + 2.6]} h={[T + 0.2, T + 0.42]} material={mat.nickel} />

      {/* VRM: sin disipadores en las placas baratas; en las de gama alta, bloques grandes con cortes y detalles de color */}
      {!bare && <BoardBox u={[-17.9, -16.4]} v={[30.6, 40]} h={[T, heatsinkTall]} material={sink} />}
      {look.vrm === 'L' && <BoardBox u={[-17.9, -7.6]} v={[40.7, 42.4]} h={[T, heatsinkTall]} material={sink} />}
      {look.vrm === 'lateral' && (
        <OnBoard at={rig.bp(-17.15, 35.3, heatsinkTall + 0.01)} along>
          <Logo text="ULTRA DURABLE" width={6.4} spacing={0.1} weight={700} color={ink} />
        </OnBoard>
      )}
      {!bare &&
        [31.6, 33, 34.4, 35.8, 37.2, 38.6].map((v) => (
          <BoardBox key={v} u={[-17.95, -16.35]} v={[v, v + 0.25]} h={[heatsinkTall, heatsinkTall + 0.04]} material={look.style === 'pro' || look.style === 'prime' ? accent : mat.aluminumDark} cast={false} />
        ))}
      {big && (
        <group>
          {/* Cortes en diagonal (Strix), franjas (TUF) o aristas (Tomahawk) sobre el bloque superior */}
          {[-15.5, -12.5, -9.8].map((u) => (
            <mesh key={u} position={rig.bp(u, 41.55, heatsinkTall + 0.03)} rotation-x={look.style === 'tuf' ? 0 : 0.6} material={accent}>
              <boxGeometry args={[0.06, look.style === 'tuf' ? 1.5 : 2, 0.18]} />
            </mesh>
          ))}
        </group>
      )}
      <Scatter items={chokes} material={mat.aluminumDark}>
        <boxGeometry args={[0.75, 0.75, 0.75]} />
      </Scatter>
      <Scatter items={caps} material={mat.smdLight}>
        <cylinderGeometry args={[0.28, 0.28, 0.9, 16]} />
      </Scatter>

      {/* Panel trasero: tapado por una cubierta (más grande y con luz en las de gama alta) o con los puertos a la vista */}
      {look.ioCover === 'ninguna' ? (
        [31, 33.2, 35.4, 37.6, 39.8].map((v) => <BoardBox key={v} u={[-21, -19.4]} v={[v, v + 1.6]} h={[T, 1.4]} material={mat.nickel} />)
      ) : (
        <BoardBox u={[-21, look.ioCover === 'alta' ? -17.6 : -18.2]} v={[30, look.ioCover === 'alta' ? 43.2 : 41.8]} h={[T, ioTop]} material={look.style === 'pro' ? mat.plasticSoft : sink} />
      )}
      {look.ioText && (
        <OnBoard at={rig.bp(-19.3, 34.5, ioTop + 0.01)} along>
          <Logo text={look.ioText} width={6} spacing={0.14} weight={800} italic color={look.ioLight ?? look.accent} glow={look.ioLight ? 1.2 : 0} />
        </OnBoard>
      )}
      {look.ioLight && <BoardBox u={[-17.65, -17.55]} v={[31, 42.4]} h={[1.2, 3.3]} material={paint(look.ioLight, 0, 0, 1.6)} cast={false} />}
      {look.style === 'tuf' && <BoardBox u={[-17.65, -17.55]} v={[33, 36]} h={[0.6, 3.4]} material={accent} cast={false} />}

      {/* Conectores de alimentación: EPS de 8 pines y ATX de 24 pines */}
      <BoardBox u={[-20.6, -18.8]} v={[42.5, 43.7]} h={[T, 1.5]} material={mat.slot} />
      <BoardBox u={[b.atx24.u0, b.atx24.u1]} v={[b.atx24.v0, b.atx24.v1]} h={[T, 1.6]} material={mat.slot} />

      {/* Ranuras de memoria con sus pestañas */}
      {b.ramSlots.map((u, i) => (
        <group key={u}>
          <BoardBox u={[u - 0.32, u + 0.32]} v={[ram.v0 - 0.4, ram.v1 + 0.4]} h={[T, slotTop]} material={i % 2 ? paint(look.slotColor, 0.05, 0.55) : look.style === 'prime' ? mat.slotLight : mat.slot} />
          <BoardBox u={[u - 0.36, u + 0.36]} v={[ram.v1 + 0.4, ram.v1 + 1]} h={[T, slotTop + 0.3]} material={mat.slot} />
          <BoardBox u={[u - 0.36, u + 0.36]} v={[ram.v0 - 1, ram.v0 - 0.4]} h={[T, slotTop + 0.3]} material={mat.slot} />
        </group>
      ))}

      {/* Ranuras PCIe: la de la gráfica va reforzada */}
      {b.pcie.map((slot) => (
        <group key={slot.v}>
          <BoardBox u={[slot.u0, slot.u1]} v={[slot.v - 0.38, slot.v + 0.38]} h={[T, T + 1.1]} material={mat.slot} />
          {slot.reinforced && <BoardBox u={[slot.u0 - 0.05, slot.u1 + 0.05]} v={[slot.v - 0.42, slot.v + 0.42]} h={[T + 0.3, T + 1.05]} material={mat.nickel} />}
        </group>
      ))}

      {/* Zócalos M.2 con su tornillo */}
      {b.m2.map((m) => (
        <group key={m.v}>
          <BoardBox u={[m.u1, m.u1 + 0.6]} v={[m.v - 1.2, m.v + 1.2]} h={[T, T + 0.55]} material={mat.slot} />
          <mesh position={rig.bp(m.u0 + 0.1, m.v, T + 0.25)} rotation-z={Math.PI / 2} material={mat.nickel}>
            <cylinderGeometry args={[0.3, 0.3, 0.5, 16]} />
          </mesh>
        </group>
      ))}

      {/* Disipadores sobre los M.2 secundarios (el principal queda a la vista para ver el SSD) */}
      {look.m2Shields &&
        b.m2.slice(1).map((m) => (
          <group key={m.v}>
            <BoardBox u={[m.u0 - 0.2, m.u1 + 0.9]} v={[m.v - 1.35, m.v + 1.35]} h={[T + 0.2, T + 0.95]} material={sink} />
            {look.m2Text && (
              <OnBoard at={rig.bp((m.u0 + m.u1) / 2 + 0.35, m.v, T + 0.96)}>
                <Logo text={look.m2Text} width={Math.min(5.5, look.m2Text.length * 0.6)} spacing={0.12} weight={800} italic={look.style !== 'prime'} color={ink} />
              </OnBoard>
            )}
          </group>
        ))}

      {/* Disipador del chipset (en las Strix, una placa grande que llega hasta los M.2) */}
      <BoardBox
        u={[b.chipset.u - b.chipset.size / 2 - (look.style === 'strix' ? 2.5 : bare ? -0.8 : 0), b.chipset.u + b.chipset.size / 2 - (bare ? 0.8 : 0)]}
        v={[b.chipset.v - b.chipset.size / 2 + (bare ? 0.8 : 0), b.chipset.v + b.chipset.size / 2 - (bare ? 0.8 : 0)]}
        h={[T, T + (big ? 1.1 : 0.75)]}
        material={sink}
      />
      <OnBoard at={rig.bp(b.chipset.u, b.chipset.v, T + (big ? 1.11 : 0.76))}>
        <Logo text={look.badge} width={b.chipset.size * (bare ? 0.5 : 0.62)} spacing={0.06} weight={800} italic={look.style === 'strix'} color={look.style === 'tuf' ? look.accent : ink} />
      </OnBoard>

      {/* Nombre del modelo serigrafiado en la placa */}
      <OnBoard at={modelAt}>
        <Logo text={look.model} width={Math.min(b.size === 'mini-itx' ? 7 : 9, look.model.length * 0.42)} spacing={0.08} weight={700} color="#d9dde2" />
      </OnBoard>
      {look.stripes &&
        // Líneas blancas en diagonal por la mitad de abajo de la placa (Prime).
        [0, 0.9].map((dv) => (
          <OnBoard key={dv} at={rig.bp((b.u0 + b.u1) / 2 + 2, b.v0 + 3.6 + dv, T + 0.004)}>
            <mesh rotation-z={0.3} material={paint(look.stripes as string, 0.1, 0.6)}>
              <planeGeometry args={[(b.u1 - b.u0) * 0.8, 0.08]} />
            </mesh>
          </OnBoard>
        ))}

      {/* Chip de la BIOS, pila de la CMOS y conectores SATA */}
      <BoardBox u={[b.bios.u - 0.4, b.bios.u + 0.4]} v={[b.bios.v - 0.3, b.bios.v + 0.3]} h={[T, T + 0.14]} material={mat.chip} />
      {b.battery && (
        <mesh position={rig.bp(b.battery.u, b.battery.v, T + 0.18)} rotation-z={Math.PI / 2} material={mat.battery} castShadow>
          <cylinderGeometry args={[1, 1, 0.32, 40]} />
        </mesh>
      )}
      {b.sata.v.map((v) => (
        <BoardBox key={v} u={[b.sata.u - 0.52, b.sata.u + 0.52]} v={[v, v + 0.85]} h={[T, T + 0.7]} material={mat.slot} />
      ))}

      {/* Componentes pequeños */}
      <Scatter items={smd.small} material={mat.smd}>
        <boxGeometry args={[0.06, 0.2, 0.2]} />
      </Scatter>
      <Scatter items={smd.large} material={mat.chip}>
        <boxGeometry args={[0.12, 1, 1]} />
      </Scatter>

      {/* Tornillos de anclaje */}
      {b.screws.map(([u, v]) => (
        <mesh key={`${u}${v}`} position={rig.bp(u, v, T + 0.06)} rotation-z={Math.PI / 2} material={mat.nickel}>
          <cylinderGeometry args={[0.32, 0.32, 0.12, 16]} />
        </mesh>
      ))}
    </group>
  )
}
