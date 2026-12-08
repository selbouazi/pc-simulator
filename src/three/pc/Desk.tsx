import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { BoxGeometry, CanvasTexture, Color, Group, InstancedMesh, MeshBasicMaterial, Object3D, SRGBColorSpace } from 'three'
import { FAULT_DEMOS, buildFaults, faultInScene, type FaultKind } from '../../data/faults'
import { scenes } from '../../data/scenes'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useAppStore } from '../../store/useAppStore'
import { simClock } from '../simClock'
import { POST_CHECKS, postClock, postScreenOn } from './bootSequence'
import { Rounded } from './cases/chassis'
import { LAYERS, PROGRAM_STEPS, WINDOW_AT, activeLayer, programClock } from './programSequence'
import { phaseAt } from './choreography'
import { paint } from './materials'
import { useRig } from './rigContext'

/**
 * Monitor, teclado y ratón junto a la torre. Aparecen cuando el recorrido empieza a explicar cómo funciona
 * cada cosa (desde la escena de la energía) y la pantalla enseña lo que está pasando en cada escena.
 */
const FIRST_SCENE = scenes.findIndex((scene) => scene.id === 'energia')

/** Separación entre el frontal de la caja y el centro del escritorio (cm, en z). */
export const DESK_GAP = 38

const SCREEN = { w: 53, h: 29.8 }
const TEX = { w: 1024, h: 576 }

/** Escenas cuya pantalla cambia con el tiempo y hay que redibujar a menudo. */
const ANIMATED = new Set(['post', 'arranque', 'abrir-programa', 'grafica', 'calor'])

const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1)

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function desktop(ctx: CanvasRenderingContext2D) {
  const g = ctx.createLinearGradient(0, 0, TEX.w, TEX.h)
  g.addColorStop(0, '#0c4a6e')
  g.addColorStop(0.55, '#1e3a8a')
  g.addColorStop(1, '#312e81')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, TEX.w, TEX.h)
  // Ondas suaves del fondo de escritorio
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)'
  ctx.lineWidth = 26
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.moveTo(-40, 380 + i * 60)
    ctx.bezierCurveTo(300, 250 + i * 50, 640, 520 + i * 30, 1080, 300 + i * 70)
    ctx.stroke()
  }
  // Iconos
  const icons: [string, string][] = [
    ['Documentos', '#fbbf24'],
    ['Editor', '#38bdf8'],
    ['Juego', '#f472b6'],
  ]
  ctx.font = '600 15px Arial, Helvetica, sans-serif'
  ctx.textAlign = 'center'
  icons.forEach(([name, color], i) => {
    const y = 30 + i * 96
    ctx.fillStyle = color
    roundRect(ctx, 34, y, 54, 54, 10)
    ctx.fill()
    ctx.fillStyle = '#f8fafc'
    ctx.fillText(name, 61, y + 74)
  })
  // Barra de tareas
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'
  ctx.fillRect(0, TEX.h - 44, TEX.w, 44)
  ctx.fillStyle = '#38bdf8'
  ctx.beginPath()
  ctx.arc(TEX.w / 2 - 90, TEX.h - 22, 12, 0, Math.PI * 2)
  ctx.fill()
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = ['#94a3b8', '#fbbf24', '#38bdf8', '#f472b6'][i]
    roundRect(ctx, TEX.w / 2 - 60 + i * 40, TEX.h - 36, 28, 28, 6)
    ctx.fill()
  }
  ctx.fillStyle = '#e2e8f0'
  ctx.font = '500 16px Arial, Helvetica, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText('12:00', TEX.w - 20, TEX.h - 16)
  ctx.textAlign = 'left'
}

