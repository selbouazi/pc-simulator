import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { BIOS_CHIP, BOARD, CHIPSET, CPU, M2, ON_BOARD, PCIE, RAM, bp } from './dims'
import { ledMaterial, mat } from './materials'
import { BoardBox } from './primitives'
import { Scatter, type ScatterItem } from './Scatter'
import { createBoardTexture, createLabel, inKeepOut, seeded } from './textures'

const T = BOARD.thickness
const W = BOARD.u1 - BOARD.u0
const H = BOARD.v1 - BOARD.v0

/** Componentes de montaje superficial repartidos por las zonas libres de la placa. */
function useSmdItems() {
  return useMemo(() => {
    const rand = seeded(23)
    const small: ScatterItem[] = []
    const large: ScatterItem[] = []
    let guard = 0
    while (small.length < 520 && guard++ < 6000) {
      const u = BOARD.u0 + 0.6 + rand() * (W - 1.2)
      const v = BOARD.v0 + 0.6 + rand() * (H - 1.2)
      if (inKeepOut(u, v, 0.3)) continue
      const vertical = rand() > 0.5
      const s = 0.8 + rand() * 0.6
      small.push({
        position: bp(u, v, T + 0.03),
        scale: [1, vertical ? s : 0.5 * s, vertical ? 0.5 * s : s],
      })
    }
    guard = 0
    while (large.length < 34 && guard++ < 3000) {
      const u = BOARD.u0 + 1 + rand() * (W - 2)
      const v = BOARD.v0 + 1 + rand() * (H - 2)
      if (inKeepOut(u, v, 0.6)) continue
      const size = 0.4 + rand() * 0.7
      large.push({ position: bp(u, v, T + 0.06), scale: [1, size, size] })
    }
    return { small, large }
  }, [])
}

/** Fila de bobinas y condensadores sólidos de la etapa de alimentación (VRM). */
function vrmRow(from: [number, number], to: [number, number], count: number, h: number): ScatterItem[] {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0 : i / (count - 1)
    const u = from[0] + (to[0] - from[0]) * t
    const v = from[1] + (to[1] - from[1]) * t
    return { position: bp(u, v, T + h / 2) }
  })
}

