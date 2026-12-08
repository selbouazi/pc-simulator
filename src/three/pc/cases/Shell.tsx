import { useFrame } from '@react-three/fiber'
import { useRef, type ComponentType, type ReactNode } from 'react'
import type { Group, Material, MeshPhysicalMaterial } from 'three'
import type { Vec3 } from '../../../types'
import { glassMaterial, mat, paint } from '../materials'
import { useRig } from '../rigContext'
import { ExpansionSlots, FanGrill, Hole, Perforated, Plate, Rounded, ThumbScrew, UsbA, type HoleSpec } from './chassis'
import { useSidePanel } from './chassisHooks'
import { fadingPerforated, followFade, followGlass, type Pattern } from './chassisMaterials'

/** Cubierta de la fuente de cada modelo. */
export interface ShroudSpec {
  /** Hueco que deja delante para ventiladores o radiador (cm). */
  frontCut: number
  /** Pasacables de la tapa: x desde la bandeja (cm), posición a lo largo (0 detrás, 1 delante), ancho y largo. */
  cutouts?: { x: number; at: number; w: number; l: number; rubber?: boolean }[]
  /** Rejilla sobre la fuente. */
  vent?: Pattern
  /** Ranuras en su lateral. */
  sideVent?: boolean
  /** Pared delantera: con agujeros, lisa o sin pared (abierta hacia las jaulas de discos). */
  frontWall?: Pattern | 'liso' | 'abierta'
  /** Ventana de metacrilato en el lateral para ver la fuente (7000D). */
  psuWindow?: boolean
}

export interface ShellConfig {
  body: Material
  /** Color de la chapa (para las rejillas). */
  bodyColor: string
  inner: Material
  /** Grosor del frontal desmontable: el chasis termina antes. */
  frontDepth: number
  /** Ventana del techo con su dibujo: márgenes laterales, trasero y delantero (franja de conexiones). Lisa si no tiene. */
  top: { side: number; rear: number; front: number; pattern: Pattern | 'liso'; filterFrame?: Material }
  rearVerticalSlots?: number
  /** Pasacables de la bandeja: con goma o huecos sin más. */
  rubberGrommets?: boolean
  shroud: ShroudSpec
  /** Franja de chapa abajo del lateral (el cristal no llega al suelo): alto en cm y, si la lleva, su rejilla. */
  band?: { height: number; pattern?: Pattern }
  /** Cristal propio (tintado) o el templado normal. */
  glass?: MeshPhysicalMaterial
  /** Tornillos del lateral: dos en el canto trasero o uno en cada esquina (paneles de metacrilato). */
  glassScrews?: boolean | 'esquinas'
  /** Lateral derecho de chapa con este dibujo de ventilación en vez de cristal. */
  ventedSide?: Pattern
  /** Lateral izquierdo también ventilado. */
  ventedLeft?: Pattern
  /** La fuente se ve por detrás (en las pequeñas va delante y solo asoma un enchufe). Por defecto, si toca la trasera. */
  rearPsu?: boolean
  /** Si la fuente va delante: dónde asoma el enchufe del alargador en la trasera. */
  inlet?: 'arriba' | 'abajo'
  /** Pata del modelo (se pone en las cuatro esquinas). */
  Foot: ComponentType<{ x: number; z: number; height: number }>
  children?: ReactNode
}

/**
 * Chasis de una torre de chapa con todos sus detalles, configurable por modelo: base, techo con su ventana,
 * lateral izquierdo, trasera recortada (ventilador, panel trasero, ranuras de expansión, fuente),
 * bandeja de la placa con sus pasacables, cubierta de la fuente y lateral de cristal.
 */
