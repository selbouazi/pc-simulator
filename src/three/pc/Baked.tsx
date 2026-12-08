import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { BufferAttribute, Matrix4, Mesh, type BufferGeometry, type Group, type InstancedMesh, type Material } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const KEEP = ['position', 'normal', 'uv']

/** Deja la geometría lista para fundirla con otras: sin índices, sin grupos y con los mismos atributos. */
function normalise(geometry: BufferGeometry, matrix: Matrix4) {
  const g = (geometry.index ? geometry.toNonIndexed() : geometry.clone()).applyMatrix4(matrix)
  g.clearGroups()
  for (const name of Object.keys(g.attributes)) if (!KEEP.includes(name)) g.deleteAttribute(name)
  if (!g.attributes.uv) g.setAttribute('uv', new BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
  if (!g.attributes.normal) g.computeVertexNormals()
  return g
}

/**
 * Funde las piezas fijas que contiene en una sola malla por material: cientos de cajitas
 * (ranuras, conectores, pines…) pasan a dibujarse en unas pocas llamadas. Las piezas repetidas
 * con instancias y las que se mueven se quedan como están.
 * Hay que darle una `key` que cambie con lo que dibuja, para que vuelva a fundirlo.
 */
export function Baked({ children }: { children: ReactNode }) {
  const source = useRef<Group>(null)
  const target = useRef<Group>(null)

  useLayoutEffect(() => {
    const src = source.current
    const dst = target.current
    if (!src || !dst) return
    src.updateMatrixWorld(true)
    const inverse = src.matrixWorld.clone().invert()
    const groups = new Map<Material, { geometries: BufferGeometry[]; cast: boolean }>()
    const hidden: Mesh[] = []
    src.traverse((object) => {
      const mesh = object as Mesh
      if (!mesh.isMesh || (mesh as InstancedMesh).isInstancedMesh || Array.isArray(mesh.material) || !mesh.visible) return
      const entry = groups.get(mesh.material) ?? { geometries: [], cast: false }
      entry.geometries.push(normalise(mesh.geometry, new Matrix4().multiplyMatrices(inverse, mesh.matrixWorld)))
      entry.cast ||= mesh.castShadow
      groups.set(mesh.material, entry)
      hidden.push(mesh)
    })
    const merged: Mesh[] = []
    for (const [material, { geometries, cast }] of groups) {
      const geometry = mergeGeometries(geometries)
      geometries.forEach((g) => g.dispose())
      if (!geometry) continue
      const mesh = new Mesh(geometry, material)
      mesh.castShadow = cast
      mesh.receiveShadow = true
      merged.push(mesh)
    }
    // Solo se esconden las piezas que han quedado fundidas.
    hidden.forEach((mesh) => (mesh.visible = false))
    merged.forEach((mesh) => dst.add(mesh))
    return () => {
      merged.forEach((mesh) => {
        dst.remove(mesh)
        mesh.geometry.dispose()
      })
      hidden.forEach((mesh) => (mesh.visible = true))
    }
  }, [])

  return (
    <group>
      <group ref={source}>{children}</group>
      <group ref={target} />
    </group>
  )
}
