import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import { useRef } from 'react'
import type { Group } from 'three'
import { useReducedMotion } from '../../../hooks/useReducedMotion'
import { useAppStore } from '../../../store/useAppStore'
import { glassState, phaseAt } from '../choreography'
import { glassMaterial } from '../materials'

/**
 * Lateral que se quita en el despiece: se desvanece y se desliza hacia fuera según la escena.
 * Devuelve la referencia del grupo del lateral; restX es su posición en reposo.
 * La opacidad vive en glassMaterial: los cristales propios de cada caja la copian en cada fotograma.
 */
export function useSidePanel(restX: number) {
  const ref = useRef<Group>(null)
  const reducedMotion = useReducedMotion()
  useFrame((_, delta) => {
    const phase = phaseAt(useAppStore.getState().progress, reducedMotion)
    const { opacity, slide } = glassState(phase)
    if (reducedMotion) glassMaterial.opacity = opacity
    else easing.damp(glassMaterial, 'opacity', opacity, 0.12, delta)
    if (ref.current) {
      ref.current.visible = glassMaterial.opacity > 0.01
      ref.current.position.x = restX + slide
    }
  })
  return ref
}
