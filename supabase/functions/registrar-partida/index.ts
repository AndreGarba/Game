// verify_jwt: false
// Chamada sem login (o jogador ainda não tem conta). Defesa: o tempo nunca vem do cliente — a
// partida do RPG é refeita aqui com o motor a partir de semente + personagem + log —, e rate
// limit por IP.
// Deploy: npx supabase@3.0.0 functions deploy registrar-partida --no-verify-jwt
//
// Refazer uma partida longa passa do teto de CPU de uma chamada (2 s). Então a function refaz em
// etapas: cada chamada roda até ORCAMENTO_MS e, se a partida não acabou, guarda o mundo em
// `replays_pendentes` e responde 202 com o id; o aparelho chama de novo com `{ continuar: id }`
// até a resposta final.
//
// O jogador do ranking é o id do aparelho + o nome normalizado: no evento, várias pessoas jogam
// no mesmo aparelho. Quem separa as linhas é a `registrar_partida`; aqui o nome só passa por
// normalizarNome/nomeValido.
import { createClient } from 'jsr:@supabase/supabase-js@2.49.4'
import {
  LogInvalidoRpg,
  restaurarReplayRpg,
  resultadoDoReplay,
  serializarReplayRpg,
  type ComandoRpg,
  type ReplayRpg,
} from '../../../src/engine/rpg/index.ts'
import { avancarEtapa, ehUuid, progressoDoReplay, validarEnvio } from './validar.ts'

// Partidas novas por minuto por IP: 10 cobre uma sala atrás do mesmo NAT sem deixar um script
// martelar o servidor. As etapas de uma partida já aceita contam à parte, com folga.
const ENVIOS_POR_MINUTO = 10
const ETAPAS_POR_MINUTO = 120
// Simulação por chamada. Sobra folga até os 2 s de CPU para ler, gravar e serializar o mundo.
const ORCAMENTO_MS = 1000
// Partida pendente esquecida pelo aparelho (fechou o jogo no meio) some depois disto.
const VALIDADE_PENDENTE_MS = 60 * 60 * 1000
// 2 h de partida trocando de comando várias vezes por segundo cabem com folga.
const CORPO_MAX_BYTES = 2 * 1024 * 1024

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function responder(status: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

function ipDe(req: Request): string {
  return (
    req.headers.get('cf-connecting-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'desconhecido'
  )
}

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})

async function dentroDoLimite(chave: string, max: number): Promise<boolean | null> {
  const { data, error } = await supabase.rpc('contar_envio_ip', { p_ip: chave, p_max: max })
  if (error) {
    console.error('contar_envio_ip falhou', error)
    return null
  }
  return Boolean(data)
}

interface Pendente {
  id: string | null
  jogadorId: string
  nome: string
  log: ComandoRpg[]
  replay: ReplayRpg
}

async function apagarPendente(id: string | null) {
  if (id) await supabase.from('replays_pendentes').delete().eq('id', id)
}

