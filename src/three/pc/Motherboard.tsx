import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { Baked } from './Baked'
import { BOARD_THICKNESS as T } from './boardLayout'
import { Caps, Chip, Chokes, DimmSlot, Heatsink, PcieSlot, PinHeader, PowerHeader, RBox, RearPorts, SataPair, Socket, type SinkFinish } from './boardParts'
import { Logo } from './cases/chassis'
import { ON_BOARD } from './dims'
import type { BoardStyle } from './looks'
import { mat, paint } from './materials'
import { BoardBox, OnBoard } from './primitives'
import type { Rig } from './rig'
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
  while (large.length < 22 * density && guard++ < 3000) {
    const u = b.u0 + 1 + rand() * (W - 2)
    const v = b.v0 + 1 + rand() * (H - 2)
    if (inKeepOut(keepOut, u, v, 0.6)) continue
    const size = 0.35 + rand() * 0.45
    large.push({ position: bp(u, v, T + 0.06), scale: [1, size, size] })
  }
  return { small, large }
}

/** Puntos repartidos en línea entre dos extremos. */
function line(from: [number, number], to: [number, number], count: number): [number, number][] {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0 : i / (count - 1)
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
  })
}

/** VRM más o menos poblado según la gama de la placa. */
const PHASES = { basica: 4, media: 6, 'media-alta': 7, alta: 9 } as const

/** Acabado de los disipadores de cada familia. */
const FINISH: Record<BoardStyle, SinkFinish> = { desnuda: 'aletas', basica: 'aletas', pro: 'lineas', prime: 'lineas', tuf: 'rayas', strix: 'cortes', tomahawk: 'aristas' }

/** Cabezales del canto inferior, de atrás hacia delante: audio frontal, luces, USB 2.0, ventilador y panel frontal. */
const BOTTOM_HEADERS: { cols: number; rows: number; shroud?: 'blanco' | 'negro' }[] = [
  { cols: 5, rows: 2 },
  { cols: 4, rows: 1 },
  { cols: 3, rows: 1 },
  { cols: 5, rows: 2 },
  { cols: 5, rows: 2 },
  { cols: 4, rows: 1, shroud: 'blanco' },
  { cols: 5, rows: 2 },
]

/**
 * Placa base de cualquier formato (mini-ITX, mATX, ATX, E-ATX), pieza a pieza: zócalo, etapa de alimentación,
 * ranuras de memoria y PCIe con sus pestañas, conectores con sus agujeros, cabezales de pines, audio, chips,
 * panel trasero y disipadores con el acabado de cada marca.
 */
