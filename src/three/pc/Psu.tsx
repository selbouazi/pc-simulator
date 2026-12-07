import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { mat, paint } from './materials'
import { useRig } from './rigContext'
import { createLabel, createMeshAlpha } from './textures'

const grille = new MeshStandardMaterial({ color: '#2a2d31', metalness: 0.7, roughness: 0.4, alphaMap: createMeshAlpha(28), alphaTest: 0.5 })

/** Fuente ATX o SFX: carcasa de acero, rejilla trasera, conector de red, interruptor y conectores modulares. */
export function Psu() {
  const { psu: box, parts, looks } = useRig()
  const look = looks.psu
  const psu = parts.psu
  const label = useMemo(
    () =>
      new MeshStandardMaterial({
        map: createLabel(
          [`${psu.watts} W`, `${psu.size} · 80 PLUS ${psu.certification}`, `12 V · 5 V · 3,3 V · ${psu.pin16 ? '16 pines + ' : ''}${psu.pin8} × 8 pines`],
          { bg: look.body, fg: '#e8ebee', accent: look.label, width: 640, height: 288 },
        ),
        roughness: 0.55,
      }),
    [psu, look],
  )

  const W = box.x1 - box.x0
  const H = box.y1 - box.y0
  const D = box.z1 - box.z0
  const xc = (box.x0 + box.x1) / 2
  const yc = (box.y0 + box.y1) / 2
  const zc = (box.z0 + box.z1) / 2
  const k = H / 8.6

  // Frontal modular: conectores de 24, 8 y 6 pines (las no modulares sacan los cables de un pasacables).
  const sockets = psu.modular
    ? [
        [box.x0 + 2.5 * k, yc + 1.8 * k, 2.8, 1.3],
        [box.x0 + 6.2 * k, yc + 1.8 * k, 2, 1.1],
        [box.x0 + 9.4 * k, yc + 1.8 * k, 2, 1.1],
        [box.x0 + 2.5 * k, yc - 1 * k, 2, 1.1],
        [box.x0 + 6.2 * k, yc - 1 * k, 2, 1.1],
        ...(psu.pin16 ? [[box.x0 + 9.4 * k, yc - 1 * k, 1.6, 0.7]] : []),
      ]
    : [[box.x0 + 4, yc, 2.4, 2.4]]

  return (
    <group>
      <mesh position={[xc, yc, zc]} material={paint(look.body, 0.55, 0.45)} castShadow receiveShadow>
        <boxGeometry args={[W, H, D]} />
      </mesh>
      <mesh position={[box.x1 + 0.01, yc, zc + 1 * k]} rotation-y={Math.PI / 2} material={label}>
        <planeGeometry args={[9 * k, 4 * k]} />
      </mesh>

      {/* Trasera: rejilla, toma de red e interruptor */}
      <mesh position={[xc - 2.5 * k, yc, box.z0 - 0.02]} rotation-y={Math.PI} material={grille}>
        <planeGeometry args={[8 * k, H - 1.2]} />
      </mesh>
      <mesh position={[box.x1 - 2.8 * k, yc + 1.4 * k, box.z0 - 0.15]} material={mat.plastic}>
        <boxGeometry args={[2.6, 1.8, 0.3]} />
      </mesh>
      <mesh position={[box.x1 - 2.8 * k, yc - 1.6 * k, box.z0 - 0.15]} material={mat.plastic}>
        <boxGeometry args={[1.4, 1.2, 0.3]} />
      </mesh>

      {sockets.map(([x, y, w, h]) => (
        <mesh key={`${x}${y}`} position={[x, y, box.z1 + 0.15]} material={psu.modular ? mat.slot : mat.rubber}>
          <boxGeometry args={[w, h, 0.3]} />
        </mesh>
      ))}
    </group>
  )
}
