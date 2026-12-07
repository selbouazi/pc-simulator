import { useMemo } from 'react'
import { BufferAttribute, BufferGeometry } from 'three'
import { paint } from '../materials'
import { useRig } from '../rigContext'
import { DriveCage, IoRow, LightStrip, Logo, Plate, Rounded } from './chassis'
import { perforatedMaterial } from './chassisMaterials'
import { LongFoot } from './feet'
import { Shell } from './Shell'

const FRONT = 2

/** Malla en forma de pirámide muy plana con la cumbre desplazada: las facetas en diagonal del Meshify. */
function facetGeometry(w: number, h: number, depth: number) {
  const apex = [w * 0.14, h * 0.12, depth]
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
      uvs.push(p[0] / w + 0.5, p[1] / h + 0.5)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  g.computeVertexNormals()
  return g
}

/**
 * Fractal Meshify 2 Compact: frontal de malla facetada en diagonal dentro de un marco negro biselado,
 * conexiones arriba delante (encendido con su tira de luz blanca, USB-C, 2 × USB-A y jacks), techo con filtro de malla fina,
 * cristal tintado sujeto sin tornillos, ventilación en la cubierta de la fuente y tres Dynamic X2 de serie
 * (dos de 140 mm delante y uno de 120 mm detrás). Ni una luz RGB. El logo de Fractal, abajo a la izquierda
 * del frontal, hace de asa para abrirlo. Por dentro: pasacables con goma, cubierta con dos tapas de plástico
 * delante (se quitan para meter un radiador grueso) y la jaula de dos discos debajo.
 */
export function FractalMeshify() {
  const rig = useRig()
  const look = rig.looks.pcCase
  const { w, h, d, feet: Y0 } = rig.case
  const H = h - Y0
  const ZF = d / 2 - FRONT
  const body = paint(look.body, 0.5, 0.48)
  const frame = paint('#0d0e10', 0.3, 0.55)
  const meshW = w - 2.4
  const meshH = H - 3.4
  const facets = useMemo(() => facetGeometry(meshW, meshH, 1.4), [meshW, meshH])
  const meshMaterial = perforatedMaterial('hexagonos', meshW, meshH, look.frontColor)

  return (
    <Shell
      body={body}
      bodyColor={look.body}
      inner={paint('#101113', 0.45, 0.55)}
      frontDepth={FRONT}
      top={{ side: 1.6, rear: 1.5, front: 5, pattern: 'fina', filterFrame: paint('#0b0c0e', 0.1, 0.6) }}
      rubberGrommets
      shroud={{ frontCut: 12, vent: 'redondos', sideVent: true, frontWall: 'liso', cutouts: [{ x: 3.2, at: 0.2, w: 4, l: 2.4, rubber: true }] }}
      Foot={LongFoot}
    >
      <group position={[0, Y0 + H / 2, ZF]}>
        {/* Marco de plástico con los cantos biselados */}
        <Plate size={[w, H]} holes={[{ x: 0, y: 0.3, w: meshW, h: meshH, r: 0.2 }]} thickness={0.3} corner={0.5} material={frame} position={[0, 0, 0.5]} />
        {[-1, 1].map((s) => (
          <Rounded key={s} args={[0.6, H, FRONT]} radius={0.25} position={[(s * (w - 0.6)) / 2, 0, FRONT / 2]} material={frame} />
        ))}
        <Rounded args={[w, 1.4, FRONT]} radius={0.25} position={[0, H / 2 - 0.7, FRONT / 2]} material={frame} />
        <Rounded args={[w, 2, FRONT]} radius={0.25} position={[0, -H / 2 + 1, FRONT / 2]} material={frame} />
        <mesh geometry={facets} material={meshMaterial} position={[0, 0.3, 0.45]} />
        <Logo text="FRACTAL" width={3} spacing={0.16} weight={700} color="#e5e7eb" position={[-w / 2 + 2.6, -H / 2 + 1, FRONT + 0.02]} />
        {/* Filtro de nailon detrás de la malla */}
        <mesh position={[0, 0.3, 0.2]} material={perforatedMaterial('fina', meshW, meshH, '#07080a', 0.1)}>
          <planeGeometry args={[meshW, meshH]} />
        </mesh>
      </group>

      <IoRow
        position={[0, h, ZF - 2.6]}
        plate={{ size: [w - 4, 2.2], material: paint('#0b0c0d', 0.3, 0.5) }}
        items={[
          { kind: 'encendido', x: -6.4, radius: 0.65, color: '#151618', led: '#ffffff' },
          { kind: 'usbc', x: -3.6 },
          { kind: 'usba', x: -1.2, tongue: '#111111' },
          { kind: 'usba', x: 1.2, tongue: '#111111' },
          { kind: 'jack', x: 3.6 },
          { kind: 'jack', x: 5.2 },
        ]}
      />
      {/* Dos tapas de plástico en la parte delantera de la cubierta */}
      {[0, 1].map((i) => (
        <Rounded key={i} args={[w * 0.4, 0.25, 7]} radius={0.1} position={[i ? w * 0.22 : -w * 0.2, (rig.shroudY ?? 10) + 0.18, ZF - 12 - 4]} material={paint('#0b0c0d', 0.1, 0.65)} />
      ))}
      <DriveCage position={[1, Y0 + 0.1, ZF - 9]} trays={2} material={paint('#101113', 0.45, 0.55)} />
      {/* La única luz de la caja: una tira blanca fina junto al encendido */}
      <LightStrip size={[2.4, 0.05, 0.12]} color="#ffffff" position={[-6.4, h + 0.05, ZF - 1.2]} />
    </Shell>
  )
}
