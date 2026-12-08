import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import type { Vec3 } from '../../types'
import { CorsairSails, Logo, Rounded } from './cases/chassis'
import type { Badge } from './looks'
import { mat, paint } from './materials'
import { useRig } from './rigContext'
import { Scatter, type ScatterItem } from './Scatter'
import { createHexAlpha, createLabel, createMeshAlpha } from './textures'

const meshGrille = new MeshStandardMaterial({ color: '#2a2d31', metalness: 0.7, roughness: 0.4, alphaMap: createMeshAlpha(28), alphaTest: 0.5 })
const hexGrille = new MeshStandardMaterial({ color: '#2a2d31', metalness: 0.7, roughness: 0.4, alphaMap: createHexAlpha(14), alphaTest: 0.5 })
const hole = paint('#040506', 0, 0.9)

/** Color del distintivo 80 PLUS de cada certificación. */
const PLUS: Record<string, string> = { White: '#e5e7eb', Bronze: '#b07a4a', Silver: '#c0c4c9', Gold: '#d4a72c', Platinum: '#b9c0c9', Titanium: '#7c8591' }

function BadgeText({ badge, width, position }: { badge: Badge; width: number; position?: Vec3 }) {
  return <Logo text={badge.text} width={width} color={badge.color} font={badge.font} weight={badge.weight} italic={badge.italic} spacing={badge.spacing} position={position} />
}

/** Conector modular del frontal: carcasa con sus agujeros cuadrados. */
function Socket({ x, y, z, cols, rows, pitch = 0.42 }: { x: number; y: number; z: number; cols: number; rows: number; pitch?: number }) {
  const holes = useMemo<ScatterItem[]>(() => {
    const items: ScatterItem[] = []
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) items.push({ position: [x + (i - (cols - 1) / 2) * pitch, y + (j - (rows - 1) / 2) * pitch, z + 0.31] })
    return items
  }, [x, y, z, cols, rows, pitch])
  return (
    <group>
      <mesh position={[x, y, z + 0.15]} material={mat.slot}>
        <boxGeometry args={[cols * pitch + 0.25, rows * pitch + 0.25, 0.3]} />
      </mesh>
      <Scatter items={holes} material={hole}>
        <boxGeometry args={[pitch * 0.62, pitch * 0.62, 0.01]} />
      </Scatter>
    </group>
  )
}

/**
 * Fuente ATX o SFX con el aspecto del modelo: carcasa de aristas suaves, marca y modelo en el lateral,
 * distintivo 80 PLUS, pegatina de especificaciones arriba, rejilla del ventilador abajo,
 * trasera con rejilla, toma de red e interruptor, y frontal con los conectores modulares (o el pasacables).
 */
