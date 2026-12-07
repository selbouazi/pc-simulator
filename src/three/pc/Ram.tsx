import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { mat, paint } from './materials'
import { BoardBox } from './primitives'
import { RAM_BOTTOM as BOTTOM } from './rig'
import { useRig } from './rigContext'
import { createLabel } from './textures'

const LENGTH = 13.3

/** Módulos del kit elegido: cuántos, en qué ranuras, su altura y su disipador (o los chips a la vista si no tiene). */
export function Ram() {
  const rig = useRig()
  const { bp, ram: layout, board, parts } = rig
  const ram = parts.ram
  const label = useMemo(
    () =>
      new MeshStandardMaterial({
        map: createLabel([`${ram.type} · ${ram.capacity / ram.modules} GB`, `${ram.speed} MT/s · CL${ram.cl}`, ram.profile === 'JEDEC' ? 'JEDEC' : ram.profile], {
          bg: rig.looks.ram.bare ? '#e8eaed' : rig.looks.ram.spreader,
          fg: rig.looks.ram.bare ? '#1b1d20' : '#e8ebee',
          accent: rig.looks.ram.accent,
          width: 640,
          height: 128,
        }),
        metalness: 0.3,
        roughness: 0.5,
      }),
    [ram, rig.looks.ram],
  )
  const look = rig.looks.ram
  const top = BOTTOM + layout.height
  const v0 = board.ramV - LENGTH / 2
  const v1 = board.ramV + LENGTH / 2
  const spreader = paint(look.spreader, 0.75, 0.32)
  const accent = paint(look.accent, 0.5, 0.4)
  const chips = Array.from({ length: 8 }, (_, i) => v0 + 1 + i * ((LENGTH - 2) / 7.6))

  return (
    <group>
      {layout.sticks.map((u) => (
        <group key={u}>
          <BoardBox u={[u - 0.05, u + 0.05]} v={[v0, v1]} h={[BOTTOM, look.bare ? top : top - 0.4]} material={mat.pcbGreen} />
          <BoardBox u={[u - 0.055, u + 0.055]} v={[v0 + 0.3, v1 - 0.3]} h={[BOTTOM, BOTTOM + 0.3]} material={mat.gold} cast={false} />
          {look.bare ? (
            // Módulo sin disipador: chips de memoria a la vista en las dos caras y una pegatina.
            [-1, 1].map((side) => (
              <group key={side}>
                {chips.map((v) => (
                  <BoardBox key={v} u={side < 0 ? [u - 0.13, u - 0.05] : [u + 0.05, u + 0.13]} v={[v, v + 1.1]} h={[BOTTOM + 0.6, BOTTOM + 1.6]} material={mat.chip} />
                ))}
                <mesh position={bp(u + side * 0.06, board.ramV, top - 0.6)} rotation={[0, side < 0 ? Math.PI : 0, Math.PI / 2]} material={label}>
                  <planeGeometry args={[LENGTH * 0.45, 0.7]} />
                </mesh>
              </group>
            ))
          ) : (
            <group>
              {/* Disipador a ambos lados */}
              {[-1, 1].map((side) => (
                <BoardBox key={side} u={side < 0 ? [u - 0.17, u - 0.07] : [u + 0.07, u + 0.17]} v={[v0 + 0.15, v1 - 0.15]} h={[BOTTOM + 0.45, top - 0.15]} material={spreader} />
              ))}
              {look.top === 'plano' && <BoardBox u={[u - 0.17, u + 0.17]} v={[v0 + 0.15, v1 - 0.15]} h={[top - 0.15, top]} material={spreader} />}
              {look.top === 'escalon' && (
                <group>
                  <BoardBox u={[u - 0.17, u + 0.17]} v={[v0 + 0.15, v1 - 0.15]} h={[top - 0.15, top]} material={spreader} />
                  <BoardBox u={[u - 0.18, u + 0.18]} v={[board.ramV, v1 - 0.15]} h={[top - 0.5, top + 0.25]} material={accent} />
                </group>
              )}
              {look.top === 'dentado' &&
                // Aletas en forma de dientes en el borde superior (Ripjaws V).
                Array.from({ length: 9 }, (_, i) => {
                  const v = v0 + 0.5 + i * ((LENGTH - 1) / 8.6)
                  return <BoardBox key={i} u={[u - 0.17, u + 0.17]} v={[v, v + 0.8]} h={[top - 0.15, top + (i % 2 ? 0.2 : 0.55)]} material={spreader} />
                })}
              {look.top === 'luz' && (
                <group>
                  {/* Barra de luz difusa arriba y franja oscura en diagonal (Trident Z5 RGB) */}
                  <BoardBox u={[u - 0.17, u + 0.17]} v={[v0 + 0.15, v1 - 0.15]} h={[top - 0.15, top + 0.5]} material={paint(look.light ?? '#a5b4fc', 0, 0, 1.8)} cast={false} />
                  {[-1, 1].map((side) => (
                    <mesh key={side} position={bp(u + side * 0.175, board.ramV - 1.2, BOTTOM + layout.height * 0.55)} rotation-x={0.5} material={accent}>
                      <boxGeometry args={[layout.height * 0.6, 3.2, 0.02]} />
                    </mesh>
                  ))}
                </group>
              )}
              {[-1, 1].map((side) => (
                <mesh key={side} position={bp(u + side * 0.172, board.ramV + (look.top === 'luz' ? 3 : 0), BOTTOM + Math.min(2.1, layout.height * 0.5))} rotation={[0, side < 0 ? Math.PI : 0, Math.PI / 2]} material={label}>
                  <planeGeometry args={[LENGTH * (look.top === 'luz' ? 0.32 : 0.62), Math.min(1.25, layout.height * 0.35)]} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      ))}
    </group>
  )
}
