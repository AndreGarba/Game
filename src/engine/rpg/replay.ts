import { TICKS_MAX_RPG, VERSAO_MUNDO } from './constantes.ts'
import { abandonarCorrida } from './corrida.ts'
import { ELENCO } from './elenco.ts'
import { criarMundo, ENTRADA_PARADA, passoMundo, trocarPersonagem } from './mundo.ts'
import type { Entrada, EstadoMundo } from './tipos.ts'

// Replay do ranking: o aparelho manda semente + personagem + o log do que o jogador fez, e o
// servidor refaz a partida inteira com o mesmo motor para chegar no tempo. O tempo nunca vem do
// cliente.
//
// O log guarda só mudanças: `[tick, código]` (ou `[tick, código, personagem]` na troca). O que é
// segurado (direção, correr, segurar o chute) vale até mudar; botão vale só naquele tick; troca de
// personagem e sair da corrida acontecem fora do passo, antes do passo daquele tick.
//
// **Código novo entra no fim de COMANDOS_RPG**, nunca no meio: o código de um log antigo passaria a
// significar outra coisa.
export const COMANDOS_RPG = [
  // Direção segurada: índice (dz + 1)·3 + (dx + 1).
  'direcao:-1,-1',
  'direcao:0,-1',
  'direcao:1,-1',
  'direcao:-1,0',
  'direcao:0,0',
  'direcao:1,0',
  'direcao:-1,1',
  'direcao:0,1',
  'direcao:1,1',
  'correr:liga',
  'correr:solta',
  'segurarChute:liga',
  'segurarChute:solta',
  'interagir',
  'voltar',
  'socar',
  'chutar',
  'clicarLivia',
  'trocarPersonagem',
  'abandonarCorrida',
  'clicarMichael',
] as const

export type ComandoRpg = readonly [tick: number, codigo: number] | readonly [tick: number, codigo: number, personagem: string]

const CORRER_LIGA = COMANDOS_RPG.indexOf('correr:liga')
const SEGURAR_LIGA = COMANDOS_RPG.indexOf('segurarChute:liga')
const PRIMEIRO_BOTAO = COMANDOS_RPG.indexOf('interagir')
const BOTOES = ['interagir', 'voltar', 'socar', 'chutar', 'clicarLivia'] as const
type Botao = (typeof BOTOES)[number]
const TROCAR = COMANDOS_RPG.indexOf('trocarPersonagem')
const ABANDONAR = COMANDOS_RPG.indexOf('abandonarCorrida')
const CLICAR_MICHAEL = COMANDOS_RPG.indexOf('clicarMichael')
const IDS_DO_ELENCO = new Set(ELENCO.map((p) => p.id))

// Grupo do código: dois comandos do mesmo grupo no mesmo tick são log forjado ou quebrado.
function grupoDe(codigo: number): number {
  if (codigo < CORRER_LIGA) return 0
  if (codigo < SEGURAR_LIGA) return 1
  if (codigo < PRIMEIRO_BOTAO) return 2
  if (codigo < TROCAR) return 3
  return codigo
}

export class LogInvalidoRpg extends Error {}