/** Ventana del editor; `grow` de 0 a 1 la abre desde su icono. */
function editorWindow(ctx: CanvasRenderingContext2D, grow: number) {
  if (grow <= 0) return
  const k = 0.2 + 0.8 * grow
  const w = 620 * k
  const h = 380 * k
  const cx = 61 + (TEX.w / 2 - 61) * grow
  const cy = 153 + (TEX.h / 2 - 30 - 153) * grow
  const x = cx - w / 2
  const y = cy - h / 2
  ctx.save()
  ctx.globalAlpha = Math.min(1, grow * 2)
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)'
  ctx.shadowBlur = 30
  ctx.fillStyle = '#f8fafc'
  roundRect(ctx, x, y, w, h, 12 * k)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = '#e2e8f0'
  roundRect(ctx, x, y, w, 40 * k, 12 * k)
  ctx.fill()
  ctx.fillRect(x, y + 28 * k, w, 12 * k)
  ;['#f87171', '#fbbf24', '#4ade80'].forEach((color, i) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x + w - (24 + i * 24) * k, y + 20 * k, 7 * k, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.fillStyle = '#334155'
  ctx.font = `600 ${17 * k}px Arial, Helvetica, sans-serif`
  ctx.fillText('Editor — notas.txt', x + 18 * k, y + 26 * k)
  ctx.fillStyle = '#94a3b8'
  const lines = [0.82, 0.64, 0.9, 0.5, 0.76, 0.58, 0.86]
  lines.forEach((f, i) => {
    roundRect(ctx, x + 28 * k, y + (70 + i * 40) * k, (w - 56 * k) * f, 12 * k, 6 * k)
    ctx.fill()
  })
  ctx.restore()
}

function cursor(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x, y + 30)
  ctx.lineTo(x + 8, y + 23)
  ctx.lineTo(x + 14, y + 36)
  ctx.lineTo(x + 19, y + 34)
  ctx.lineTo(x + 13, y + 21)
  ctx.lineTo(x + 23, y + 21)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}

/** Un fotograma de juego: cielo, sol, montañas y suelo. `reveal` (0–1) lo dibuja de arriba abajo, como la GPU. */
function gameFrame(ctx: CanvasRenderingContext2D, reveal: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, TEX.h)
  sky.addColorStop(0, '#1d4ed8')
  sky.addColorStop(0.55, '#f97316')
  sky.addColorStop(1, '#7c2d12')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, TEX.w, TEX.h)
  ctx.fillStyle = '#fde68a'
  ctx.beginPath()
  ctx.arc(700, 300, 70, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#4c1d95'
  ctx.beginPath()
  ctx.moveTo(0, 380)
  ctx.lineTo(180, 230)
  ctx.lineTo(330, 340)
  ctx.lineTo(520, 190)
  ctx.lineTo(760, 360)
  ctx.lineTo(900, 260)
  ctx.lineTo(TEX.w, 330)
  ctx.lineTo(TEX.w, TEX.h)
  ctx.lineTo(0, TEX.h)
  ctx.fill()
  ctx.fillStyle = '#14532d'
  ctx.fillRect(0, 430, TEX.w, TEX.h - 430)
  ctx.strokeStyle = 'rgba(134, 239, 172, 0.35)'
  ctx.lineWidth = 3
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath()
    ctx.moveTo(TEX.w / 2 + i * 14, 430)
    ctx.lineTo(TEX.w / 2 + i * 150, TEX.h)
    ctx.stroke()
  }
  if (reveal < 1) {
    const y = TEX.h * reveal
    ctx.fillStyle = '#05070a'
    ctx.fillRect(0, y, TEX.w, TEX.h - y)
    ctx.fillStyle = 'rgba(34, 211, 238, 0.9)'
    ctx.fillRect(0, y - 3, TEX.w, 4)
  }
}

/** Pantalla negra con el aviso del propio monitor, que se pasea despacio para no quemar el panel. */
function noSignal(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, TEX.w, TEX.h)
  const w = 380
  const h = 120
  const x = (TEX.w - w) / 2 + Math.sin(time * 0.35) * 220
  const y = (TEX.h - h) / 2 + Math.sin(time * 0.27 + 1) * 150
  ctx.fillStyle = '#1f2937'
  roundRect(ctx, x, y, w, h, 10)
  ctx.fill()
  ctx.strokeStyle = '#64748b'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.fillStyle = '#f1f5f9'
  ctx.font = '700 46px Arial, Helvetica, sans-serif'
  ctx.fillText('Sin señal', x + w / 2, y + 62)
  ctx.fillStyle = '#94a3b8'
  ctx.font = '24px Arial, Helvetica, sans-serif'
  ctx.fillText('HDMI 1', x + w / 2, y + 98)
  ctx.textAlign = 'left'
}

/** Con la fuente corta, el juego aguanta unos segundos y el PC se apaga de golpe; luego vuelve a empezar. */
const BLACKOUT = { cycle: 5.5, on: 3.2 }
const blackedOut = (time: number) => time % BLACKOUT.cycle > BLACKOUT.on

