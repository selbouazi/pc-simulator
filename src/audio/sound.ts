/// <reference lib="dom" />

/**
 * Sonidos de la web, sintetizados con Web Audio (no hay archivos de audio):
 * el zumbido de los ventiladores, un tic al cambiar de escena, el pitido del POST y los clics del ratón y del interruptor.
 */

/** ¿Ha pasado el reloj cíclico por el instante `at` entre la lectura anterior y la actual? (contempla la vuelta del ciclo) */
export function crossed(previous: number, now: number, at: number) {
  if (now >= previous) return previous < at && now >= at
  // El ciclo ha dado la vuelta.
  return previous < at || now >= at
}

/** Volumen del zumbido de los ventiladores según lo deprisa que giren. */
export function fanLevel(boost: number) {
  return Math.min(0.02 + 0.035 * boost, 0.12)
}

export interface Audio {
  ctx: AudioContext
  master: GainNode
  fan: { gain: GainNode; filter: BiquadFilterNode }
}

/** Ruido marrón (grave, como el de un ventilador) en un búfer que se repite. */
function brownNoise(ctx: AudioContext) {
  const length = ctx.sampleRate * 2
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    data[i] = last * 3.5
  }
  return buffer
}

export function createAudio(): Audio {
  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.value = 0.8
  master.connect(ctx.destination)

  const source = ctx.createBufferSource()
  source.buffer = brownNoise(ctx)
  source.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 400
  const gain = ctx.createGain()
  gain.gain.value = 0
  source.connect(filter).connect(gain).connect(master)
  source.start()
  return { ctx, master, fan: { gain, filter } }
}

/** Ajusta el zumbido de los ventiladores (0 = apagados) con una rampa suave. */
export function setFan(audio: Audio, boost: number, on: boolean) {
  const t = audio.ctx.currentTime
  audio.fan.gain.gain.setTargetAtTime(on ? fanLevel(boost) : 0, t, 0.4)
  audio.fan.filter.frequency.setTargetAtTime(250 + 350 * boost, t, 0.4)
}

/** Un tono corto con su caída. */
function tone(audio: Audio, frequency: number, duration: number, volume: number, type: OscillatorType = 'sine', delay = 0) {
  const { ctx, master } = audio
  const start = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.value = frequency
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + 0.005)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(gain).connect(master)
  osc.start(start)
  osc.stop(start + duration + 0.05)
}

/** Tic suave al cambiar de escena. */
export const playTick = (audio: Audio) => tone(audio, 1320, 0.06, 0.05)

/** Pitido corto del POST: todo ha ido bien. */
export const playPostBeep = (audio: Audio) => tone(audio, 1000, 0.22, 0.08, 'square')

/** Doble clic del ratón. */
export function playDoubleClick(audio: Audio) {
  tone(audio, 2600, 0.025, 0.06, 'triangle')
  tone(audio, 2600, 0.025, 0.06, 'triangle', 0.12)
}

/** Clic del interruptor (la tensión en la puerta del transistor). */
export const playSwitch = (audio: Audio, on: boolean) => tone(audio, on ? 880 : 520, 0.08, 0.06, 'triangle')
