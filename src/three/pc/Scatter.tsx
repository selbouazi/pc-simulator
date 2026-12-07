import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Object3D, type InstancedMesh, type Material } from 'three'
import type { Vec3 } from '../../types'

export interface ScatterItem {
  position: Vec3
  scale?: Vec3
  rotation?: Vec3
}

const dummy = new Object3D()

/**
 * Muchas copias de la misma pieza pequeña (condensadores, resistencias, aletas…)
 * en una sola llamada de dibujo.
 */
export function Scatter({ items, material, children, cast = false }: { items: ScatterItem[]; material: Material; children: ReactNode; cast?: boolean }) {
  const ref = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    items.forEach((item, i) => {
      dummy.position.set(...item.position)
      dummy.rotation.set(...(item.rotation ?? [0, 0, 0]))
      dummy.scale.set(...(item.scale ?? [1, 1, 1]))
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [items])

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} material={material} castShadow={cast} receiveShadow>
      {children}
    </instancedMesh>
  )
}