export function Shell(config: ShellConfig) {
  const rig = useRig()
  const { w, h, d, feet: Y0 } = rig.case
  const { body, inner, frontDepth: FD } = config
  const X0 = -w / 2
  const X1 = w / 2
  const Z0 = -d / 2
  const ZF = d / 2 - FD
  const H = h - Y0
  const zc = (Z0 + ZF) / 2
  const L = ZF - Z0
  const shroudY = rig.shroudY
  const side = useSidePanel(X1 - 0.25)
  const left = useRef<Group>(null)
  const ownGlass = config.glass

  const vented = config.ventedSide ? fadingPerforated(config.ventedSide, L - 3, H - 3, config.bodyColor) : null
  const ventedFrame = config.ventedSide ? body : null

  useFrame(({ camera }) => {
    // Si la cámara mira desde fuera del lateral izquierdo (la fuente de las cajas de doble cámara), ese lateral no se dibuja.
    if (left.current) left.current.visible = camera.position.x > left.current.matrixWorld.elements[12] + X0
    if (ownGlass) followGlass(ownGlass)
    if (vented) followFade(vented)
  })

  // ---- techo: chapa con una ventana para la rejilla
  const t = config.top
  const winW = w - 2 * t.side
  const winL = L - t.rear - t.front
  const winZ = Z0 + t.rear + winL / 2

  // ---- trasera
  const rearFan = rig.fans.find((fan) => fan.slot === 'trasera')
  const fanPos: Vec3 = rearFan ? rearFan.position : [rig.boardX + 8.7, h - 10, Z0]
  const fanSize = rearFan ? rearFan.size : 12
  const ioY = rig.bp(0, rig.board.v1)[1] - 8.2
  const ioX = rig.boardX + 2.2
  const ex = rig.expansion
  const exTop = ex.y[0] ?? h / 2
  const exBottom = ex.y[ex.y.length - 1] ?? h / 2
  const vertical = config.rearVerticalSlots ?? 0
  const exW = 13.4 + vertical * 2.03
  const exCx = ex.x + (vertical * 2.03) / 2
  const psu = rig.psu
  const rearPsu = config.rearPsu ?? psu.z0 <= Z0 + 1.5
  const inlet = config.inlet ?? ((psu.y0 + psu.y1) / 2 > h / 2 ? 'arriba' : 'abajo')
  const rearHoles: HoleSpec[] = [
    { x: fanPos[0], y: fanPos[1] - (Y0 + H / 2), radius: fanSize * 0.48 },
    { x: ioX, y: ioY - (Y0 + H / 2), w: 4.6, h: 16.2, r: 0.1 },
    { x: exCx, y: (exTop + exBottom) / 2 - (Y0 + H / 2), w: exW, h: exTop - exBottom + 2.4, r: 0.1 },
    ...(rearPsu ? [{ x: (psu.x0 + psu.x1) / 2, y: (psu.y0 + psu.y1) / 2 - (Y0 + H / 2), w: psu.x1 - psu.x0 + 0.2, h: psu.y1 - psu.y0 + 0.2, r: 0.1 }] : []),
  ]

  // ---- bandeja de la placa: pasacables junto al canto delantero y encima de la placa
  const boardFront = rig.bp(rig.board.u1, 0)[2]
  const boardTop = rig.bp(0, rig.board.v1)[1]
  const boardBottom = rig.bp(0, rig.board.v0)[1]
  const cutZ = Math.min(boardFront + 2, ZF - 2)
  const trayHoles: { z: number; y: number; w: number; h: number }[] = [
    { z: cutZ, y: boardTop - 4, w: 2.4, h: 5.5 },
    { z: cutZ, y: (boardTop + boardBottom) / 2, w: 2.4, h: 5.5 },
    { z: cutZ, y: boardBottom + 3, w: 2.4, h: 5.5 },
    { z: Z0 + 6, y: h - 1.15, w: 6.5, h: 1.2 },
  ]
  const trayX = rig.boardX - 0.45

  // ---- cubierta de la fuente
  const sh = config.shroud
  const shroudEnd = ZF - sh.frontCut
  const shroudL = shroudEnd - (Z0 + 0.15)
  const shroudZ = (Z0 + 0.15 + shroudEnd) / 2
  const cutouts = sh.cutouts ?? [{ x: 3.6, at: 0.3, w: 5, l: 2.2 }]
  const cutZ0 = (at: number) => Z0 + 0.15 + at * shroudL
  const frontWall = sh.frontWall ?? 'redondos'

  // ---- lateral: el cristal puede empezar por encima de una franja de chapa
  const band = config.band?.height ?? 0
  const glassH = H - band - 0.3
  const glassY = band / 2

  return (
    <group>
      {/* Patas */}
      {[
        [X0 + 2.6, Z0 + 4.5],
        [X1 - 2.6, Z0 + 4.5],
        [X0 + 2.6, ZF - 4],
        [X1 - 2.6, ZF - 4],
      ].map(([x, z]) => (
        <config.Foot key={`${x}${z}`} x={x} z={z} height={Y0} />
      ))}

      {/* Base y lateral izquierdo */}
      <mesh position={[0, Y0 + 0.05, zc]} material={body} receiveShadow>
        <boxGeometry args={[w, 0.1, L]} />
      </mesh>
      <group ref={left}>
      {config.ventedLeft ? (
        <group>
          <Plate size={[L, H]} holes={[{ x: 0, y: 0, w: L - 3, h: H - 3, r: 0.6 }]} thickness={0.12} material={body} position={[X0 + 0.06, Y0 + H / 2, zc]} rotation={[0, -Math.PI / 2, 0]} />
          <Perforated size={[L - 3, H - 3]} kind={config.ventedLeft} color={config.bodyColor} position={[X0 + 0.04, Y0 + H / 2, zc]} rotation={[0, -Math.PI / 2, 0]} />
        </group>
      ) : (
        <Rounded args={[0.12, H, L]} radius={0.05} position={[X0 + 0.06, Y0 + H / 2, zc]} material={body} />
      )}
      </group>

      {/* Techo: chapa con ventana, rejilla y filtro magnético */}
      <Plate size={[w, L]} holes={t.pattern === 'liso' ? [] : [{ x: 0, y: -(winZ - zc), w: winW, h: winL, r: 0.6 }]} thickness={0.1} material={body} position={[0, h - 0.05, zc]} rotation={[-Math.PI / 2, 0, 0]} />
      {t.pattern !== 'liso' && <Perforated size={[winW, winL]} kind={t.pattern} color={config.bodyColor} position={[0, h - 0.08, winZ]} rotation={[-Math.PI / 2, 0, 0]} />}
      {t.filterFrame && (
        <group>
          <Perforated size={[winW + 0.4, winL + 0.4]} kind="fina" color="#0b0c0e" position={[0, h + 0.1, winZ]} rotation={[-Math.PI / 2, 0, 0]} metalness={0.2} />
          {[
            [0, winZ - winL / 2 - 0.1, winW + 0.8, 0.45],
            [0, winZ + winL / 2 + 0.1, winW + 0.8, 0.45],
            [-winW / 2 - 0.1, winZ, 0.45, winL + 0.8],
            [winW / 2 + 0.1, winZ, 0.45, winL + 0.8],
          ].map(([x, z, sx, sz]) => (
            <Rounded key={`${x}${z}`} args={[sx, 0.18, sz]} radius={0.08} position={[x, h + 0.09, z]} material={t.filterFrame as Material} cast={false} />
          ))}
        </group>
      )}

      {/* Trasera recortada */}
      <Plate size={[w, H]} holes={rearHoles} thickness={0.1} corner={0.1} material={body} position={[0, Y0 + H / 2, Z0 + 0.05]} />
      <FanGrill size={fanSize} color={config.bodyColor} position={[fanPos[0], fanPos[1], Z0 + 0.02]} rotation={[0, Math.PI, 0]} />
      {/* Escudo del panel trasero de la placa con sus conectores */}
      <mesh position={[ioX, ioY, Z0 + 0.12]} material={mat.brushed}>
        <boxGeometry args={[4.4, 16, 0.05]} />
      </mesh>
      {[-6, -4.4, -2.8, -1.2, 0.4, 2, 3.6].map((dy, i) => (
        <UsbA key={dy} position={[ioX + (i % 2 ? 0.8 : -0.8), ioY + dy, Z0 + 0.08]} rotation={[0, Math.PI, Math.PI / 2]} tongue={i < 3 ? '#1e3a8a' : '#b91c1c'} />
      ))}
      <Hole size={[1.5, 1.4]} position={[ioX, ioY + 5.6, Z0 + 0.08]} rotation={[0, Math.PI, 0]} />
      {!rearPsu && (
        // Toma de red: un alargador lleva la corriente a la fuente, que va delante.
        <group position={[X1 - 3.5, inlet === 'arriba' ? h - 2.6 : Y0 + 2.6, Z0 - 0.1]}>
          <Rounded args={[2.8, 2, 0.3]} radius={0.15} material={mat.plastic} />
          <mesh position-z={-0.16} rotation-y={Math.PI} material={paint('#050506', 0, 1)}>
            <planeGeometry args={[2, 1.2]} />
          </mesh>
        </group>
      )}
      <ExpansionSlots x={ex.x} yTop={exTop} z={Z0} count={ex.y.length} vertical={vertical} body={body} />
      {[Y0 + H * 0.18, Y0 + H * 0.82].flatMap((y) => [
        <ThumbScrew key={`l${y}`} position={[X0 + 0.7, y, Z0]} rotation={[-Math.PI / 2, 0, 0]} />,
        <ThumbScrew key={`r${y}`} position={[X1 - 0.7, y, Z0]} rotation={[-Math.PI / 2, 0, 0]} />,
      ])}

      {/* Bandeja de la placa con pasacables */}
      <Plate
        size={[L - 0.4, H - 0.4]}
        holes={trayHoles.map((hole) => ({ x: -(hole.z - zc), y: hole.y - (Y0 + H / 2), w: hole.w, h: hole.h, r: 0.5 }))}
        thickness={0.1}
        material={inner}
        position={[trayX, Y0 + H / 2, zc]}
        rotation={[0, Math.PI / 2, 0]}
      />
      {config.rubberGrommets &&
        trayHoles.map((hole) => (
          <Hole key={`${hole.z}${hole.y}`} size={[hole.w, hole.h]} position={[trayX + 0.06, hole.y, hole.z]} rotation={[0, Math.PI / 2, 0]} rubber />
        ))}

      {/* Cubierta de la fuente: deja un hueco delante para ventiladores o radiador */}
      {shroudY !== null && (
        <group>
          <Plate
            size={[w - 0.3, shroudL]}
            holes={cutouts.map((c) => ({ x: X0 + c.x - 0.05, y: -(cutZ0(c.at) - shroudZ), w: c.w, h: c.l, r: Math.min(0.6, c.l / 2 - 0.05) }))}
            thickness={0.12}
            material={body}
            position={[0.05, shroudY, shroudZ]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
          {cutouts
            .filter((c) => c.rubber)
            .map((c) => (
              <Hole key={`${c.x}${c.at}`} size={[c.w, c.l]} position={[X0 + c.x, shroudY + 0.07, cutZ0(c.at)]} rotation={[-Math.PI / 2, 0, 0]} rubber />
            ))}
          {sh.vent && <Perforated size={[w * 0.5, Math.min(10, shroudL * 0.3)]} kind={sh.vent} color="#050506" position={[(psu.x0 + psu.x1) / 2, shroudY + 0.07, Z0 + 1 + Math.min(10, shroudL * 0.3) / 2]} rotation={[-Math.PI / 2, 0, 0]} />}
          <mesh position={[X1 - 0.6, (Y0 + shroudY) / 2, shroudZ]} material={body} castShadow receiveShadow>
            <boxGeometry args={[0.12, shroudY - Y0, shroudL]} />
          </mesh>
          {sh.sideVent && <Perforated size={[8, (shroudY - Y0) * 0.55]} kind="ranuras" color="#050506" position={[X1 - 0.53, (Y0 + shroudY) / 2, shroudEnd - 6]} rotation={[0, Math.PI / 2, 0]} />}
          {sh.psuWindow && (
            <mesh position={[X1 - 0.52, (Y0 + shroudY) / 2 + 0.2, Z0 + 1 + (psu.z1 - psu.z0) / 2]} rotation-y={Math.PI / 2}>
              <planeGeometry args={[psu.z1 - psu.z0 - 1, (shroudY - Y0) * 0.6]} />
              <meshStandardMaterial color="#0a0b0d" transparent opacity={0.35} roughness={0.05} metalness={0.2} />
            </mesh>
          )}
          {frontWall !== 'abierta' && (
            <mesh position={[0.05, (Y0 + shroudY) / 2, shroudEnd]} material={body}>
              <boxGeometry args={[w - 0.3, shroudY - Y0, 0.12]} />
            </mesh>
          )}
          {frontWall !== 'abierta' && frontWall !== 'liso' && (
            <Perforated size={[w - 4, (shroudY - Y0) * 0.6]} kind={frontWall} color="#050506" position={[0.05, (Y0 + shroudY) / 2, shroudEnd + 0.07]} />
          )}
        </group>
      )}

      {/* Lateral: cristal templado con serigrafía en el borde, o chapa ventilada */}
      <group ref={side} position={[X1 - 0.25, Y0 + H / 2, zc]}>
        {vented && ventedFrame ? (
          <group>
            <Plate size={[L - 0.3, H - 0.3]} holes={[{ x: 0, y: 0, w: L - 3, h: H - 3, r: 0.6 }]} thickness={0.12} material={ventedFrame} rotation={[0, Math.PI / 2, 0]} />
            <mesh rotation-y={Math.PI / 2} material={vented}>
              <planeGeometry args={[L - 3, H - 3]} />
            </mesh>
          </group>
        ) : (
          <group>
            <mesh position-y={glassY} material={ownGlass ?? glassMaterial} renderOrder={10}>
              <boxGeometry args={[0.4, glassH, L - 0.3]} />
            </mesh>
            {[
              [glassY + glassH / 2 - 0.95, 0, 1.6, L - 0.3],
              [glassY - glassH / 2 + 0.95, 0, 1.6, L - 0.3],
              [glassY, L / 2 - 0.95, glassH, 1.6],
              [glassY, -L / 2 + 0.95, glassH, 1.6],
            ].map(([y, z, sy, sz]) => (
              <mesh key={`${y}${z}`} position={[0.21, y, z]} material={paint('#050506', 0.2, 0.3)}>
                <boxGeometry args={[0.02, sy, sz]} />
              </mesh>
            ))}
          </group>
        )}
        {band > 0 && (
          <group position-y={-H / 2 + band / 2}>
            {config.band?.pattern ? (
              <group>
                <Plate size={[L - 0.3, band - 0.2]} holes={[{ x: 0, y: 0, w: L - 2.4, h: band - 1.6, r: 0.3 }]} thickness={0.12} material={body} rotation={[0, Math.PI / 2, 0]} />
                <Perforated size={[L - 2.4, band - 1.6]} kind={config.band.pattern} color={config.bodyColor} position-x={-0.02} rotation={[0, Math.PI / 2, 0]} />
              </group>
            ) : (
              <Rounded args={[0.14, band - 0.2, L - 0.3]} radius={0.05} material={body} />
            )}
          </group>
        )}
        {config.glassScrews === 'esquinas'
          ? [
              [glassY + glassH / 2 - 1, L / 2 - 1],
              [glassY + glassH / 2 - 1, -L / 2 + 1],
              [glassY - glassH / 2 + 1, L / 2 - 1],
              [glassY - glassH / 2 + 1, -L / 2 + 1],
            ].map(([y, z]) => <ThumbScrew key={`${y}${z}`} position={[0.22, y, z]} rotation={[0, 0, -Math.PI / 2]} />)
          : config.glassScrews && [glassY - glassH * 0.3, glassY + glassH * 0.3].map((y) => <ThumbScrew key={y} position={[0.22, y, -L / 2 + 0.95]} rotation={[0, 0, -Math.PI / 2]} />)}
      </group>

      {config.children}
    </group>
  )
}
