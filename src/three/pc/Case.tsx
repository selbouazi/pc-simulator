import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import { useMemo, useRef } from 'react'
import { MeshStandardMaterial, type Group } from 'three'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useAppStore } from '../../store/useAppStore'
import { simClock } from '../simClock'
import { glassState, phaseAt } from './choreography'
import { glassMaterial, ledMaterial, mat } from './materials'
import { useRig } from './rigContext'
import { createMeshAlpha } from './textures'

const frontLed = ledMaterial('#bfe3ff', 2)
const powerLed = ledMaterial('#ffffff', 3)

/** Chasis de la caja elegida (medidas reales): chapa, frontal, techo con rejilla, cristal templado y cubierta de la fuente. */
export function Case() {
  const rig = useRig()
  const CASE = rig.case
  const SHROUD_Y = rig.shroudY
  const X0 = -CASE.w / 2
  const X1 = CASE.w / 2
  const Z0 = -CASE.d / 2
  const Z1 = CASE.d / 2
  const Y0 = CASE.feet
  const Y1 = CASE.h
  const T = CASE.wall
  const meshFront = rig.parts.pcCase.front === 'malla'
  const reducedMotion = useReducedMotion()
  const glass = useRef<Group>(null)

  const { frontMesh, topMesh } = useMemo(() => {
    const alpha = createMeshAlpha(40)
    alpha.repeat.set(1, 2.2)
    const front = new MeshStandardMaterial({ color: '#202327', metalness: 0.6, roughness: 0.45, alphaMap: alpha, alphaTest: 0.5 })
    const topAlpha = createMeshAlpha(56)
    topAlpha.repeat.set(1, 2)
    const top = new MeshStandardMaterial({ color: '#1d2024', metalness: 0.6, roughness: 0.45, alphaMap: topAlpha, alphaTest: 0.5 })
    return { frontMesh: front, topMesh: top }
  }, [])

  useFrame((_, delta) => {
    const phase = phaseAt(useAppStore.getState().progress, reducedMotion)
    const { opacity, slide } = glassState(phase)
    if (reducedMotion) glassMaterial.opacity = opacity
    else easing.damp(glassMaterial, 'opacity', opacity, 0.12, delta)
    if (glass.current) {
      glass.current.visible = glassMaterial.opacity > 0.01
      glass.current.position.x = X1 - T / 2 + slide
    }
    // Los LEDs «respiran» suavemente en reposo.
    frontLed.emissiveIntensity = 1.6 + Math.sin(simClock.time * 1.6) * 0.6
  })

  return (
    <group>
      {/* Patas */}
      {[
        [X0 + 2, Z0 + 3],
        [X1 - 2, Z0 + 3],
        [X0 + 2, Z1 - 3],
        [X1 - 2, Z1 - 3],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, Y0 / 2, z]} material={mat.rubber}>
          <boxGeometry args={[3, Y0, 5]} />
        </mesh>
      ))}

      {/* Base, techo, trasera y lateral izquierdo */}
      <mesh position={[0, Y0 + T / 2, 0]} material={mat.steel} receiveShadow>
        <boxGeometry args={[CASE.w, T, CASE.d]} />
      </mesh>
      <mesh position={[0, Y1 - T / 2, 0]} material={mat.steel}>
        <boxGeometry args={[CASE.w, T, CASE.d]} />
      </mesh>
      <mesh position={[0, Y1 + 0.02, -1]} rotation-x={-Math.PI / 2} material={topMesh}>
        <planeGeometry args={[CASE.w - 4, CASE.d - 12]} />
      </mesh>
      <mesh position={[0, (Y0 + Y1) / 2, Z0 + T / 2]} material={mat.steel} receiveShadow>
        <boxGeometry args={[CASE.w, Y1 - Y0, T]} />
      </mesh>
      <mesh position={[X0 + T / 2, (Y0 + Y1) / 2, 0]} material={mat.steel} receiveShadow>
        <boxGeometry args={[T, Y1 - Y0, CASE.d]} />
      </mesh>
      {/* Bandeja de la placa base */}
      <mesh position={[rig.boardX - 0.45, (Y0 + Y1) / 2, 0]} material={mat.steelInner} receiveShadow>
        <boxGeometry args={[0.1, Y1 - Y0 - 0.4, CASE.d - 0.4]} />
      </mesh>

      {/* Frontal: marco de plástico, rejilla perforada y tira LED */}
      <group position={[0, (Y0 + Y1) / 2, Z1]}>
        {[
          [0, (Y1 - Y0) / 2 - 1, CASE.w, 2],
          [0, -(Y1 - Y0) / 2 + 1, CASE.w, 2],
          [X0 + 1, 0, 2, Y1 - Y0],
          [X1 - 1, 0, 2, Y1 - Y0],
        ].map(([x, y, w, h]) => (
          <mesh key={`${x}${y}`} position={[x, y, -0.4]} material={mat.plastic}>
            <boxGeometry args={[w, h, 1]} />
          </mesh>
        ))}
        <mesh position-z={-0.3} material={meshFront ? frontMesh : mat.plastic}>
          <planeGeometry args={[CASE.w - 4, Y1 - Y0 - 4]} />
        </mesh>
        <mesh position={[X1 - 1, 0, 0.12]} material={frontLed}>
          <boxGeometry args={[0.18, Y1 - Y0 - 6, 0.06]} />
        </mesh>
      </group>

      {/* Botón de encendido y puertos frontales en el techo */}
      <group position={[0, Y1, Z1 - 3.2]}>
        <mesh position={[X1 - 5, 0.15, 0]} material={mat.plastic}>
          <cylinderGeometry args={[0.85, 0.85, 0.3, 40]} />
        </mesh>
        <mesh position={[X1 - 5, 0.31, 0]} rotation-x={-Math.PI / 2} material={powerLed}>
          <ringGeometry args={[0.55, 0.65, 40]} />
        </mesh>
        {[-1.5, 0.3].map((x) => (
          <mesh key={x} position={[x, 0.02, 0]} material={mat.chip}>
            <boxGeometry args={[1.4, 0.06, 0.6]} />
          </mesh>
        ))}
        <mesh position={[2.1, 0.02, 0]} material={mat.chip}>
          <boxGeometry args={[0.9, 0.06, 0.32]} />
        </mesh>
        <mesh position={[3.4, 0.02, 0]} rotation-x={-Math.PI / 2} material={mat.chip}>
          <circleGeometry args={[0.22, 20]} />
        </mesh>
      </group>

      {/* Tapas de las ranuras de expansión y hueco del panel trasero */}
      {rig.expansion.y.map((y) => (
        <mesh key={y} position={[rig.expansion.x, y, Z0 - 0.02]} material={mat.brushed}>
          <boxGeometry args={[11, 1.6, 0.05]} />
        </mesh>
      ))}
      <mesh position={[rig.boardX + 1.3, Y1 - 9, Z0 - 0.02]} material={mat.chip}>
        <boxGeometry args={[2.6, 14.5, 0.05]} />
      </mesh>

      {/* Cubierta de la fuente con pasacables (deja hueco delante para los ventiladores) */}
      {SHROUD_Y !== null && (
        <group>
          <mesh position={[0.15, SHROUD_Y, -2.05]} material={mat.steel} castShadow receiveShadow>
            <boxGeometry args={[CASE.w - 0.6, 0.2, CASE.d - 4.4]} />
          </mesh>
          <mesh position={[X1 - 0.5, (Y0 + SHROUD_Y) / 2, -2.05]} material={mat.steel} receiveShadow>
            <boxGeometry args={[0.2, SHROUD_Y - Y0, CASE.d - 4.4]} />
          </mesh>
          {rig.grommets.map(([x, z]) => (
            <mesh key={`${x}${z}`} position={[x, SHROUD_Y + 0.11, z]} rotation-x={-Math.PI / 2} material={mat.rubber}>
              <circleGeometry args={[1.5, 32]} />
            </mesh>
          ))}
        </group>
      )}

      {/* Cristal templado con serigrafía negra en el borde (se mueven juntos) */}
      <group ref={glass} position={[X1 - T / 2, (Y0 + Y1) / 2, 0]}>
        <mesh material={glassMaterial} renderOrder={10}>
          <boxGeometry args={[0.4, Y1 - Y0 - 0.6, CASE.d - 0.6]} />
        </mesh>
        {[(Y1 - Y0) / 2 - 1.1, -(Y1 - Y0) / 2 + 1.1].map((y) => (
          <mesh key={y} position={[0.21, y, 0]} material={mat.plastic}>
            <boxGeometry args={[0.02, 1.2, CASE.d - 0.6]} />
          </mesh>
        ))}
        {[CASE.d / 2 - 1.1, -CASE.d / 2 + 1.1].map((z) => (
          <mesh key={z} position={[0.21, 0, z]} material={mat.plastic}>
            <boxGeometry args={[0.02, Y1 - Y0 - 0.6, 1.2]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