/** Placa base ATX con zócalo, VRM, ranuras, conectores y chips. */
export function Motherboard() {
  const texture = useMemo(() => createBoardTexture(), [])
  const pcbTop = useMemo(() => new MeshStandardMaterial({ map: texture, metalness: 0.25, roughness: 0.55 }), [texture])
  const chipsetLabel = useMemo(
    () => new MeshStandardMaterial({ map: createLabel(['Z790', 'CHIPSET'], { bg: '#24282e', accent: '#38bdf8', width: 256, height: 256 }), metalness: 0.7, roughness: 0.35 }),
    [],
  )
  const ioLed = useMemo(() => ledMaterial('#38bdf8', 1.4), [])
  const smd = useSmdItems()

  const chokes = useMemo(
    () => [...vrmRow([-16, 32], [-16, 39], 6, 0.75), ...vrmRow([-15.2, 39.8], [-9.6, 39.8], 6, 0.75)],
    [],
  )
  const caps = useMemo(
    () => [...vrmRow([-16.9, 31.8], [-16.9, 38.6], 7, 0.9), ...vrmRow([-15.2, 40.3], [-9.2, 40.3], 7, 0.9), ...vrmRow([1.2, 14.5], [-1, 14.5], 4, 0.9)],
    [],
  )
  const screws = useMemo<[number, number][]>(
    () => [
      [BOARD.u1 - 0.7, BOARD.v1 - 0.7],
      [-7.5, BOARD.v1 - 0.7],
      [BOARD.u0 + 0.7, BOARD.v1 - 0.7],
      [BOARD.u1 - 0.7, 30],
      [-7.5, 30],
      [BOARD.u0 + 0.7, 30],
      [BOARD.u1 - 0.7, BOARD.v0 + 0.7],
      [-7.5, BOARD.v0 + 0.7],
      [BOARD.u0 + 0.7, BOARD.v0 + 0.7],
    ],
    [],
  )

  const slotTop = T + 0.85
  return (
    <group>
      {/* PCB: canto y cara impresa */}
      <BoardBox u={[BOARD.u0, BOARD.u1]} v={[BOARD.v0, BOARD.v1]} h={[0, T]} material={mat.pcbBlack} />
      <mesh position={bp((BOARD.u0 + BOARD.u1) / 2, (BOARD.v0 + BOARD.v1) / 2, T + 0.002)} quaternion={ON_BOARD} material={pcbTop} receiveShadow>
        <planeGeometry args={[W, H]} />
      </mesh>

      {/* Zócalo LGA: marco, placa de carga y palanca */}
      <BoardBox u={[CPU.u - CPU.socket / 2, CPU.u + CPU.socket / 2]} v={[CPU.v - CPU.socket / 2, CPU.v + CPU.socket / 2]} h={[T, T + 0.32]} material={mat.slot} />
      <BoardBox u={[CPU.u - 2.6, CPU.u + 2.6]} v={[CPU.v + 2.25, CPU.v + 2.75]} h={[T + 0.32, T + 0.4]} material={mat.nickel} />
      <BoardBox u={[CPU.u - 2.6, CPU.u + 2.6]} v={[CPU.v - 2.75, CPU.v - 2.25]} h={[T + 0.32, T + 0.4]} material={mat.nickel} />
      <BoardBox u={[CPU.u + 2.9, CPU.u + 3.1]} v={[CPU.v - 2.8, CPU.v + 2.6]} h={[T + 0.2, T + 0.42]} material={mat.nickel} />

      {/* VRM: disipadores, bobinas y condensadores */}
      <BoardBox u={[-17.9, -16.4]} v={[30.6, 40]} h={[T, 2.3]} material={mat.brushed} />
      <BoardBox u={[-17.9, -7.6]} v={[40.7, 42.4]} h={[T, 2.3]} material={mat.brushed} />
      {[31.6, 33, 34.4, 35.8, 37.2, 38.6].map((v) => (
        <BoardBox key={v} u={[-17.95, -16.35]} v={[v, v + 0.25]} h={[2.3, 2.34]} material={mat.aluminumDark} cast={false} />
      ))}
      <Scatter items={chokes} material={mat.aluminumDark}>
        <boxGeometry args={[0.75, 0.75, 0.75]} />
      </Scatter>
      <Scatter items={caps} material={mat.smdLight}>
        <cylinderGeometry args={[0.28, 0.28, 0.9, 16]} />
      </Scatter>

      {/* Cubierta del panel trasero de conexiones, con su tira de luz */}
      <BoardBox u={[-21, -18.2]} v={[30, 41.8]} h={[T, 3.1]} material={mat.plasticSoft} />
      <BoardBox u={[-18.25, -18.15]} v={[31, 41]} h={[1.2, 2.8]} material={ioLed} cast={false} />

      {/* Conectores de alimentación: EPS de 8 pines y ATX de 24 pines */}
      <BoardBox u={[-20.6, -18.8]} v={[42.5, 43.7]} h={[T, 1.5]} material={mat.slot} />
      <BoardBox u={[1.6, 3]} v={[30, 35.6]} h={[T, 1.6]} material={mat.slot} />

      {/* Ranuras de memoria con sus pestañas */}
      {RAM.slots.map((u, i) => (
        <group key={u}>
          <BoardBox u={[u - 0.32, u + 0.32]} v={[RAM.v - RAM.length / 2 - 0.4, RAM.v + RAM.length / 2 + 0.4]} h={[T, slotTop]} material={i % 2 ? mat.slot : mat.slotLight} />
          <BoardBox u={[u - 0.36, u + 0.36]} v={[RAM.v + RAM.length / 2 + 0.4, RAM.v + RAM.length / 2 + 1]} h={[T, slotTop + 0.3]} material={mat.slot} />
          <BoardBox u={[u - 0.36, u + 0.36]} v={[RAM.v - RAM.length / 2 - 1, RAM.v - RAM.length / 2 - 0.4]} h={[T, slotTop + 0.3]} material={mat.slot} />
        </group>
      ))}

      {/* Ranuras PCIe: x16 reforzada, x16 eléctrica x4 y x1 */}
      <BoardBox u={[PCIE.u0, PCIE.u1]} v={[PCIE.v - 0.38, PCIE.v + 0.38]} h={[T, T + 1.1]} material={mat.slot} />
      <BoardBox u={[PCIE.u0 - 0.05, PCIE.u1 + 0.05]} v={[PCIE.v - 0.42, PCIE.v + 0.42]} h={[T + 0.3, T + 1.05]} material={mat.nickel} />
      <BoardBox u={[PCIE.u0, PCIE.u1]} v={[PCIE.second - 0.38, PCIE.second + 0.38]} h={[T, T + 1.1]} material={mat.slot} />
      <BoardBox u={[PCIE.u0, PCIE.u0 + 2.5]} v={[PCIE.x1 - 0.38, PCIE.x1 + 0.38]} h={[T, T + 1.1]} material={mat.slot} />

      {/* Zócalo M.2 y su tornillo */}
      <BoardBox u={[M2.u1, M2.u1 + 0.6]} v={[M2.v - 1.2, M2.v + 1.2]} h={[T, T + 0.55]} material={mat.slot} />
      <mesh position={bp(M2.u0 + 0.1, M2.v, T + 0.25)} rotation-z={Math.PI / 2} material={mat.nickel}>
        <cylinderGeometry args={[0.3, 0.3, 0.5, 16]} />
      </mesh>

      {/* Disipador del chipset con su placa */}
      <BoardBox u={[CHIPSET.u - CHIPSET.size / 2, CHIPSET.u + CHIPSET.size / 2]} v={[CHIPSET.v - CHIPSET.size / 2, CHIPSET.v + CHIPSET.size / 2]} h={[T, T + 0.75]} material={mat.brushed} />
      <mesh position={bp(CHIPSET.u, CHIPSET.v, T + 0.76)} quaternion={ON_BOARD} material={chipsetLabel}>
        <planeGeometry args={[CHIPSET.size * 0.8, CHIPSET.size * 0.8]} />
      </mesh>

      {/* Chip de la BIOS, pila de la CMOS y conectores SATA */}
      <BoardBox u={[BIOS_CHIP.u - 0.4, BIOS_CHIP.u + 0.4]} v={[BIOS_CHIP.v - 0.3, BIOS_CHIP.v + 0.3]} h={[T, T + 0.14]} material={mat.chip} />
      <mesh position={bp(-6, 22.6, T + 0.18)} rotation-z={Math.PI / 2} material={mat.battery} castShadow>
        <cylinderGeometry args={[1, 1, 0.32, 40]} />
      </mesh>
      {[15.4, 17, 18.6, 20.2].map((v) => (
        <BoardBox key={v} u={[2.3, 3.35]} v={[v, v + 0.85]} h={[T, T + 0.7]} material={mat.slot} />
      ))}

      {/* Componentes pequeños */}
      <Scatter items={smd.small} material={mat.smd}>
        <boxGeometry args={[0.06, 0.2, 0.2]} />
      </Scatter>
      <Scatter items={smd.large} material={mat.chip}>
        <boxGeometry args={[0.12, 1, 1]} />
      </Scatter>

      {/* Tornillos de anclaje */}
      {screws.map(([u, v]) => (
        <mesh key={`${u}${v}`} position={bp(u, v, T + 0.06)} rotation-z={Math.PI / 2} material={mat.nickel}>
          <cylinderGeometry args={[0.32, 0.32, 0.12, 16]} />
        </mesh>
      ))}
    </group>
  )
}