export function Psu() {
  const { psu: placed, parts, looks } = useRig()
  const look = looks.psu
  const psu = parts.psu
  const sticker = useMemo(
    () =>
      new MeshStandardMaterial({
        map: createLabel([`${psu.watts} W · 80 PLUS ${psu.certification}`, 'AC INPUT 100-240 V~ 50/60 Hz', `+12 V · +5 V · +3,3 V · ${psu.pin16 ? '16 pines + ' : ''}${psu.pin8} × 8 pines`], {
          bg: '#d5d8dc',
          fg: '#1b1d20',
          accent: '#6b7280',
          width: 640,
          height: 288,
        }),
        roughness: 0.6,
      }),
    [psu],
  )

  // Se dibuja tumbada y centrada en su propio marco; el grupo la lleva a su sitio y la gira si va de canto o de pie.
  const [W, H, D] = placed.dims
  const box = { x0: -W / 2, x1: W / 2, y0: -H / 2, y1: H / 2, z0: -D / 2, z1: D / 2 }
  const xc = 0
  const yc = 0
  const zc = 0
  const k = H / 8.6
  const fan = (psu.size === 'SFX' ? 9.2 : 13.5) / 2
  const body = paint(look.body, 0.55, 0.45)
  const grilleMat = look.fanGrille === 'panal' ? hexGrille : meshGrille
  const pcie = Math.min(4, psu.pin8)

  return (
    <group position={placed.center} rotation={placed.rotation}>
      <Rounded args={[W, H, D]} radius={0.35} position={[xc, yc, zc]} material={body} />

      {/* Lateral que da al cristal: marca, modelo y distintivo 80 PLUS */}
      <group position={[box.x1 + 0.01, yc, zc]} rotation-y={Math.PI / 2}>
        {look.side && (
          <mesh position-z={0.005} material={paint(look.side, 0.85, 0.32)}>
            <planeGeometry args={[D - 1.4, H - 1.4]} />
          </mesh>
        )}
        <group position-z={0.02}>
          {look.sails && <CorsairSails position={[-1.9 * k, H * 0.27, 0]} scale={1.1 * k} />}
          <BadgeText badge={look.brand} width={(look.sails ? 2.8 : 3.4) * k} position={[look.sails ? 0.4 * k : 0, H * 0.27, 0]} />
          <BadgeText badge={look.model} width={Math.min(D * 0.62, look.model.text.length * 0.95 * k)} position={[0, -0.25 * k, 0]} />
          {/* Distintivo 80 PLUS con el color de su certificación */}
          <group position={[D / 2 - 1.5 * k, -H / 2 + 1.4 * k, 0]}>
            <mesh material={paint(PLUS[psu.certification] ?? '#e5e7eb', 0.6, 0.35)}>
              <circleGeometry args={[0.75 * k, 32]} />
            </mesh>
            <mesh position-z={0.005} material={paint('#111214', 0.2, 0.5)}>
              <circleGeometry args={[0.55 * k, 32]} />
            </mesh>
            <Logo text="80 PLUS" width={0.9 * k} color={PLUS[psu.certification] ?? '#e5e7eb'} weight={800} position={[0, 0, 0.01]} />
          </group>
        </group>
      </group>

      {/* Pegatina de especificaciones en la cara de arriba */}
      <mesh position={[xc, box.y1 + 0.01, zc - D * 0.08]} rotation-x={-Math.PI / 2} material={sticker}>
        <planeGeometry args={[W * 0.78, D * 0.46]} />
      </mesh>

      {/* Abajo: rejilla del ventilador sobre su hueco */}
      <group position={[xc, box.y0 - 0.01, zc]} rotation-x={Math.PI / 2}>
        <mesh material={hole}>
          <circleGeometry args={[fan, 48]} />
        </mesh>
        <mesh position-z={-0.005} material={paint('#1a1b1e', 0.2, 0.5)}>
          <circleGeometry args={[fan * 0.32, 32]} />
        </mesh>
        {look.fanGrille === 'panal' ? (
          <mesh position-z={-0.01} material={grilleMat}>
            <circleGeometry args={[fan + 0.2, 48]} />
          </mesh>
        ) : (
          [0.35, 0.55, 0.75, 0.95].map((r) => (
            <mesh key={r} position-z={-0.01} material={paint(look.grille, 0.8, 0.35)}>
              <ringGeometry args={[fan * r - 0.06, fan * r + 0.06, 48]} />
            </mesh>
          ))
        )}
      </group>

      {/* Trasera: rejilla, toma de red con sus tres patillas, interruptor y tornillos */}
      <mesh position={[xc - 2.5 * k, yc, box.z0 - 0.02]} rotation-y={Math.PI} material={grilleMat}>
        <planeGeometry args={[8 * k, H - 1.2]} />
      </mesh>
      <group position={[box.x1 - 2.8 * k, yc + 1.4 * k, box.z0]}>
        <mesh position-z={-0.15} material={mat.plastic}>
          <boxGeometry args={[2.6, 1.8, 0.3]} />
        </mesh>
        <mesh position-z={-0.31} material={hole}>
          <planeGeometry args={[2, 1.2]} />
        </mesh>
        {[
          [-0.5, -0.15],
          [0.5, -0.15],
          [0, 0.3],
        ].map(([x, y]) => (
          <mesh key={`${x}${y}`} position={[x, y, -0.36]} material={mat.nickel}>
            <boxGeometry args={[0.12, 0.3, 0.1]} />
          </mesh>
        ))}
      </group>
      <group position={[box.x1 - 2.8 * k, yc - 1.6 * k, box.z0]}>
        <mesh position-z={-0.15} material={mat.plastic}>
          <boxGeometry args={[1.4, 1.2, 0.3]} />
        </mesh>
        <mesh position={[0, 0.18, -0.35]} rotation-x={0.25} material={paint('#202226', 0.1, 0.5)}>
          <boxGeometry args={[1, 0.4, 0.1]} />
        </mesh>
      </group>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sy) => (
          <mesh key={`${sx}${sy}`} position={[xc + sx * (W / 2 - 0.7), yc + sy * (H / 2 - 0.7), box.z0 - 0.03]} rotation-x={Math.PI / 2} material={mat.nickel}>
            <cylinderGeometry args={[0.25, 0.25, 0.06, 12]} />
          </mesh>
        )),
      )}

      {/* Frontal: conectores modulares (24 pines, CPU, PCIe y 16 pines) o el pasacables de las no modulares */}
      {psu.modular ? (
        <group>
          <Socket x={box.x0 + 3.6 * k} y={yc + 1.8 * k} z={box.z1} cols={9} rows={2} />
          <Socket x={box.x0 + 8.6 * k} y={yc + 1.8 * k} z={box.z1} cols={4} rows={2} />
          <Socket x={box.x0 + 11.4 * k} y={yc + 1.8 * k} z={box.z1} cols={4} rows={2} />
          {Array.from({ length: pcie }, (_, i) => (
            <Socket key={i} x={box.x0 + (2.2 + i * 2.7) * k} y={yc - 1.2 * k} z={box.z1} cols={4} rows={2} />
          ))}
          {psu.pin16 && <Socket x={box.x0 + (2.2 + pcie * 2.7) * k} y={yc - 1.2 * k} z={box.z1} cols={6} rows={2} pitch={0.3} />}
        </group>
      ) : (
        <group position={[box.x0 + 4, yc, box.z1]}>
          <mesh position-z={0.1} material={mat.rubber}>
            <torusGeometry args={[1.25, 0.22, 12, 32]} />
          </mesh>
          {[-0.5, 0, 0.5].flatMap((dx) =>
            [-0.45, 0.45].map((dy) => (
              <mesh key={`${dx}${dy}`} position={[dx, dy, 0.9]} rotation-x={Math.PI / 2} material={mat.sleeve}>
                <cylinderGeometry args={[0.3, 0.3, 1.8, 12]} />
              </mesh>
            )),
          )}
        </group>
      )}
    </group>
  )
}
