import { ContactShadows, Environment, Lightformer } from '@react-three/drei'

/**
 * Estudio oscuro: entorno de reflejos generado en local (sin descargar HDRI),
 * luz principal cálida, relleno frío y suelo que recoge las sombras.
 */
export function Studio() {
  return (
    <>
      <color attach="background" args={['#06080b']} />
      <fog attach="fog" args={['#06080b', 160, 420]} />

      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#fff1dc" position={[40, 60, 40]} scale={[60, 30, 1]} target={[0, 20, 0]} />
        <Lightformer form="rect" intensity={1.1} color="#cfe3ff" position={[-60, 30, 20]} scale={[40, 40, 1]} target={[0, 20, 0]} />
        <Lightformer form="ring" intensity={0.8} color="#ffffff" position={[0, 80, -40]} scale={20} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.35} color="#7aa7ff" position={[0, 5, 80]} scale={[120, 8, 1]} />
      </Environment>

      <ambientLight intensity={0.08} />
      <directionalLight
        position={[60, 90, 50]}
        intensity={2.4}
        color="#ffe9cc"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-70, 40, -20]} intensity={0.6} color="#a9c8ff" />
      {/* Relleno suave por delante: deja leer el frontal y el techo de las cajas oscuras */}
      <directionalLight position={[20, 45, 100]} intensity={0.9} color="#e8eef7" />

      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[400, 64]} />
        <meshStandardMaterial color="#0b0e12" roughness={0.55} metalness={0.2} />
      </mesh>
      <ContactShadows position={[0, 0.02, 0]} scale={140} resolution={512} blur={2.6} opacity={0.65} far={60} />
    </>
  )
}
