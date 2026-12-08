import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import type { Group, Material } from 'three'
import type { Vec3 } from '../../types'
import { simClock } from '../simClock'
import { ON_BOARD } from './dims'
import { Logo } from './cases/chassis'
import { useBladeGeometry, useFrameGeometry } from './geometry'
import type { FanLook } from './looks'
import { mat, paint } from './materials'
import { airflow } from './thermal'
import { useRig } from './rigContext'

interface BoardBoxProps {
  u: [number, number]
  v: [number, number]
  h: [number, number]
  material: Material
  cast?: boolean
}

/** Caja apoyada sobre la placa base, definida por sus rangos en u, v y h (cm). */
export function BoardBox({ u, v, h, material, cast = true }: BoardBoxProps) {
  const { bp } = useRig()
  return (
    <mesh
      position={bp((u[0] + u[1]) / 2, (v[0] + v[1]) / 2, (h[0] + h[1]) / 2)}
      material={material}
      castShadow={cast}
      receiveShadow
    >
      <boxGeometry args={[h[1] - h[0], v[1] - v[0], u[1] - u[0]]} />
    </mesh>
  )
}

interface FanProps {
  size?: number
  blades?: number
  /** Velocidad de giro en vueltas por segundo de simulación. */
  speed?: number
  frame?: boolean
  bladeMaterial?: Material
  /** Acabado del modelo concreto: colores, número de aspas y aro de luz. */
  look?: FanLook
}

/**
 * Ventilador axial con marco, aspas curvas que se barren hacia atrás, buje con la pegatina de la marca
 * y brazos del motor; según el modelo, aro de luz, aletas en las esquinas o tacos de goma.
 * Modelado mirando a +Z; gira con el reloj de la simulación (respeta la pausa).
 */
export function Fan({ size = 12, blades: bladeCount = 7, speed = 1.2, frame = true, bladeMaterial, look }: FanProps) {
  const blades = look?.bladeCount ?? bladeCount
  const frameMaterial = look ? paint(look.frame, 0.05, 0.6) : mat.fanFrame
  const bladesMaterial = bladeMaterial ?? (look ? paint(look.blades, 0, look.ring ? 0.3 : 0.72) : mat.fanBlade)
  const rotor = useRef<Group>(null)
  const depth = size * 0.21
  const radius = size * 0.47
  const hub = size * 0.16
  const frameGeometry = useFrameGeometry(size, radius, depth)
  const bladeGeometry = useBladeGeometry(hub, radius - 0.12, depth * 0.85, blades, look?.bladeWidth)
  const angles = useMemo(() => Array.from({ length: blades }, (_, i) => (i / blades) * Math.PI * 2), [blades])

  // El ángulo se acumula: así la velocidad puede cambiar (con la carga, en la escena del calor) sin saltos.
  const spin = useRef({ angle: 0, last: simClock.time })
  useFrame(() => {
    const s = spin.current
    const dt = simClock.time - s.last
    s.last = simClock.time
    // Un salto grande del reloj (pausa, pestaña oculta) no se cuenta.
    if (dt > 0 && dt < 0.5) s.angle -= dt * speed * airflow.boost * Math.PI * 2
    if (rotor.current) rotor.current.rotation.z = s.angle
  })

  const corner = size / 2 - 0.55
  return (
    <group>
      {frame && <mesh geometry={frameGeometry} material={frameMaterial} castShadow receiveShadow />}
      {/* Brazos del motor en la cara trasera */}
      {frame &&
        [0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation-z={(i / 4) * Math.PI * 2 + Math.PI / 4} position-z={-depth / 2 + 0.15} material={frameMaterial}>
            <boxGeometry args={[size * 0.98, 0.35, 0.3]} />
          </mesh>
        ))}
      <group ref={rotor}>
        <mesh rotation-x={Math.PI / 2} material={frameMaterial}>
          <cylinderGeometry args={[hub, hub, depth * 0.8, 40]} />
        </mesh>
        {angles.map((angle) => (
          <mesh key={angle} rotation-z={angle} geometry={bladeGeometry} material={bladesMaterial} castShadow />
        ))}
        {/* Pegatina del buje con la marca (o el buje iluminado) */}
        <mesh position-z={depth * 0.41} material={look?.hubLight ? paint(look.hubLight, 0, 0, 1.4) : paint(look?.hub ?? '#20242a', 0.3, 0.4)}>
          <circleGeometry args={[hub * 0.85, 32]} />
        </mesh>
        {look?.hubText && !look.hubLight && (
          <Logo
            text={look.hubText.text}
            width={Math.min(hub * 1.45, look.hubText.text.length * hub * 0.24)}
            color={look.hubText.color}
            font={look.hubText.font}
            weight={look.hubText.weight}
            italic={look.hubText.italic}
            spacing={look.hubText.spacing}
            position={[0, 0, depth * 0.41 + 0.01]}
          />
        )}
      </group>
      {frame && look?.ring && (
        <mesh position-z={depth / 2 + 0.02} material={paint(look.ring, 0, 0, 1.6)}>
          <ringGeometry args={[radius - 0.15, radius + 0.05, 64]} />
        </mesh>
      )}
      {look?.innerRing && (
        <mesh position-z={depth * 0.42} material={paint(look.innerRing, 0, 0, 1.6)}>
          <ringGeometry args={[hub * 1.02, hub * 1.18, 48]} />
        </mesh>
      )}
      {frame &&
        look?.vanes &&
        // Aletas en las cuatro esquinas que encauzan el aire.
        [0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4
          const r = size * 0.6
          return (
            <group key={`v${i}`} position={[Math.cos(a) * r, Math.sin(a) * r, depth / 2 - 0.05]} rotation-z={a}>
              {[-0.5, 0, 0.5].map((o) => (
                <mesh key={o} position={[0, o, 0]} material={frameMaterial}>
                  <boxGeometry args={[size * 0.09, 0.08, 0.5]} />
                </mesh>
              ))}
            </group>
          )
        })}
      {frame &&
        look?.pads &&
        // Tacos de goma en las esquinas, por delante y por detrás.
        [-1, 1].flatMap((sx) =>
          [-1, 1].map((sy) => (
            <mesh key={`p${sx}${sy}`} position={[sx * corner, sy * corner, 0]} material={paint(look.pads as string, 0, 0.85)}>
              <boxGeometry args={[1.25, 1.25, depth + 0.24]} />
            </mesh>
          )),
        )}
    </group>
  )
}

/** Algo plano sobre la cara de la placa (o sobre un disipador): se lee desde el cristal. Girado, se lee de abajo arriba. */
export function OnBoard({ at, along = false, children }: { at: Vec3; along?: boolean; children: ReactNode }) {
  return (
    <group position={at} quaternion={ON_BOARD}>
      <group rotation-z={along ? Math.PI / 2 : 0}>{children}</group>
    </group>
  )
}