function hud(ctx: CanvasRenderingContext2D, text: string, bad: boolean) {
  ctx.font = '600 28px Consolas, "Courier New", monospace'
  const w = ctx.measureText(text).width + 30
  ctx.fillStyle = bad ? 'rgba(69, 10, 10, 0.8)' : 'rgba(2, 6, 23, 0.7)'
  roundRect(ctx, 16, 16, w, 48, 8)
  ctx.fill()
  ctx.fillStyle = bad ? '#fca5a5' : '#a5f3fc'
  ctx.fillText(text, 31, 49)
}

/** Capas de software, de la aplicación al hardware: se ilumina la que trabaja y hacia dónde va la orden. */
function layers(ctx: CanvasRenderingContext2D, t: number) {
  const active = activeLayer(t)
  if (!active && t > WINDOW_AT + 1.5) return
  const x = TEX.w - 300
  const y0 = 70
  ctx.fillStyle = 'rgba(2, 6, 23, 0.82)'
  roundRect(ctx, x - 20, y0 - 44, 296, 330, 14)
  ctx.fill()
  ctx.fillStyle = '#94a3b8'
  ctx.font = '600 20px Arial, Helvetica, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(t >= PROGRAM_STEPS.cargar[0] ? 'Los datos suben ↑' : 'La orden baja ↓', x, y0 - 12)
  LAYERS.forEach((name, i) => {
    const y = y0 + i * 66
    const on = active?.index === i
    ctx.fillStyle = on ? (active.direction === 'sube' ? '#22d3ee' : '#facc15') : 'rgba(148, 163, 184, 0.18)'
    roundRect(ctx, x, y, 256, 52, 10)
    ctx.fill()
    ctx.fillStyle = on ? '#0f172a' : '#cbd5e1'
    ctx.font = `${on ? 800 : 600} 22px Arial, Helvetica, sans-serif`
    ctx.fillText(name, x + 16, y + 33)
  })
}

function drawScreen(ctx: CanvasRenderingContext2D, id: string, local: number, time: number, fault: FaultKind | null) {
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  if (fault === 'sin-imagen') {
    noSignal(ctx, time)
    return
  }
  if (fault === 'apagon' && blackedOut(time)) {
    // Un destello al cortarse y luego, sin señal.
    if (time % BLACKOUT.cycle < BLACKOUT.on + 0.15) {
      ctx.fillStyle = '#e2e8f0'
      ctx.fillRect(0, TEX.h / 2 - 3, TEX.w, 6)
      return
    }
    noSignal(ctx, time)
    return
  }
  if (id === 'energia') {
    ctx.fillStyle = '#030405'
    ctx.fillRect(0, 0, TEX.w, TEX.h)
    return
  }
  if (id === 'post') {
    // Va al compás de la torre: negro hasta que la CPU ejecuta la BIOS y luego cada pieza da su OK.
    const t = postClock(time)
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, TEX.w, TEX.h)
    if (!postScreenOn(t)) return
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '800 110px Arial, Helvetica, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('UEFI', TEX.w / 2, 150)
    ctx.textAlign = 'left'
    ctx.font = '600 34px Consolas, "Courier New", monospace'
    POST_CHECKS.forEach(([name, at], i) => {
      const previous = i === 0 ? 0 : POST_CHECKS[i - 1][1]
      if (t < previous) return
      const done = t >= at
      ctx.fillStyle = '#cbd5e1'
      ctx.fillText(`${name} `.padEnd(20, '.'), 190, 250 + i * 56)
      ctx.fillStyle = done ? '#4ade80' : time % 0.6 < 0.3 ? '#cbd5e1' : '#000000'
      ctx.fillText(done ? 'OK' : '_', 640, 250 + i * 56)
    })
    ctx.fillStyle = '#64748b'
    ctx.font = '24px Consolas, "Courier New", monospace'
    ctx.fillText('Pulsa SUPR para entrar en la configuración', 190, 530)
    return
  }
  if (id === 'arranque') {
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, TEX.w, TEX.h)
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 14
    ctx.beginPath()
    ctx.arc(TEX.w / 2, 210, 56, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#38bdf8'
    ctx.beginPath()
    ctx.arc(TEX.w / 2, 210, 22, 0, Math.PI * 2)
    ctx.fill()
    // Puntos que giran
    for (let i = 0; i < 6; i++) {
      const a = time * 4 - i * 0.45
      ctx.fillStyle = `rgba(226, 232, 240, ${1 - i * 0.15})`
      ctx.beginPath()
      ctx.arc(TEX.w / 2 + Math.cos(a) * 26, 360 + Math.sin(a) * 26, 5, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#1e293b'
    roundRect(ctx, TEX.w / 2 - 200, 430, 400, 10, 5)
    ctx.fill()
    ctx.fillStyle = '#38bdf8'
    roundRect(ctx, TEX.w / 2 - 200, 430, 400 * (0.15 + 0.85 * clamp01(local / 0.8)), 10, 5)
    ctx.fill()
    ctx.fillStyle = '#94a3b8'
    ctx.font = '600 30px Arial, Helvetica, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('Copiando el sistema del SSD a la RAM…', TEX.w / 2, 485)
    return
  }
  if (id === 'grafica' || id === 'calor') {
    if (fault === 'lento') {
      // Cada fotograma tarda una eternidad en dibujarse.
      gameFrame(ctx, clamp01((time % 6) / 5))
      hud(ctx, '9 FPS', true)
      return
    }
    gameFrame(ctx, id === 'grafica' ? clamp01((time % 2.4) / 1.6) : 1)
    if (fault === 'calor') {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.18)'
      ctx.fillRect(0, 0, TEX.w, TEX.h)
      hud(ctx, '14 FPS · CPU 100 °C', true)
      ctx.fillStyle = 'rgba(69, 10, 10, 0.85)'
      roundRect(ctx, TEX.w / 2 - 330, TEX.h - 110, 660, 56, 10)
      ctx.fill()
      ctx.fillStyle = '#fecaca'
      ctx.font = '600 26px Arial, Helvetica, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('La CPU baja su velocidad: está demasiado caliente', TEX.w / 2, TEX.h - 73)
      ctx.textAlign = 'left'
      return
    }
    hud(ctx, id === 'calor' ? '60 FPS · CPU 78 °C' : '60 FPS', false)
    return
  }
  desktop(ctx)
  if (id === 'abrir-programa') {
    // Al compás de la torre: doble clic en el icono, la orden baja por las capas y la ventana se abre al final.
    const t = programClock(time)
    const grow = clamp01((t - WINDOW_AT) / 0.7)
    if (t < PROGRAM_STEPS.clic[1] || grow === 0) {
      ctx.fillStyle = t < PROGRAM_STEPS.clic[1] && t % 0.3 < 0.15 ? 'rgba(56, 189, 248, 0.6)' : 'rgba(56, 189, 248, 0.3)'
      roundRect(ctx, 24, 116, 74, 92, 10)
      ctx.fill()
    }
    editorWindow(ctx, grow)
    cursor(ctx, 70 + 380 * grow, 150 + 120 * grow)
    layers(ctx, t)
    return
  }
  editorWindow(ctx, 1)
}

