import { useFrame, useThree } from '@react-three/fiber'
import { easing } from 'maath'
import { useEffect, useMemo, useRef } from 'react'
import { PerspectiveCamera, Vector3 } from 'three'
import { scenes } from '../data/scenes'
import { useAppStore } from '../store/useAppStore'
import { sampleShot, sceneAt, type ShotSample } from '../timeline/timeline'
import { simClock, speedFactor } from './simClock'

/** Cuánto se deja girar la cámara al arrastrar, en radianes (unos 10° y 6°). */
const MAX_YAW = 0.18
const MAX_PITCH = 0.1
/** En la portada se puede dar la vuelta entera a la torre para verla por fuera. */
const OUTSIDE_PITCH = 0.45

const UP = new Vector3(0, 1, 0)

/**
 * Mueve la cámara según la línea de tiempo global: plano fijo de cada escena
 * y transición suave hacia la siguiente. También avanza el reloj de la simulación.
 */
export function CameraRig({ reducedMotion }: { reducedMotion: boolean }) {
  const gl = useThree((state) => state.gl)
  const shots = useMemo(() => scenes.map((scene) => scene.camera), [])
  const sample = useRef<ShotSample>({ position: [0, 0, 0], target: [0, 0, 0], fov: 35, transition: 0 })
  const look = useRef(new Vector3())
  const desired = useRef(new Vector3())
  const offset = useRef(new Vector3())
  const right = useRef(new Vector3())
  const drag = useRef({ active: false, x: 0, y: 0, yaw: 0, pitch: 0, outside: true })
  const smoothLook = useRef(new Vector3())
  const initialised = useRef(false)

  useEffect(() => {
    const el = gl.domElement
    const down = (event: PointerEvent) => {
      drag.current.active = true
      drag.current.x = event.clientX
      drag.current.y = event.clientY
      el.setPointerCapture(event.pointerId)
    }
    const move = (event: PointerEvent) => {
      const d = drag.current
      if (!d.active) return
      const yaw = d.yaw - (event.clientX - d.x) * (d.outside ? 0.008 : 0.004)
      const maxPitch = d.outside ? OUTSIDE_PITCH : MAX_PITCH
      d.yaw = d.outside ? yaw : Math.max(-MAX_YAW, Math.min(MAX_YAW, yaw))
      d.pitch = Math.max(-maxPitch, Math.min(maxPitch, d.pitch + (event.clientY - d.y) * 0.003))
      d.x = event.clientX
      d.y = event.clientY
    }
    const up = (event: PointerEvent) => {
      drag.current.active = false
      if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId)
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  }, [gl])

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    const { progress, paused, speed } = useAppStore.getState()
    if (!paused) simClock.time += delta * speedFactor[speed]

    const shot = sampleShot(progress, shots, sample.current, reducedMotion)

    // Al soltar, la cámara vuelve sola al plano de la escena; en la portada se queda donde la dejes.
    const d = drag.current
    const outside = sceneAt(progress, shots.length) === 0
    if (d.outside && !outside) d.yaw = Math.atan2(Math.sin(d.yaw), Math.cos(d.yaw))
    d.outside = outside
    if (!d.active && !outside) {
      easing.damp(d, 'yaw', 0, 0.35, delta)
      easing.damp(d, 'pitch', 0, 0.35, delta)
    }

    // Posición deseada: el plano de la escena, girado unos grados alrededor del objetivo.
    offset.current.set(...shot.position).sub(look.current.set(...shot.target))
    offset.current.applyAxisAngle(UP, d.yaw)
    right.current.crossVectors(offset.current, UP).normalize()
    offset.current.applyAxisAngle(right.current, d.pitch)
    desired.current.copy(look.current).add(offset.current)

    const cam = state.camera as PerspectiveCamera
    if (reducedMotion || !initialised.current) {
      cam.position.copy(desired.current)
      smoothLook.current.copy(look.current)
      cam.fov = shot.fov
      initialised.current = true
    } else {
      easing.damp3(cam.position, desired.current, 0.22, delta)
      easing.damp3(smoothLook.current, look.current, 0.22, delta)
      easing.damp(cam, 'fov', shot.fov, 0.22, delta)
    }
    cam.lookAt(smoothLook.current)
    cam.updateProjectionMatrix()
  })

  return null
}