export function Motherboard() {
  const rig = useRig()
  const b = rig.board
  const board = rig.parts.board
  const W = b.u1 - b.u0
  const H = b.v1 - b.v0
  const look = rig.looks.board
  const { bp } = rig
  const sink = paint(look.heatsink, 0.8, 0.35)
  const accent = paint(look.accent, 0.6, 0.35)
  const lightHeatsink = parseInt(look.heatsink.slice(1, 3), 16) > 150
  const ink = lightHeatsink ? '#2a2d31' : '#e5e7eb'
  const bare = look.vrm === 'ninguno'
  const big = look.ioCover === 'alta' || look.style === 'tuf'
  const ioTop = look.ioCover === 'alta' ? 3.6 : 3.1
  const finish = FINISH[look.style]
  const itx = b.size === 'mini-itx'
  const ddr5 = board.memory === 'DDR5'

  const pcbTop = useMemo(() => new MeshStandardMaterial({ map: createBoardTexture(b), metalness: 0.25, roughness: 0.55 }), [b])
  const smd = useMemo(() => smdItems(b, bp), [b, bp])
  const phases = PHASES[board.vrm]
  const vrm = useMemo(() => {
    const top = -9.6 - (6 - phases) * 0.4
    const toItems = (points: [number, number][], h: number): ScatterItem[] => points.map(([u, v]) => ({ position: bp(u, v, T + h / 2) }))
    return {
      chokes: toItems([...line([-16, 32], [-16, 39], phases), ...line([-15.2, 39.8], [top, 39.8], phases)], 0.74),
      // Transistores y condensadores: a la vista en las placas sin disipador.
      fets: toItems([...line([-16.95, 32], [-16.95, 39], phases), ...line([-15.2, 40.75], [top, 40.75], phases)], 0.1),
      caps: [...line([-17.9, 31.8], [-17.9, 38.6], phases + 1), ...line([-15, 41.6], [top + 0.4, 41.6], phases)],
    }
  }, [bp, phases])

  // Zonas ocupadas, para repartir los cabezales del canto inferior sin pisar nada.
  const audio = !itx
  const headers = useMemo(() => {
    if (itx) return []
    const busy: [number, number, number, number][] = [
      [b.chipset.u - b.chipset.size / 2 - 0.3, b.chipset.v - b.chipset.size / 2 - 0.3, b.chipset.u + b.chipset.size / 2 + 0.3, b.chipset.v + b.chipset.size / 2 + 0.3],
      [b.bios.u - 0.7, b.bios.v - 0.6, b.bios.u + 0.7, b.bios.v + 0.6],
      [b.u1 - 1.5, b.v0, b.u1, b.v0 + 8],
      ...b.screws.map(([u, v]): [number, number, number, number] => [u - 0.8, v - 0.8, u + 0.8, v + 0.8]),
    ]
    if (b.battery) busy.push([b.battery.u - 1.2, b.battery.v - 1.2, b.battery.u + 1.2, b.battery.v + 1.2])
    const v = b.v0 + 0.5
    let u = audio ? -12.6 : b.u0 + 1
    const placed: { u: number; v: number; cols: number; rows: number; shroud?: 'blanco' | 'negro' }[] = []
    for (const header of BOTTOM_HEADERS) {
      const len = header.cols * 0.254 + 0.2
      let guard = 0
      while (guard++ < 60 && busy.some(([a, c, d, e]) => u + len > a && u < d && v + 0.35 > c && v - 0.35 < e)) u += 0.3
      if (u + len > b.u1 - 1.6) break
      placed.push({ ...header, u: u + len / 2, v })
      u += len + 0.5
    }
    return placed
  }, [b, itx, audio])

  // Donde va serigrafiado el nombre: en un hueco libre, sin pisar el chipset, la pila ni los M.2.
  const modelAt = itx ? bp(-12, b.v0 + 0.7, T + 0.004) : b.size === 'matx' ? bp(-8.2, 28.6, T + 0.004) : bp(-4.6, 19.6, T + 0.004)
  const modelWidth = Math.min(itx ? 6 : b.size === 'matx' ? 4.4 : 7, look.model.length * 0.42)
  const ram = { v0: b.ramV - 6.65, v1: b.ramV + 6.65 }
  const heatsinkTall = board.vrm === 'alta' || board.vrm === 'media-alta' ? 2.9 : 2.3
  const sideU0 = look.ioCover === 'alta' ? -17.55 : -18.1
  const white = paint('#e9e4d6', 0, 0.6)
  const sataPairs = Math.ceil(board.sataPorts / 2)

  // Todo lo fijo de la placa se funde en pocas mallas; cambia de clave si cambia la placa o dónde va.
  const bakeKey = `${board.id}|${bp(0, 0, 0).join()}`
  return (
    <Baked key={bakeKey}>
      {/* PCB: canto y cara impresa */}
      <BoardBox u={[b.u0, b.u1]} v={[b.v0, b.v1]} h={[0, T]} material={mat.pcbBlack} />
      <mesh position={bp((b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2, T + 0.002)} quaternion={ON_BOARD} material={pcbTop} receiveShadow>
        <planeGeometry args={[W, H]} />
      </mesh>

      <Socket rig={rig} kind={board.socket} />

      {/* Etapa de alimentación: bobinas siempre a la vista; transistores y condensadores bajo el disipador o al aire */}
      <Chokes items={vrm.chokes} />
      {bare ? (
        <group>
          <Scatter items={vrm.fets} material={mat.chip}>
            <boxGeometry args={[0.1, 0.55, 0.6]} />
          </Scatter>
          <Caps rig={rig} items={vrm.caps} color="#3a3f46" />
        </group>
      ) : (
        <group>
          <Heatsink rig={rig} u={[sideU0, -16.45]} v={[30.6, 40.25]} top={heatsinkTall} finish={finish} material={sink} accent={accent} />
          {look.vrm === 'L' && <Heatsink rig={rig} u={[sideU0, -7.6]} v={[40.6, 42.35]} top={heatsinkTall} finish={finish} material={sink} accent={accent} />}
        </group>
      )}
      {look.vrm === 'lateral' && (
        <OnBoard at={bp((sideU0 - 16.45) / 2, 35.4, heatsinkTall + 0.01)} along>
          <Logo text="ULTRA DURABLE" width={6.2} spacing={0.1} weight={700} color={ink} />
        </OnBoard>
      )}

      {/* Panel trasero: con los puertos a la vista o tapado por una cubierta (con logo y, en las de gama alta, luz) */}
      {look.ioCover === 'ninguna' ? (
        <RearPorts kind={look.style === 'desnuda' || look.style === 'basica' ? 'basica' : 'media'} />
      ) : (
        <RBox
          rig={rig}
          u={[-21.4, look.ioCover === 'alta' ? -17.6 : -18.2]}
          v={[30, look.ioCover === 'alta' ? 43.2 : 41.8]}
          h={[T, ioTop]}
          radius={0.3}
          material={look.style === 'pro' ? mat.plasticSoft : sink}
        />
      )}
      {look.ioText && (
        <OnBoard at={bp(-19.4, 35, ioTop + 0.01)} along>
          <Logo text={look.ioText} width={6} spacing={0.14} weight={800} italic color={look.ioLight ?? look.accent} glow={look.ioLight ? 1.2 : 0} />
        </OnBoard>
      )}
      {look.ioLight && <BoardBox u={[-17.65, -17.55]} v={[31, 42.4]} h={[1.2, 3.3]} material={paint(look.ioLight, 0, 0, 1.6)} cast={false} />}
      {look.style === 'tuf' && <BoardBox u={[-17.65, -17.55]} v={[33, 36]} h={[0.6, 3.4]} material={accent} cast={false} />}
      {/* Chip de red junto al panel trasero */}
      <Chip rig={rig} u={-20.3} v={29} size={0.6} />

      {/* Conectores de alimentación: EPS de 8 pines y ATX de 24 pines, con sus agujeros y el cierre */}
      <PowerHeader rig={rig} u={[-20.6, -18.8]} v={[42.5, 43.7]} h={1.35} cols={4} rows={2} latch="v1" />
      <PowerHeader rig={rig} u={[b.atx24.u0, b.atx24.u1]} v={[b.atx24.v0, b.atx24.v1]} h={1.45} cols={2} rows={12} latch="u1" />

      {/* Ranuras de memoria con sus pestañas */}
      {b.ramSlots.map((u, i) => (
        <DimmSlot key={u} u={u} v0={ram.v0 - 0.4} v1={ram.v1 + 0.4} singleLatch={ddr5} material={i % 2 ? paint(look.slotColor, 0.05, 0.55) : look.style === 'prime' ? mat.slotLight : mat.slot} />
      ))}

      {/* Ranuras PCIe: la de la gráfica va reforzada */}
      {b.pcie.map((slot) => (
        <PcieSlot key={slot.v} u0={slot.u0} u1={slot.u1} v={slot.v} reinforced={slot.reinforced} material={mat.slot} />
      ))}

      {/* Zócalos M.2: conector con su llave y tornillo en el otro extremo */}
      {b.m2.map((m) => (
        <group key={m.v}>
          <BoardBox u={[m.u1, m.u1 + 0.6]} v={[m.v - 1.2, m.v + 1.2]} h={[T, T + 0.55]} material={mat.slot} />
          <BoardBox u={[m.u1 + 0.02, m.u1 + 0.12]} v={[m.v - 1.05, m.v + 1.05]} h={[T + 0.2, T + 0.35]} material={mat.gold} cast={false} />
          <mesh position={bp(m.u0 + 0.1, m.v, T + 0.25)} rotation-z={Math.PI / 2} material={mat.nickel}>
            <cylinderGeometry args={[0.3, 0.3, 0.5, 16]} />
          </mesh>
        </group>
      ))}

      {/* Disipadores sobre los M.2 secundarios (el principal queda a la vista para ver el SSD) */}
      {look.m2Shields &&
        b.m2.slice(1).map((m) => (
          <group key={m.v}>
            <Heatsink rig={rig} u={[m.u0 - 0.2, m.u1 + 0.9]} v={[m.v - 1.35, m.v + 1.35]} top={T + 0.95} finish={finish === 'aletas' ? 'lineas' : finish} material={sink} accent={accent} />
            <mesh position={bp(m.u0 + 0.25, m.v, T + 1)} rotation-z={Math.PI / 2} material={mat.nickel}>
              <cylinderGeometry args={[0.22, 0.22, 0.1, 16]} />
            </mesh>
            {look.m2Text && (
              <OnBoard at={bp((m.u0 + m.u1) / 2 + 0.8, m.v, T + 0.96)}>
                <Logo text={look.m2Text} width={Math.min(5, look.m2Text.length * 0.55)} spacing={0.12} weight={800} italic={look.style !== 'prime'} color={ink} />
              </OnBoard>
            )}
          </group>
        ))}

      {/* Disipador del chipset (en las Strix, una placa grande que llega hasta los M.2) con su logo */}
      <Heatsink
        rig={rig}
        u={[b.chipset.u - b.chipset.size / 2 - (look.style === 'strix' ? 2.5 : bare ? -0.8 : 0), b.chipset.u + b.chipset.size / 2 - (bare ? 0.8 : 0)]}
        v={[b.chipset.v - b.chipset.size / 2 + (bare ? 0.8 : 0), b.chipset.v + b.chipset.size / 2 - (bare ? 0.8 : 0)]}
        top={T + (big ? 1.1 : 0.75)}
        finish={finish === 'aletas' ? 'lineas' : finish}
        material={sink}
        accent={accent}
      />
      <OnBoard at={bp(b.chipset.u, b.chipset.v, T + (big ? 1.11 : 0.76) + 0.002)}>
        <Logo text={look.badge} width={b.chipset.size * (bare ? 0.5 : 0.62)} spacing={0.06} weight={800} italic={look.style === 'strix'} color={look.style === 'tuf' ? look.accent : ink} />
      </OnBoard>

      {/* Nombre del modelo serigrafiado en la placa */}
      <OnBoard at={modelAt}>
        <Logo text={look.model} width={modelWidth} spacing={0.08} weight={700} color="#d9dde2" />
      </OnBoard>
      {look.stripes &&
        // Líneas blancas en diagonal por la mitad de abajo de la placa (Prime).
        [0, 0.9].map((dv) => (
          <OnBoard key={dv} at={bp((b.u0 + b.u1) / 2 + 2, b.v0 + 3.6 + dv, T + 0.004)}>
            <mesh rotation-z={0.3} material={paint(look.stripes as string, 0.1, 0.6)}>
              <planeGeometry args={[(b.u1 - b.u0) * 0.8, 0.08]} />
            </mesh>
          </OnBoard>
        ))}

      {/* Audio: códec y condensadores dorados en su zona aislada, abajo detrás */}
      {audio && (
        <group>
          <Chip rig={rig} u={-19.4} v={b.v0 + (b.size === 'matx' ? 0.8 : 1.7)} size={0.75} text="REALTEK" />
          <Caps
            rig={rig}
            color="#c9a35a"
            items={[
              ...line([-18.2, b.v0 + (b.size === 'matx' ? 0.8 : 1.4)], [-13.6, b.v0 + (b.size === 'matx' ? 0.8 : 1.4)], 6),
              ...(b.size === 'matx' ? [] : line([-18.2, b.v0 + 2.3], [-15.4, b.v0 + 2.3], 4)),
            ]}
            radius={0.3}
            height={0.95}
          />
        </group>
      )}

      {/* Cabezales de pines: ventilador de la CPU, USB 3 y los del canto inferior */}
      {!itx && <PinHeader rig={rig} u={-7} v={42.9} cols={4} rows={1} shroud={white} />}
      {!itx && <PinHeader rig={rig} u={b.u1 - 1} v={41} cols={4} rows={1} shroud={white} />}
      {!itx && <PinHeader rig={rig} u={b.u1 - 0.9} v={27.7} cols={10} rows={2} along="v" shroud={look.style === 'desnuda' || look.style === 'basica' ? paint('#2856c8', 0.05, 0.5) : mat.slot} />}
      {headers.map((h) => (
        <PinHeader key={h.u} rig={rig} u={h.u} v={h.v} cols={h.cols} rows={h.rows} shroud={h.shroud === 'blanco' ? white : undefined} />
      ))}

      {/* Super I/O y LEDs de diagnóstico */}
      {!itx && <Chip rig={rig} u={b.u1 - 2.6} v={b.v0 + 7.2} size={1.1} text="nuvoTon" />}
      {!itx &&
        ['#ff3b30', '#ffd60a', '#ffffff', '#30d158'].map((color, i) => (
          <BoardBox key={color} u={[b.u1 - 2.75, b.u1 - 2.45]} v={[37 + i * 0.45, 37.2 + i * 0.45]} h={[T, T + 0.1]} material={paint(color, 0.1, 0.4)} cast={false} />
        ))}

      {/* Chip de la BIOS, pila de la CMOS y puertos SATA */}
      <Chip rig={rig} u={b.bios.u} v={b.bios.v} size={0.8} />
      {b.battery && (
        <mesh position={bp(b.battery.u, b.battery.v, T + 0.18)} rotation-z={Math.PI / 2} material={paint('#c4c8cd', 0.55, 0.35)} castShadow>
          <cylinderGeometry args={[1, 1, 0.32, 40]} />
        </mesh>
      )}
      {Array.from({ length: sataPairs }, (_, i) => (
        <SataPair key={i} u={b.sata.u} v={b.sata.v[0] + i * 1.15} />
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
        <mesh key={`${u}${v}`} position={bp(u, v, T + 0.06)} rotation-z={Math.PI / 2} material={mat.nickel}>
          <cylinderGeometry args={[0.32, 0.32, 0.12, 16]} />
        </mesh>
      ))}
    </Baked>
  )
}
