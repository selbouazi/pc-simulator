export type Vec3 = [number, number, number]

export type PcId = 'A' | 'B'
export type Level = 'simple' | 'tecnico'
export type Speed = 'lento' | 'normal' | 'real'
export type Quality = 'auto' | 'alta' | 'baja'

/** Piezas que una escena puede mostrar. Cada una tendrá su modelo 3D a partir de la fase 2. */
export type ComponentId =
  | 'torre'
  | 'placa'
  | 'cpu'
  | 'disipador'
  | 'ram'
  | 'ssd'
  | 'fuente'
  | 'gpu'
  | 'ventiladores'
  | 'monitor'
  | 'bios'
  | 'nucleo'
  | 'transistor'

/** Plano de cámara de la escena: desde dónde mira, hacia dónde y con qué ángulo de visión. */
/** Qué sigue un plano de cámara: una pieza (se mueve con ella) o la torre entera (crece o mengua con la caja). */
export type ShotFocus = 'torre' | 'placa' | 'cpu' | 'disipador' | 'ram' | 'ssd' | 'fuente' | 'gpu' | 'ventiladores'

export interface CameraShot {
  /** Posición y objetivo tal como se ven con el montaje de referencia (ejemplo A). */
  position: Vec3
  target: Vec3
  fov: number
  focus?: ShotFocus
}

export interface SceneText {
  simple: string
  tecnico: string
}

export interface SceneAction {
  id: string
  label: string
}

export interface SceneDef {
  id: string
  /** Nombre corto para la barra de escenas. */
  shortTitle: string
  title: string
  text: SceneText
  /** Ampliación que se abre con «Saber más». */
  more: string
  /** Qué cambia en esta escena entre el PC A y el PC B. */
  pcDiff?: Record<PcId, string>
  camera: CameraShot
  components: ComponentId[]
  /** Identificadores de las animaciones que se activan en la escena. */
  animations: string[]
  /** Botones de simulación propios de la escena. */
  actions?: SceneAction[]
}

export interface PcSpec {
  id: PcId
  name: string
  shortName: string
  summary: string
  specs: { label: string; value: string }[]
}