async function etapa(p: Pendente, ip: string): Promise<Response> {
  let andamento: 'concluida' | 'continua'
  try {
    andamento = avancarEtapa(p.replay, p.log, ORCAMENTO_MS, () => performance.now())
  } catch (erro) {
    if (!(erro instanceof LogInvalidoRpg)) throw erro
    await apagarPendente(p.id)
    console.warn('partida recusada', { motivo: 'log_invalido', detalhe: erro.message, ip })
    return responder(422, { erro: 'log_invalido' })
  }

  if (andamento === 'continua') {
    const replay = serializarReplayRpg(p.replay)
    const progresso = progressoDoReplay(p.replay)
    if (p.id) {
      const { error } = await supabase
        .from('replays_pendentes')
        .update({ replay, atualizado_em: new Date().toISOString() })
        .eq('id', p.id)
      if (error) {
        console.error('replays_pendentes update falhou', error)
        return responder(500, { erro: 'interno' })
      }
      return responder(202, { pendente: true, id: p.id, progresso })
    }
    // Limpeza preguiçosa das partidas que o aparelho largou no meio.
    await supabase
      .from('replays_pendentes')
      .delete()
      .lt('criado_em', new Date(Date.now() - VALIDADE_PENDENTE_MS).toISOString())
    const { data, error } = await supabase
      .from('replays_pendentes')
      .insert({ jogador_id: p.jogadorId, nome: p.nome, log: p.log, replay })
      .select('id')
      .single<{ id: string }>()
    if (error || !data) {
      console.error('replays_pendentes insert falhou', error)
      return responder(500, { erro: 'interno' })
    }
    return responder(202, { pendente: true, id: data.id, progresso })
  }

  const resultado = resultadoDoReplay(p.replay)
  const { data, error } = await supabase
    .rpc('registrar_partida', {
      p_jogador_id: p.jogadorId,
      p_nome: p.nome,
      p_ticks: resultado.ticks,
      p_semente: resultado.semente,
      p_personagem: resultado.personagem,
      p_versao_mundo: resultado.versaoMundo,
      p_log: p.log,
    })
    .single<{ melhor: boolean; ticks: number; posicao: number }>()
  if (error || !data) {
    console.error('registrar_partida falhou', error)
    return responder(500, { erro: 'interno' })
  }
  await apagarPendente(p.id)

  return responder(200, {
    nome: p.nome,
    ticksPartida: resultado.ticks,
    melhor: data.melhor,
    melhorTicks: data.ticks,
    posicao: data.posicao,
  })
}

async function continuar(id: string, ip: string): Promise<Response> {
  const limite = await dentroDoLimite(`etapa:${ip}`, ETAPAS_POR_MINUTO)
  if (limite === null) return responder(500, { erro: 'interno' })
  if (!limite) return responder(429, { erro: 'limite' })

  const { data, error } = await supabase
    .from('replays_pendentes')
    .select('jogador_id, nome, log, replay, criado_em')
    .eq('id', id)
    .maybeSingle<{ jogador_id: string; nome: string; log: ComandoRpg[]; replay: string; criado_em: string }>()
  if (error) {
    console.error('replays_pendentes select falhou', error)
    return responder(500, { erro: 'interno' })
  }
  if (!data || Date.now() - Date.parse(data.criado_em) > VALIDADE_PENDENTE_MS) {
    await apagarPendente(data ? id : null)
    return responder(410, { erro: 'expirado' })
  }
  return etapa({ id, jogadorId: data.jogador_id, nome: data.nome, log: data.log, replay: restaurarReplayRpg(data.replay) }, ip)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return responder(405, { erro: 'metodo' })

  const tamanho = Number(req.headers.get('content-length') ?? 0)
  if (tamanho > CORPO_MAX_BYTES) return responder(413, { erro: 'payload_invalido' })

  const ip = ipDe(req)
  let corpo: unknown
  try {
    corpo = await req.json()
  } catch {
    return responder(400, { erro: 'payload_invalido' })
  }

  const idContinuar = (corpo as { continuar?: unknown } | null)?.continuar
  if (idContinuar !== undefined) {
    if (!ehUuid(idContinuar)) return responder(400, { erro: 'payload_invalido' })
    return continuar(idContinuar.toLowerCase(), ip)
  }

  const limite = await dentroDoLimite(ip, ENVIOS_POR_MINUTO)
  if (limite === null) return responder(500, { erro: 'interno' })
  if (!limite) return responder(429, { erro: 'limite' })

  const validacao = validarEnvio(corpo)
  if (!validacao.ok) {
    // Contados separados nos logs: versão velha é atualização pendente, log inválido é suspeita.
    console.warn('partida recusada', { motivo: validacao.erro, ip })
    return responder(validacao.erro === 'versao_mundo' ? 409 : 422, { erro: validacao.erro })
  }

  const { jogadorId, nome, log, replay } = validacao.envio
  return etapa({ id: null, jogadorId, nome, log, replay }, ip)
})
