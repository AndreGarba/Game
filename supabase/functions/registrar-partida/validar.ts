// Parte pura da function: confere o envio e refaz a partida do RPG com o mesmo motor do jogo, em
// etapas. Sem Deno nem rede aqui, para os testes do Vitest rodarem este mesmo arquivo.
import { nomeValido, normalizarNome } from '../../../src/engine/index.ts'
import {
  avancarReplayRpg,
  criarReplayRpg,
  LogInvalidoRpg,
  TICKS_MAX_RPG,
  VERSAO_MUNDO,
  type ComandoRpg,
  type ReplayRpg,
} from '../../../src/engine/rpg/index.ts'

// Rate limit por IP, por minuto (`contar_envio_ip`). O time inteiro (~100 pessoas) joga no mesmo
// Wi-Fi, atrás de um IP só, e muitos terminam juntos: 300 partidas novas por minuto é o time todo
// três vezes. Cada etapa é ~1 s de CPU (ORCAMENTO_MS) e refaz ~40 mil ticks a 25 µs por tick, ou
// ~20 mil a 50 µs no pior caso: uns 5 min de jogo. Uma partida de 30 min pede ~5 etapas além do
// envio, e a de 2 h (TICKS_MAX_RPG), ~21; 10 por partida, 3000 por minuto, cobre as 300 partidas
// de até ~1 h. Ainda segura um script: cada chamada custa no máximo uma etapa de CPU.
export const ENVIOS_POR_MINUTO = 300
export const ETAPAS_POR_MINUTO = 3000

export interface EnvioValidado {
  jogadorId: string
  nome: string
  log: ComandoRpg[]
  replay: ReplayRpg
}

// Versão e fraude têm códigos separados: jogo desatualizado não é trapaça.
export type ErroValidacao = 'payload_invalido' | 'nome_invalido' | 'versao_mundo' | 'log_invalido'

export type Validacao = { ok: true; envio: EnvioValidado } | { ok: false; erro: ErroValidacao }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function ehUuid(valor: unknown): valor is string {
  return typeof valor === 'string' && UUID.test(valor)
}

export function validarEnvio(corpo: unknown): Validacao {
  if (typeof corpo !== 'object' || corpo === null) return { ok: false, erro: 'payload_invalido' }
  const { jogadorId, nome, semente, personagem, versaoMundo, log } = corpo as Record<string, unknown>

  if (!ehUuid(jogadorId)) return { ok: false, erro: 'payload_invalido' }
  if (typeof semente !== 'number' || !Number.isInteger(semente) || semente < 0 || semente > 0xffffffff) {
    return { ok: false, erro: 'payload_invalido' }
  }
  if (typeof personagem !== 'string' || typeof versaoMundo !== 'string') return { ok: false, erro: 'payload_invalido' }
  if (versaoMundo !== VERSAO_MUNDO) return { ok: false, erro: 'versao_mundo' }
  if (typeof nome !== 'string') return { ok: false, erro: 'nome_invalido' }
  const nomeLimpo = normalizarNome(nome)
  if (!nomeValido(nomeLimpo)) return { ok: false, erro: 'nome_invalido' }

  try {
    const replay = criarReplayRpg(semente, personagem, log as ComandoRpg[])
    return { ok: true, envio: { jogadorId: jogadorId.toLowerCase(), nome: nomeLimpo, log: log as ComandoRpg[], replay } }
  } catch (erro) {
    if (erro instanceof LogInvalidoRpg) return { ok: false, erro: 'log_invalido' }
    throw erro
  }
}

// Ticks entre uma olhada no relógio e outra: ~10 ms de simulação.
const BLOCO = 600

/**
 * Refaz a partida até concluir ou até gastar `orcamentoMs` (medido por `agora`). Lança
 * LogInvalidoRpg se o log acaba sem achar os 26 cartões.
 */
export function avancarEtapa(replay: ReplayRpg, log: readonly ComandoRpg[], orcamentoMs: number, agora: () => number): 'concluida' | 'continua' {
  const inicio = agora()
  for (;;) {
    if (avancarReplayRpg(replay, log, BLOCO) === 'concluida') return 'concluida'
    if (agora() - inicio >= orcamentoMs) return 'continua'
  }
}

/** Quanto do log já foi refeito, de 0 a 1, para a tela mostrar o andamento. */
export function progressoDoReplay(replay: ReplayRpg): number {
  if (replay.ultimoTick <= 0) return 1
  return Math.min(1, replay.estado.tick / Math.min(replay.ultimoTick + 1, TICKS_MAX_RPG))
}
