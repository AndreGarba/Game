import { decodificar, obterContextoAudio } from './contextoAudio.ts'

/*
 * Efeitos do jogo de exemplo, sintetizados com um oscilador. Não seguem o switch da música:
 * desligar a música não emudece o jogo. Jogo novo troca por arquivos decodificados com
 * `decodificar` (contextoAudio.ts), baixados antes da partida.
 */
export type Efeito = 'pulo' | 'moeda' | 'fim' | 'teleporte' | 'buzina' | 'caneta' | 'contagem' | 'largada' | 'turbo' | 'queda'

interface Bipe {
  tipo: OscillatorType
  de: number
  para: number
  duracao: number
  volume: number
}

const BIPES: Record<Efeito, Bipe> = {
  pulo: { tipo: 'square', de: 330, para: 660, duracao: 0.12, volume: 0.08 },
  moeda: { tipo: 'triangle', de: 990, para: 1320, duracao: 0.09, volume: 0.15 },
  fim: { tipo: 'sawtooth', de: 220, para: 70, duracao: 0.45, volume: 0.12 },
  teleporte: { tipo: 'sine', de: 180, para: 1800, duracao: 0.5, volume: 0.14 },
  buzina: { tipo: 'square', de: 420, para: 390, duracao: 0.28, volume: 0.07 },
  // Caneta de Mounjaro: um "fiu" descendo, como quem murcha.
  caneta: { tipo: 'sine', de: 1500, para: 160, duracao: 0.6, volume: 0.14 },
  // Corrida de patinetes: bipe curto do 3-2-1, mais agudo e longo no "Vai!", o turbo zunindo
  // para cima e a queda do patinete.
  contagem: { tipo: 'square', de: 520, para: 520, duracao: 0.16, volume: 0.08 },
  largada: { tipo: 'square', de: 1040, para: 1040, duracao: 0.4, volume: 0.09 },
  turbo: { tipo: 'sawtooth', de: 140, para: 900, duracao: 0.55, volume: 0.08 },
  queda: { tipo: 'triangle', de: 600, para: 90, duracao: 0.35, volume: 0.14 },
}

export function tocarEfeito(efeito: Efeito) {
  const ctx = obterContextoAudio()
  if (!ctx || ctx.state !== 'running') return
  const { tipo, de, para, duracao, volume } = BIPES[efeito]
  const agora = ctx.currentTime
  const oscilador = ctx.createOscillator()
  const ganho = ctx.createGain()
  oscilador.type = tipo
  oscilador.frequency.setValueAtTime(de, agora)
  oscilador.frequency.exponentialRampToValueAtTime(para, agora + duracao)
  ganho.gain.setValueAtTime(volume, agora)
  ganho.gain.exponentialRampToValueAtTime(0.0001, agora + duracao)
  oscilador.connect(ganho).connect(ctx.destination)
  oscilador.start(agora)
  oscilador.stop(agora + duracao + 0.02)
}

/*
 * Grito do Michael (o A nele, no RPG). Slot de som, como os slots de arte: um arquivo
 * `arquivos/michael-grito.(mp3|ogg|wav|webm)` nesta pasta substitui o falsete sintetizado, sem
 * código (o Vite troca o glob pela lista do que existe; pasta vazia = {}). O arquivo toca pelo
 * AudioContext único, decodificado uma vez.
 */
const ARQUIVOS_DE_SOM = import.meta.glob('./arquivos/michael-grito.{mp3,ogg,wav,webm}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

const URL_GRITO = ['mp3', 'ogg', 'wav', 'webm'].map((ext) => ARQUIVOS_DE_SOM[`./arquivos/michael-grito.${ext}`]).find(Boolean) ?? null
const VOLUME_GRITO = 0.6

/** Decodifica o arquivo do grito antes do primeiro A no Michael (sem arquivo, não faz nada). */
export function prepararGritoDoMichael() {
  const ctx = obterContextoAudio()
  if (ctx && URL_GRITO) void decodificar(URL_GRITO, ctx).catch(() => {})
}

export function tocarGritoDoMichael() {
  const ctx = obterContextoAudio()
  if (!ctx || ctx.state !== 'running') return
  if (!URL_GRITO) return falsete(ctx)
  decodificar(URL_GRITO, ctx)
    .then((buffer) => {
      const fonte = ctx.createBufferSource()
      const ganho = ctx.createGain()
      fonte.buffer = buffer
      ganho.gain.value = VOLUME_GRITO
      fonte.connect(ganho).connect(ctx.destination)
      fonte.start()
    })
    .catch(() => falsete(ctx))
}

// Sem arquivo: um falsete curto em duas sílabas, "ih" e um "hi!" mais alto, que sobe e treme
// no fim. Dente de serra com um filtro de formante, para soar mais voz que apito.
const SILABAS = [
  { inicio: 0, duracao: 0.09, de: 880, para: 1050, volume: 0.1 },
  { inicio: 0.12, duracao: 0.2, de: 1180, para: 1760, volume: 0.13 },
]

function falsete(ctx: AudioContext) {
  const agora = ctx.currentTime
  const formante = ctx.createBiquadFilter()
  formante.type = 'bandpass'
  formante.frequency.value = 2400
  formante.Q.value = 0.9
  formante.connect(ctx.destination)
  for (const s of SILABAS) {
    const t0 = agora + s.inicio
    const fim = t0 + s.duracao
    const oscilador = ctx.createOscillator()
    const ganho = ctx.createGain()
    oscilador.type = 'sawtooth'
    oscilador.frequency.setValueAtTime(s.de, t0)
    oscilador.frequency.exponentialRampToValueAtTime(s.para, fim)
    // Vibrato rápido: o "tremido" do falsete.
    const vibrato = ctx.createOscillator()
    const profundidade = ctx.createGain()
    vibrato.frequency.value = 28
    profundidade.gain.value = s.para * 0.025
    vibrato.connect(profundidade).connect(oscilador.frequency)
    ganho.gain.setValueAtTime(0.0001, t0)
    ganho.gain.exponentialRampToValueAtTime(s.volume, t0 + 0.012)
    ganho.gain.setValueAtTime(s.volume, fim - 0.05)
    ganho.gain.exponentialRampToValueAtTime(0.0001, fim)
    oscilador.connect(ganho).connect(formante)
    oscilador.start(t0)
    vibrato.start(t0)
    oscilador.stop(fim + 0.02)
    vibrato.stop(fim + 0.02)
  }
}
