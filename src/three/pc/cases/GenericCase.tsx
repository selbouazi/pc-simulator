import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import { useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, DoubleSide, MeshStandardMaterial, type Group, type Mesh, type Texture } from 'three'
import { useReducedMotion } from '../../../hooks/useReducedMotion'
import { useAppStore } from '../../../store/useAppStore'
import { simClock } from '../../simClock'
import { glassState, phaseAt } from '../choreography'
import type { CaseLook } from '../looks'
import { glassMaterial, ledMaterial, mat, paint } from '../materials'
import { useRig } from '../rigContext'
import { createMeshAlpha, createSlotAlpha, createTriangleAlpha, createWoodTexture } from '../textures'

const powerLed = ledMaterial('#ffffff', 3)
const ventPanel = new MeshStandardMaterial({ color: '#1a1c1f', metalness: 0.55, roughness: 0.45, alphaMap: createSlotAlpha(46), alphaTest: 0.5, transparent: true, side: DoubleSide })
const leds = new Map<string, MeshStandardMaterial>()
/** Luz del frontal (una por color, compartida: la caja la hace «respirar» en cada fotograma). */
function frontLedFor(color = '#bfe3ff') {
  let led = leds.get(color)
  if (!led) {
    led = ledMaterial(color, 2)
    leds.set(color, led)
  }
  return led
}
const alphas: Record<string, Texture> = {}
const alphaFor = (kind: CaseLook['front']) =>
  (alphas[kind] ??=
    kind === 'malla-triangular' ? createTriangleAlpha(16) : kind === 'malla-fina' ? createMeshAlpha(110) : kind === 'malla-facetada' ? createMeshAlpha(70) : createMeshAlpha(40))

