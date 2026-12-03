import { VERSAO_MUNDO, type ComandoRpg } from '../engine/rpg/index.ts'

// Ranking do RPG no Supabase por fetch puro: são poucas chamadas, e o supabase-js inteiro pesaria
// mais que o resto da camada de dados. A chave é a publishable; a proteção é RLS + Edge Function.
const URL_SUPABASE = import.meta.env.VITE_SUPABASE_URL as string | undefined
const CHAVE_PUBLICA = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export interface LinhaRanking {
  posicao: number
  nome: string
  // Tempo para achar os 26 cartões, em ticks (60 por segundo). Menor é melhor.
  ticks: number
}

export interface PartidaParaRanking {
  jogadorId: string
  nome: string
  semente: number
  personagem: string
  log: readonly ComandoRpg[]
}

export interface RespostaRegistro {
  nome: string
  ticksPartida: number
  melhor: boolean
  melhorTicks: number
  posicao: number
}

// Mesmos códigos da Edge Function, mais os do lado de cá.
export type ErroRanking =
  | 'payload_invalido'
  | 'nome_invalido'
  | 'versao_mundo'
  | 'log_invalido'
  | 'limite'
  | 'expirado'
  | 'interno'
  | 'rede'
  | 'sem_configuracao'

export class FalhaRanking extends Error {
  readonly codigo: ErroRanking
  constructor(codigo: ErroRanking) {
    super(codigo)
    this.codigo = codigo
  }
}

// Sem URL no build (dev sem .env), o ranking avisa que está fora do ar e o jogo segue.
export function rankingDisponivel(): boolean {
  return Boolean(URL_SUPABASE && CHAVE_PUBLICA)
}

function cabecalhos(): HeadersInit {
  return { apikey: CHAVE_PUBLICA!, 'Content-Type': 'application/json' }
}

export async function buscarRanking(limite = 10, sinal?: AbortSignal): Promise<LinhaRanking[]> {
  if (!rankingDisponivel()) throw new FalhaRanking('sem_configuracao')
  let resposta: Response
  try {
    resposta = await fetch(`${URL_SUPABASE}/rest/v1/rpc/ranking_top`, {
      method: 'POST',
      headers: cabecalhos(),
      body: JSON.stringify({ limite }),
      signal: sinal,
    })
  } catch (erro) {
    if (sinal?.aborted) throw erro
    throw new FalhaRanking('rede')
  }
  if (!resposta.ok) throw new FalhaRanking('interno')
  return (await resposta.json()) as LinhaRanking[]
}

type RespostaDaFunction = (RespostaRegistro & { erro?: ErroRanking; pendente?: false }) | { pendente: true; id: string; progresso: number; erro?: undefined }

async function chamar(corpo: unknown): Promise<RespostaDaFunction> {
  let resposta: Response
  try {
    resposta = await fetch(`${URL_SUPABASE}/functions/v1/registrar-partida`, {
      method: 'POST',
      headers: cabecalhos(),
      body: JSON.stringify(corpo),
    })
  } catch {
    throw new FalhaRanking('rede')
  }
  const dados = (await resposta.json().catch(() => null)) as RespostaDaFunction | null
  if (!resposta.ok || !dados || dados.erro) throw new FalhaRanking(dados?.erro ?? 'interno')
  return dados
}

/**
 * Manda a partida e espera o servidor refazê-la. Partida longa é refeita em etapas (o servidor
 * responde "pendente" com o id), e cada etapa é uma chamada nova; `aoProgredir` recebe de 0 a 1.
 */
export async function registrarNoRanking(partida: PartidaParaRanking, aoProgredir?: (progresso: number) => void): Promise<RespostaRegistro> {
  if (!rankingDisponivel()) throw new FalhaRanking('sem_configuracao')
  let resposta = await chamar({ ...partida, versaoMundo: VERSAO_MUNDO })
  while (resposta.pendente) {
    aoProgredir?.(resposta.progresso)
    resposta = await chamar({ continuar: resposta.id })
  }
  return resposta
}