/** Redibuja la textura de la pantalla. */
function refreshScreen(material: MeshBasicMaterial, id: string, local: number, time: number, fault: FaultKind | null) {
  const map = material.map as CanvasTexture
  const ctx = (map.image as HTMLCanvasElement).getContext('2d')
  if (!ctx) return
  drawScreen(ctx, id, local, time, fault)
  map.needsUpdate = true
}

/** Las teclas, en filas como un teclado de verdad (x hacia el usuario, z a lo ancho). */
function keyLayout() {
  const keys: { x: number; z: number; w: number }[] = []
  const rows = [15, 14, 13, 12]
  rows.forEach((count, r) => {
    const pitch = 1.9
    const start = ((count - 1) * pitch) / 2
    for (let i = 0; i < count; i++) keys.push({ x: -4.4 + r * 2.0, z: start - i * pitch, w: 1.55 })
  })
  keys.push({ x: 3.7, z: 0, w: 11 })
  for (let i = 0; i < 4; i++) keys.push({ x: 3.7, z: 10.5 - i * 1.9, w: 1.55 })
  for (let i = 0; i < 4; i++) keys.push({ x: 3.7, z: -8 - i * 1.9, w: 1.55 })
  return keys
}

function Keyboard() {
  const keys = useMemo(() => keyLayout(), [])
  const ref = useRef<InstancedMesh>(null)
  const geometry = useMemo(() => new BoxGeometry(1, 0.7, 1), [])
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const o = new Object3D()
    keys.forEach((key, i) => {
      o.position.set(key.x, 1.65, key.z)
      o.scale.set(1.6, 1, key.w)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [keys])
  return (
    <group>
      <Rounded args={[11.5, 1.4, 31]} radius={0.5} position={[-0.3, 0.7, 0]} material={paint('#16181c', 0.3, 0.55)} />
      <instancedMesh ref={ref} args={[geometry, paint('#26292f', 0.15, 0.7), keys.length]} castShadow />
    </group>
  )
}

function Mouse() {
  return (
    <group>
      <mesh scale={[5.6, 3.4, 3.2]} material={paint('#1b1d21', 0.25, 0.45)} castShadow>
        <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* Separación entre los dos botones y la rueda */}
      <mesh position={[-2.6, 3.1, 0]} rotation={[0, 0, 0.35]} material={paint('#0b0c0e', 0.2, 0.6)}>
        <boxGeometry args={[3.4, 0.15, 0.12]} />
      </mesh>
      <mesh position={[-2.3, 3.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={paint('#4b5563', 0.4, 0.5)}>
        <cylinderGeometry args={[0.45, 0.45, 0.4, 16]} />
      </mesh>
    </group>
  )
}

export function Desk() {
  const rig = useRig()
  const reducedMotion = useReducedMotion()
  const group = useRef<Group>(null)
  const led = useRef<MeshBasicMaterial>(null)
  const shown = useRef({ value: 0 })
  const drawn = useRef('')
  const build = useAppStore((state) => state.build)
  const faults = useMemo(() => buildFaults(build), [build])

  const screen = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = TEX.w
    c.height = TEX.h
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 4
    const m = new MeshBasicMaterial({ map: t, color: new Color(0.82, 0.82, 0.82), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })
    return m
  }, [])

  useFrame((_, delta) => {
    const { progress, builderOpen } = useAppStore.getState()
    const phase = phaseAt(progress, reducedMotion)
    const target = !builderOpen && phase.index >= FIRST_SCENE ? 1 : 0
    if (reducedMotion) shown.current.value = target
    else easing.damp(shown.current, 'value', target, 0.25, Math.min(delta, 0.1))
    const s = shown.current.value
    if (group.current) {
      group.current.visible = s > 0.01
      group.current.scale.setScalar(Math.max(s, 0.001))
    }
    if (s <= 0.01) return

    const id = scenes[phase.index].id
    const time = simClock.time
    const demo = FAULT_DEMOS.find((item) => item.id === useAppStore.getState().faultDemo) ?? null
    const fault = faultInScene(id, demo, faults)?.fault.kind ?? null
    const animated = ANIMATED.has(id) || fault !== null
    const key = animated ? `${id}|${fault}|${Math.floor(time * 12)}|${Math.floor(phase.local * 40)}` : id
    if (key !== drawn.current) {
      drawn.current = key
      refreshScreen(screen, id, phase.local, time, fault)
    }
    // En espera (naranja) si está apagado o no le llega señal.
    const standby = id === 'energia' || fault === 'sin-imagen' || (fault === 'apagon' && blackedOut(time))
    if (led.current) led.current.color.set(standby ? '#f59e0b' : '#e2e8f0')
  })

  const z = rig.case.d / 2 + DESK_GAP
  return (
    <group position={[0, 0, z]}>
      <group ref={group}>
        {/* Monitor de 24 pulgadas mirando hacia el cristal de la torre (+X) */}
        <group position={[-6, 0, 0]}>
          <Rounded args={[17, 0.9, 22]} radius={0.4} position={[0, 0.45, 0]} material={paint('#1a1c20', 0.5, 0.4)} />
          <Rounded args={[2.6, 20, 7]} radius={0.6} position={[-2.6, 10.5, 0]} material={paint('#1f2226', 0.5, 0.4)} />
          <Rounded args={[3, 14, 14]} radius={1} position={[-2.1, 26, 0]} material={paint('#1a1c20', 0.3, 0.5)} />
          <Rounded args={[1.6, SCREEN.h + 2.4, SCREEN.w + 1.6]} radius={0.5} position={[0, 26.5, 0]} material={paint('#0d0e10', 0.3, 0.45)} />
          <mesh position={[0.9, 27.1, 0]} rotation={[0, Math.PI / 2, 0]} material={screen}>
            <planeGeometry args={[SCREEN.w, SCREEN.h]} />
          </mesh>
          {/* Luz de encendido en el marco */}
          <mesh position={[0.9, 11.3, -SCREEN.w / 2 + 2]} rotation={[0, Math.PI / 2, 0]}>
            <circleGeometry args={[0.22, 16]} />
            <meshBasicMaterial ref={led} color="#e2e8f0" toneMapped={false} />
          </mesh>
        </group>
        <group position={[19, 0, 2]}>
          <Keyboard />
        </group>
        <group position={[20, 0, -23]}>
          <Mouse />
        </group>
      </group>
    </group>
  )
}