/** Frontal en forma de pirámide muy plana con la arista desplazada, como la malla facetada de Fractal. */
function facetGeometry(w: number, h: number, depth: number) {
  const apex = [w * 0.12, h * 0.08, depth]
  const corners = [
    [-w / 2, -h / 2, 0],
    [w / 2, -h / 2, 0],
    [w / 2, h / 2, 0],
    [-w / 2, h / 2, 0],
  ]
  const positions: number[] = []
  const uvs: number[] = []
  for (let i = 0; i < 4; i++) {
    for (const p of [corners[i], corners[(i + 1) % 4], apex]) {
      positions.push(p[0], p[1], p[2])
      uvs.push(p[0] / w + 0.5, (p[1] / h + 0.5) * (h / w))
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  g.computeVertexNormals()
  return g
}

/** Relleno del frontal según el modelo: malla de triángulos, facetada, perforada, fina o listones de madera. */
function FrontFill({ look, w, h }: { look: CaseLook; w: number; h: number }) {
  const material = useMemo(() => {
    const alpha = alphaFor(look.front).clone()
    alpha.needsUpdate = true
    // Unos 0,5 cm por celda, como en las cajas reales.
    const cell = look.front === 'malla-fina' ? 24 : 8
    alpha.repeat.set(w / cell, h / cell)
    return new MeshStandardMaterial({ color: look.frontColor, metalness: 0.55, roughness: 0.45, alphaMap: alpha, alphaTest: 0.5, side: DoubleSide })
  }, [look, w, h])
  const facets = useMemo(() => (look.front === 'malla-facetada' ? facetGeometry(w, h, 1.1) : null), [look.front, w, h])
  const wood = useMemo(() => (look.front === 'listones-madera' ? new MeshStandardMaterial({ map: createWoodTexture(look.frontColor), roughness: 0.7 }) : null), [look])

  if (wood) {
    // Listones verticales de madera con una malla fina detrás.
    const count = Math.max(6, Math.round(w / 1.6))
    const pitch = w / count
    return (
      <group>
        <mesh position-z={-0.5} material={paint('#050505', 0.2, 0.8)}>
          <planeGeometry args={[w, h]} />
        </mesh>
        {Array.from({ length: count }, (_, i) => (
          <mesh key={i} position={[-w / 2 + pitch * (i + 0.5), 0, 0.15]} material={wood} castShadow>
            <boxGeometry args={[pitch * 0.48, h, 0.7]} />
          </mesh>
        ))}
      </group>
    )
  }
  if (facets) return <mesh geometry={facets} material={material} position-z={-0.4} />
  return (
    <mesh position-z={-0.3} material={material}>
      <planeGeometry args={[w, h]} />
    </mesh>
  )
}

/**
 * Caja genérica para los modelos que aún no tienen modelo propio: medidas reales y el frontal,
 * el lateral y las luces de su ficha visual.
 */
export function GenericCase() {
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
  const look = rig.looks.pcCase
  const body = paint(look.body, 0.55, 0.48)
  const boardFront = rig.bp(rig.board.u1, 0)[2]
  const frontLed = frontLedFor(look.light?.color)
  const ledColor = look.light?.color
  const vent = ventPanel
  const reducedMotion = useReducedMotion()
  const glass = useRef<Group>(null)
  const backSide = useRef<Mesh>(null)

  const topMesh = useMemo(() => {
    const topAlpha = createMeshAlpha(56)
    topAlpha.repeat.set(1, 2)
    return new MeshStandardMaterial({ color: look.body, metalness: 0.6, roughness: 0.45, alphaMap: topAlpha, alphaTest: 0.5 })
  }, [look])

  useFrame(({ camera }, delta) => {
    // Si la cámara mira desde fuera del lateral de atrás (la fuente de las cajas de doble cámara), ese lateral no se dibuja.
    if (backSide.current) backSide.current.visible = camera.position.x > backSide.current.matrixWorld.elements[12]
    const phase = phaseAt(useAppStore.getState().progress, reducedMotion)
    const { opacity, slide } = glassState(phase)
    if (reducedMotion) glassMaterial.opacity = opacity
    else easing.damp(glassMaterial, 'opacity', opacity, 0.12, delta)
    ventPanel.opacity = Math.min(1, glassMaterial.opacity / 0.85)
    if (glass.current) {
      glass.current.visible = glassMaterial.opacity > 0.01
      glass.current.position.x = X1 - T / 2 + slide
    }
    // Los LEDs «respiran» suavemente en reposo.
    frontLedFor(ledColor).emissiveIntensity = 1.6 + Math.sin(simClock.time * 1.6) * 0.6
  })

  return (
    <group>
      {/* Patas: tiras de goma o patas metálicas finas (North) */}
      {[
        [X0 + 2, Z0 + 3],
        [X1 - 2, Z0 + 3],
        [X0 + 2, Z1 - 3],
        [X1 - 2, Z1 - 3],
      ].map(([x, z]) =>
        look.feet === 'patas' ? (
          <mesh key={`${x}${z}`} position={[x, Y0 / 2, z]} material={mat.brushed}>
            <cylinderGeometry args={[0.45, 0.3, Y0, 16]} />
          </mesh>
        ) : (
          <mesh key={`${x}${z}`} position={[x, Y0 / 2, z]} material={mat.rubber}>
            <boxGeometry args={[3, Y0, 5]} />
          </mesh>
        ),
      )}

      {/* Base, techo, trasera y lateral izquierdo */}
      <mesh position={[0, Y0 + T / 2, 0]} material={body} receiveShadow>
        <boxGeometry args={[CASE.w, T, CASE.d]} />
      </mesh>
      <mesh position={[0, Y1 - T / 2, 0]} material={body}>
        <boxGeometry args={[CASE.w, T, CASE.d]} />
      </mesh>
      <mesh position={[0, Y1 + 0.02, -1]} rotation-x={-Math.PI / 2} material={topMesh}>
        <planeGeometry args={[CASE.w - 4, CASE.d - 12]} />
      </mesh>
      <mesh position={[0, (Y0 + Y1) / 2, Z0 + T / 2]} material={body} receiveShadow>
        <boxGeometry args={[CASE.w, Y1 - Y0, T]} />
      </mesh>
      <mesh ref={backSide} position={[X0 + T / 2, (Y0 + Y1) / 2, 0]} material={body} receiveShadow>
        <boxGeometry args={[T, Y1 - Y0, CASE.d]} />
      </mesh>
      {/* Bandeja de la placa base */}
      <mesh position={[rig.boardX - 0.45, (Y0 + Y1) / 2, 0]} material={mat.steelInner} receiveShadow>
        <boxGeometry args={[0.1, Y1 - Y0 - 0.4, CASE.d - 0.4]} />
      </mesh>

      {/* Frontal: marco, relleno propio del modelo y luces */}
      <group position={[0, (Y0 + Y1) / 2, Z1]}>
        {[
          [0, (Y1 - Y0) / 2 - 1, CASE.w, 2],
          [0, -(Y1 - Y0) / 2 + 1, CASE.w, 2],
          [X0 + 1, 0, 2, Y1 - Y0],
          [X1 - 1, 0, 2, Y1 - Y0],
        ].map(([x, y, w, h]) => (
          <mesh key={`${x}${y}`} position={[x, y, -0.4]} material={look.front === 'listones-madera' ? body : mat.plastic}>
            <boxGeometry args={[w, h, 1]} />
          </mesh>
        ))}
        <FrontFill look={look} w={CASE.w - 4} h={Y1 - Y0 - 4} />
        {look.light?.where === 'canto' && (
          <mesh position={[X1 - 1, 0, 0.12]} material={frontLed}>
            <boxGeometry args={[0.18, Y1 - Y0 - 6, 0.06]} />
          </mesh>
        )}
        {look.light?.where === 'centro' && (
          <mesh position={[0, 0, 0.4]} material={frontLed}>
            <boxGeometry args={[0.35, Y1 - Y0 - 8, 0.08]} />
          </mesh>
        )}
        {look.light?.where === 'abajo' && (
          <mesh position={[0, -(Y1 - Y0) / 2 + 2.2, 0.12]} material={frontLed}>
            <boxGeometry args={[CASE.w - 4, 0.2, 0.06]} />
          </mesh>
        )}
      </group>

      {/* Cubierta de cables junto al canto delantero de la placa, con pasacables */}
      {look.cableCover && (
        <group position={[rig.boardX + 1.6, ((SHROUD_Y ?? Y0) + Y1 - 2) / 2, boardFront + 3]}>
          <mesh material={body} castShadow receiveShadow>
            <boxGeometry args={[3, Y1 - 2 - (SHROUD_Y ?? Y0), 0.25]} />
          </mesh>
          {[-0.3, 0, 0.3].map((t) => (
            <mesh key={t} position={[0.3, t * (Y1 - (SHROUD_Y ?? Y0) - 6), 0.14]} material={mat.rubber}>
              <boxGeometry args={[1.6, 3.4, 0.05]} />
            </mesh>
          ))}
        </group>
      )}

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
      <mesh position={[rig.boardX + 1.3, rig.bp(0, rig.board.v1)[1] - 5.5, Z0 - 0.02]} material={mat.chip}>
        <boxGeometry args={[2.6, 14.5, 0.05]} />
      </mesh>

      {/* Cubierta de la fuente con pasacables (deja hueco delante para los ventiladores) */}
      {SHROUD_Y !== null && (
        <group>
          <mesh position={[0.15, SHROUD_Y, -2.05]} material={body} castShadow receiveShadow>
            <boxGeometry args={[CASE.w - 0.6, 0.2, CASE.d - 4.4]} />
          </mesh>
          <mesh position={[X1 - 0.5, (Y0 + SHROUD_Y) / 2, -2.05]} material={body} receiveShadow>
            <boxGeometry args={[0.2, SHROUD_Y - Y0, CASE.d - 4.4]} />
          </mesh>
          {look.shroudVents && (
            <mesh position={[1, SHROUD_Y + 0.11, CASE.d / 2 - 12]} rotation-x={-Math.PI / 2} material={topMesh}>
              <planeGeometry args={[CASE.w - 6, 12]} />
            </mesh>
          )}
          {rig.grommets.map(([x, z]) => (
            <mesh key={`${x}${z}`} position={[x, SHROUD_Y + 0.11, z]} rotation-x={-Math.PI / 2} material={mat.rubber}>
              <circleGeometry args={[1.5, 32]} />
            </mesh>
          ))}
        </group>
      )}

      {/* Cubierta de la fuente bajo el techo (Torrent): una chapa horizontal; la fuente se ve por el cristal */}
      {rig.topShroudY !== null && (
        <mesh position={[0.15, rig.topShroudY, 0]} material={body} castShadow receiveShadow>
          <boxGeometry args={[CASE.w - 0.6, 0.2, CASE.d - 0.6]} />
        </mesh>
      )}

      {/* Lateral: cristal templado con serigrafía o chapa con ranuras (se mueven juntos en el despiece) */}
      <group ref={glass} position={[X1 - T / 2, (Y0 + Y1) / 2, 0]}>
        {look.side === 'cristal' ? (
          <mesh material={glassMaterial} renderOrder={10}>
            <boxGeometry args={[0.4, Y1 - Y0 - 0.6, CASE.d - 0.6]} />
          </mesh>
        ) : (
          <mesh rotation-y={Math.PI / 2} material={vent}>
            <planeGeometry args={[CASE.d - 0.6, Y1 - Y0 - 0.6]} />
          </mesh>
        )}
        {[(Y1 - Y0) / 2 - 1.1, -(Y1 - Y0) / 2 + 1.1].map((y) => (
          <mesh key={y} position={[0.21, y, 0]} material={body}>
            <boxGeometry args={[0.02, 1.2, CASE.d - 0.6]} />
          </mesh>
        ))}
        {[CASE.d / 2 - 1.1, -CASE.d / 2 + 1.1].map((z) => (
          <mesh key={z} position={[0.21, 0, z]} material={body}>
            <boxGeometry args={[0.02, Y1 - Y0 - 0.6, 1.2]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
