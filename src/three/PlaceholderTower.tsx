import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import { useRef } from 'react'
import type { Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import { useAppStore } from '../store/useAppStore'
import { simClock } from './simClock'

/**
 * Torre provisional de la fase 1: volúmenes con las medidas de una caja ATX media
 * (21 × 46 × 45 cm) para comprobar los planos de cámara de cada escena.
 * En la fase 2 se sustituye por los modelos detallados.
 */
export function PlaceholderTower() {
  const glass = useRef<MeshPhysicalMaterial>(null)
  const gpu = useRef<Group>(null)
  const led = useRef<MeshStandardMaterial>(null)
  const fan = useRef<Mesh>(null)

  useFrame((_, delta) => {
    const { progress, pc } = useAppStore.getState()
    // El cristal lateral se vuelve transparente al entrar (portada → vista general).
    const opacity = progress < 1 / 15 ? 0.82 - progress * 15 * 0.7 : 0.12
    if (glass.current) easing.damp(glass.current, 'opacity', opacity, 0.15, delta)
    // La gráfica dedicada aparece o desaparece al cambiar de PC.
    if (gpu.current) easing.damp3(gpu.current.scale, pc === 'B' ? [1, 1, 1] : [1, 0.001, 0.001], 0.25, delta)
    // Signos de vida: LED que respira y ventilador girando con el reloj de la simulación.
    if (led.current) led.current.emissiveIntensity = 2 + Math.sin(simClock.time * 2) * 1.2
    if (fan.current) fan.current.rotation.y = simClock.time * 3
  })

  const metal = { color: '#1a1d22', metalness: 0.75, roughness: 0.38 }

  return (
    <group>
      {/* Chasis: suelo, techo, frontal, trasera y lateral opaco */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[21, 1, 45]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0, 45.5, 0]} castShadow>
        <boxGeometry args={[21, 1, 45]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <RoundedBox args={[21, 46, 1.2]} radius={0.4} position={[0, 23, 22.4]} castShadow>
        <meshStandardMaterial color="#121418" metalness={0.4} roughness={0.6} />
      </RoundedBox>
      <mesh position={[0, 23, -22.4]} castShadow>
        <boxGeometry args={[21, 46, 1]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[-10.3, 23, 0]} castShadow>
        <boxGeometry args={[0.6, 46, 45]} />
        <meshStandardMaterial {...metal} />
      </mesh>

      {/* Cristal lateral */}
      <mesh position={[10.4, 23, 0]}>
        <boxGeometry args={[0.4, 44, 43]} />
        <meshPhysicalMaterial ref={glass} color="#0d1218" metalness={0} roughness={0.05} transparent opacity={0.82} clearcoat={1} />
      </mesh>

      {/* Tira LED frontal */}
      <mesh position={[0, 23, 23.1]}>
        <boxGeometry args={[0.5, 40, 0.2]} />
        <meshStandardMaterial ref={led} color="#7cc7ff" emissive="#7cc7ff" emissiveIntensity={2} toneMapped={false} />
      </mesh>

      {/* Placa base en el lateral izquierdo */}
      <mesh position={[-9.6, 27.3, -9]}>
        <boxGeometry args={[0.2, 30.5, 24.4]} />
        <meshStandardMaterial color="#14191d" roughness={0.6} metalness={0.2} />
      </mesh>
      {/* Disipador de la CPU */}
      <mesh position={[-4.5, 35, -12]} castShadow>
        <boxGeometry args={[9, 12, 6]} />
        <meshStandardMaterial color="#8d939b" metalness={0.9} roughness={0.3} />
      </mesh>
      {/* Módulos de RAM */}
      {[-6.2, -5.2].map((z) => (
        <mesh key={z} position={[-8.2, 35, z]} castShadow>
          <boxGeometry args={[3.1, 13.3, 0.6]} />
          <meshStandardMaterial color="#23272d" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      {/* Cubierta de la fuente */}
      <mesh position={[0, 5.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[20, 10, 44]} />
        <meshStandardMaterial color="#15181c" metalness={0.5} roughness={0.5} />
      </mesh>

      {/* Ventilador trasero */}
      <group position={[0, 38, -21.7]} rotation-x={Math.PI / 2}>
        <mesh ref={fan}>
          <cylinderGeometry args={[5.5, 5.5, 0.6, 7]} />
          <meshStandardMaterial color="#2a2f36" metalness={0.3} roughness={0.6} />
        </mesh>
      </group>

      {/* Tarjeta gráfica (solo PC B) */}
      <group ref={gpu} position={[-1.5, 23.5, -8]} scale={[1, 0.001, 0.001]}>
        <RoundedBox args={[16, 4.5, 28]} radius={0.5} castShadow>
          <meshStandardMaterial color="#1c1f24" metalness={0.7} roughness={0.35} />
        </RoundedBox>
      </group>
    </group>
  )
}