/** Confere o formato do log inteiro antes de simular. Lança LogInvalidoRpg. */
export function validarLogRpg(log: unknown): asserts log is ComandoRpg[] {
  if (!Array.isArray(log) || log.length > TICKS_MAX_RPG) throw new LogInvalidoRpg('log não é lista ou é grande demais')
  let tickAnterior = -1
  let gruposNoTick = new Set<number>()
  for (const item of log as unknown[]) {
    if (!Array.isArray(item) || item.length < 2 || item.length > 3) throw new LogInvalidoRpg('comando sem formato')
    const [tick, codigo, personagem] = item as unknown[]
    if (!Number.isInteger(tick) || (tick as number) < 0 || (tick as number) < tickAnterior || (tick as number) >= TICKS_MAX_RPG) {
      throw new LogInvalidoRpg(`tick fora de ordem ou de faixa: ${String(tick)}`)
    }
    if (!Number.isInteger(codigo) || (codigo as number) < 0 || (codigo as number) >= COMANDOS_RPG.length) {
      throw new LogInvalidoRpg(`código desconhecido: ${String(codigo)}`)
    }
    if ((codigo === TROCAR) !== (item.length === 3)) throw new LogInvalidoRpg('troca sem personagem ou personagem sem troca')
    if (codigo === TROCAR && (typeof personagem !== 'string' || !IDS_DO_ELENCO.has(personagem))) {
      throw new LogInvalidoRpg(`personagem desconhecido: ${String(personagem)}`)
    }
    if (tick !== tickAnterior) gruposNoTick = new Set()
    const grupo = grupoDe(codigo as number)
    if (gruposNoTick.has(grupo)) throw new LogInvalidoRpg(`dois comandos do mesmo tipo no tick ${String(tick)}`)
    gruposNoTick.add(grupo)
    tickAnterior = tick as number
  }
}

/**
 * Grava o log no aparelho. `passo` vai antes de cada passoMundo, com o tick de antes do passo;
 * `trocou` e `abandonou`, só quando a troca ou a saída da corrida de fato aconteceram.
 */
export function criarGravadorRpg() {
  const log: ComandoRpg[] = []
  let dx = 0
  let dz = 0
  let correr = false
  let segurar = false
  return {
    log: log as readonly ComandoRpg[],
    passo(tick: number, e: Entrada) {
      if (e.dx !== dx || e.dz !== dz) {
        dx = e.dx
        dz = e.dz
        log.push([tick, (dz + 1) * 3 + (dx + 1)])
      }
      if (e.correr !== correr) {
        correr = e.correr
        log.push([tick, correr ? CORRER_LIGA : CORRER_LIGA + 1])
      }
      if (e.segurarChute !== segurar) {
        segurar = e.segurarChute
        log.push([tick, segurar ? SEGURAR_LIGA : SEGURAR_LIGA + 1])
      }
      // Um botão por tick, como a fila do controlador.
      const botao = BOTOES.findIndex((b) => e[b])
      if (botao >= 0) log.push([tick, PRIMEIRO_BOTAO + botao])
      // O toque no Michael veio depois da lista de botões: código próprio, no fim de COMANDOS_RPG.
      if (e.clicarMichael) log.push([tick, CLICAR_MICHAEL])
    },
    trocou(tick: number, personagem: string) {
      log.push([tick, TROCAR, personagem])
    },
    abandonou(tick: number) {
      log.push([tick, ABANDONAR])
    },
  }
}

export type GravadorRpg = ReturnType<typeof criarGravadorRpg>

// Tudo que o replay precisa para continuar de onde parou: dado puro, como o mundo.
export interface ReplayRpg {
  semente: number
  personagem: string
  estado: EstadoMundo
  // Próximo comando do log a aplicar.
  indice: number
  segurado: { dx: number; dz: number; correr: boolean; segurarChute: boolean }
  // O último cartão sai de um A, que é comando: passado o tick do último comando, não há mais como
  // concluir, e simular além disso seria só gastar o servidor.
  ultimoTick: number
}

export function criarReplayRpg(semente: number, personagem: string, log: readonly ComandoRpg[]): ReplayRpg {
  validarLogRpg(log)
  if (!IDS_DO_ELENCO.has(personagem)) throw new LogInvalidoRpg(`personagem desconhecido: ${personagem}`)
  return {
    semente: semente >>> 0,
    personagem,
    estado: criarMundo(semente >>> 0, personagem),
    indice: 0,
    segurado: { dx: 0, dz: 0, correr: false, segurarChute: false },
    ultimoTick: log.length > 0 ? log[log.length - 1]![0] : -1,
  }
}

export type AndamentoReplay = 'concluida' | 'continua'

