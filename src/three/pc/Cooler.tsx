import { useMemo } from 'react'
import { COOLER, CPU, bp } from './dims'
import { CPU_TOP } from './Cpu'
import { mat } from './materials'
import { BoardBox, Fan } from './primitives'
import { Scatter, type ScatterItem } from './Scatter'

const FIN_COUNT = 44
const FIN_PITCH = (COOLER.h1 - COOLER.h0) / FIN_COUNT
const PIPES: [number, number][] = [
  [-13.7, 33.9],
  [-11.3, 34.9],
  [-13.7, 36],
  [-11.3, 37.1],
  [-13.7, 38.1],
]

/**
 * Disipador de torre: base de cobre sobre la CPU, cinco tubos de calor que suben
 * hasta una torre de aletas de aluminio y un ventilador de 120 mm que empuja el aire hacia atrás.
 */
export function Cooler() {
  const fins = useMemo<ScatterItem[]>(
    () =>
      Array.from({ length: FIN_COUNT }, (_, i) => ({
        position: bp((COOLER.u0 + COOLER.u1) / 2, (COOLER.v0 + COOLER.v1) / 2, COOLER.h0 + (i + 0.5) * FIN_PITCH),
      })),
    [],
  )
  const baseTop = CPU_TOP + 0.75
  const pipeLength = COOLER.h1 + 0.4 - (CPU_TOP + 0.2)
  const fanCenter = bp(COOLER.u1 + 1.3, (COOLER.v0 + COOLER.v1) / 2, (COOLER.h0 + COOLER.h1) / 2)

  return (
    <group>
      {/* Base: placa de cobre y bloque niquelado con la fijación */}
      <BoardBox u={[CPU.u - 2, CPU.u + 2]} v={[CPU.v - 2.4, CPU.v + 2.4]} h={[CPU_TOP, CPU_TOP + 0.25]} material={mat.copper} />
      <BoardBox u={[CPU.u - 2.1, CPU.u + 2.1]} v={[CPU.v - 2.5, CPU.v + 2.5]} h={[CPU_TOP + 0.25, baseTop]} material={mat.nickel} />
      <BoardBox u={[CPU.u - 0.5, CPU.u + 0.5]} v={[CPU.v - 3.6, CPU.v + 3.6]} h={[baseTop, baseTop + 0.25]} material={mat.aluminumDark} />

      {/* Tubos de calor */}
      {PIPES.map(([u, v]) => (
        <group key={`${u}${v}`}>
          <mesh position={bp(u, v, CPU_TOP + 0.2 + pipeLength / 2)} rotation-z={Math.PI / 2} material={mat.copper} castShadow>
            <cylinderGeometry args={[0.3, 0.3, pipeLength, 20]} />
          </mesh>
          <mesh position={bp(u, v, COOLER.h1 + 0.42)} rotation-z={Math.PI / 2} material={mat.nickel}>
            <sphereGeometry args={[0.3, 16, 12]} />
          </mesh>
        </group>
      ))}

      {/* Torre de aletas */}
      <Scatter items={fins} material={mat.aluminum} cast>
        <boxGeometry args={[0.05, COOLER.v1 - COOLER.v0, COOLER.u1 - COOLER.u0]} />
      </Scatter>
      <BoardBox u={[COOLER.u0 - 0.05, COOLER.u1 + 0.05]} v={[COOLER.v0 - 0.05, COOLER.v1 + 0.05]} h={[COOLER.h1, COOLER.h1 + 0.3]} material={mat.brushed} />

      {/* Ventilador en la cara frontal, con sus grapas */}
      <group position={fanCenter}>
        <Fan size={12} blades={7} speed={1.3} />
      </group>
      {[COOLER.v0 + 0.4, COOLER.v1 - 0.4].map((v) => (
        <BoardBox key={v} u={[COOLER.u0 - 0.1, COOLER.u1 + 2.6]} v={[v - 0.08, v + 0.08]} h={[(COOLER.h0 + COOLER.h1) / 2 - 1.5, (COOLER.h0 + COOLER.h1) / 2 + 1.5]} material={mat.nickel} cast={false} />
      ))}
    </group>
  )
}