/**
 * Avança até `maxTicks` ticks. 'concluida' quando o último cartão foi achado (tempo em
 * `estado.cartoes.concluidoEm`). Lança LogInvalidoRpg se o log acabou sem concluir.
 */
export function avancarReplayRpg(replay: ReplayRpg, log: readonly ComandoRpg[], maxTicks: number): AndamentoReplay {
  const { estado, segurado } = replay
  for (let n = 0; n < maxTicks; n++) {
    if (estado.cartoes.concluidoEm !== null) return 'concluida'
    if (estado.tick > replay.ultimoTick || estado.tick >= TICKS_MAX_RPG) throw new LogInvalidoRpg('o log acaba sem achar todos os cartões')
    const entrada: Entrada = { ...ENTRADA_PARADA }
    while (replay.indice < log.length && log[replay.indice]![0] === estado.tick) {
      const [, codigo, personagem] = log[replay.indice]!
      replay.indice += 1
      if (codigo < CORRER_LIGA) {
        segurado.dx = (codigo % 3) - 1
        segurado.dz = Math.floor(codigo / 3) - 1
      } else if (codigo < SEGURAR_LIGA) segurado.correr = codigo === CORRER_LIGA
      else if (codigo < PRIMEIRO_BOTAO) segurado.segurarChute = codigo === SEGURAR_LIGA
      else if (codigo < TROCAR) entrada[BOTOES[codigo - PRIMEIRO_BOTAO] as Botao] = true
      else if (codigo === TROCAR) trocarPersonagem(estado, personagem!)
      else if (codigo === ABANDONAR) abandonarCorrida(estado)
      else if (codigo === CLICAR_MICHAEL) entrada.clicarMichael = true
    }
    entrada.dx = segurado.dx
    entrada.dz = segurado.dz
    entrada.correr = segurado.correr
    entrada.segurarChute = segurado.segurarChute
    passoMundo(estado, entrada)
  }
  return estado.cartoes.concluidoEm !== null ? 'concluida' : 'continua'
}

export interface ResultadoRpg {
  versaoMundo: string
  semente: number
  personagem: string
  // Tick em que achou o último cartão: o tempo do ranking (menor é melhor).
  ticks: number
}

/** A partida inteira de uma vez (navegador e testes). O servidor usa as etapas, pelo teto de CPU. */
export function simularMundo(semente: number, personagem: string, log: readonly ComandoRpg[]): ResultadoRpg {
  const replay = criarReplayRpg(semente, personagem, log)
  avancarReplayRpg(replay, log, TICKS_MAX_RPG + 1)
  return resultadoDoReplay(replay)
}

export function resultadoDoReplay(replay: ReplayRpg): ResultadoRpg {
  const ticks = replay.estado.cartoes.concluidoEm
  if (ticks === null) throw new LogInvalidoRpg('partida não concluída')
  return { versaoMundo: VERSAO_MUNDO, semente: replay.semente, personagem: replay.personagem, ticks }
}

// O servidor guarda o replay entre uma etapa e outra como texto. JSON perde −0 (vira 0) e não
// tem Infinity nem NaN: esses valores vão marcados, para a etapa seguinte continuar exatamente
// do mesmo mundo.
const MARCA = '\u0000num:'

export function serializarReplayRpg(replay: ReplayRpg): string {
  return JSON.stringify(replay, (_, v: unknown) => {
    if (typeof v !== 'number') return v
    if (Object.is(v, -0)) return `${MARCA}-0`
    if (!Number.isFinite(v)) return `${MARCA}${String(v)}`
    return v
  })
}

export function restaurarReplayRpg(texto: string): ReplayRpg {
  return JSON.parse(texto, (_, v: unknown) => {
    if (typeof v !== 'string' || !v.startsWith(MARCA)) return v
    const n = v.slice(MARCA.length)
    return n === '-0' ? -0 : Number(n)
  }) as ReplayRpg
}
