// Ranking do RPG: o que a Edge Function confere e refaz, e a migration rodando num Postgres de
// verdade (PGlite, em memória), para a ordem pelo menor tempo e as permissões valerem no SQL.
import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  avancarEtapa,
  ENVIOS_POR_MINUTO,
  ETAPAS_POR_MINUTO,
  progressoDoReplay,
  validarEnvio,
} from '../supabase/functions/registrar-partida/validar.ts'
import { NOME_MAX, nomeValido, normalizarNome } from '../src/engine/index.ts'
import { resultadoDoReplay, simularMundo, VERSAO_MUNDO, type ComandoRpg } from '../src/engine/rpg/index.ts'

const FIXTURE = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/replay-rpg.json'), 'utf8')) as {
  semente: number
  personagem: string
  log: ComandoRpg[]
}

const base = {
  jogadorId: '3f6c1a2e-9b7d-4c1e-8a5f-0d2b4e6f8a10',
  nome: 'Jogador',
  semente: FIXTURE.semente,
  personagem: FIXTURE.personagem,
  versaoMundo: VERSAO_MUNDO,
  log: FIXTURE.log,
}

describe('validarEnvio e as etapas do replay', () => {
  it('refaz a partida com o motor em vez de aceitar o tempo do cliente', () => {
    const validacao = validarEnvio({ ...base, ticks: 1, concluidoEm: 1 })
    expect(validacao.ok).toBe(true)
    if (!validacao.ok) return
    const { replay, log } = validacao.envio
    expect(avancarEtapa(replay, log, Infinity, () => 0)).toBe('concluida')
    expect(resultadoDoReplay(replay)).toEqual(simularMundo(FIXTURE.semente, FIXTURE.personagem, FIXTURE.log))
    expect(resultadoDoReplay(replay).ticks).toBeGreaterThan(1)
  })

  it('para no orçamento e continua de onde parou', () => {
    const validacao = validarEnvio(base)
    if (!validacao.ok) throw new Error('envio recusado')
    const { replay, log } = validacao.envio
    let relogio = 0
    // Cada olhada no relógio "gasta" 1 ms: orçamento de 2 ms são poucos blocos por etapa.
    const agora = () => relogio++
    let etapas = 0
    while (avancarEtapa(replay, log, 2, agora) === 'continua') {
      etapas++
      expect(progressoDoReplay(replay)).toBeLessThan(1)
    }
    expect(etapas).toBeGreaterThan(1)
    expect(resultadoDoReplay(replay)).toEqual(simularMundo(FIXTURE.semente, FIXTURE.personagem, FIXTURE.log))
  })

  it('recusa por versão do mundo com código próprio, não como fraude', () => {
    expect(validarEnvio({ ...base, versaoMundo: 'rpg-0' })).toEqual({ ok: false, erro: 'versao_mundo' })
  })

  it('recusa log fora de ordem, código desconhecido, formato errado ou personagem inexistente', () => {
    for (const log of [[[10, 13], [9, 13]], [[10, 99]], [[10]], 'nada', [[-1, 13]]]) {
      expect(validarEnvio({ ...base, log })).toEqual({ ok: false, erro: 'log_invalido' })
    }
    expect(validarEnvio({ ...base, personagem: 'ninguem' })).toEqual({ ok: false, erro: 'log_invalido' })
  })

  it('log que não acha os 26 cartões é recusado na etapa', () => {
    const validacao = validarEnvio({ ...base, log: FIXTURE.log.slice(0, 100) })
    if (!validacao.ok) throw new Error('envio recusado')
    expect(() => avancarEtapa(validacao.envio.replay, validacao.envio.log, Infinity, () => 0)).toThrow()
  })

  it('recusa id que não é uuid e semente fora de 32 bits', () => {
    expect(validarEnvio({ ...base, jogadorId: 'abc' })).toEqual({ ok: false, erro: 'payload_invalido' })
    expect(validarEnvio({ ...base, semente: 2 ** 32 })).toEqual({ ok: false, erro: 'payload_invalido' })
    expect(validarEnvio({ ...base, semente: 1.5 })).toEqual({ ok: false, erro: 'payload_invalido' })
    expect(validarEnvio({ ...base, personagem: 3 })).toEqual({ ok: false, erro: 'payload_invalido' })
    expect(validarEnvio(null)).toEqual({ ok: false, erro: 'payload_invalido' })
  })

  it('grava o nome normalizado e recusa nome vazio ou longo', () => {
    const validacao = validarEnvio({ ...base, nome: '  Jo\u200bgador   da  Silva ' })
    expect(validacao.ok && validacao.envio.nome).toBe('Jogador da Silva')
    expect(validarEnvio({ ...base, nome: '   ' })).toEqual({ ok: false, erro: 'nome_invalido' })
    expect(validarEnvio({ ...base, nome: 'x'.repeat(NOME_MAX + 1) })).toEqual({ ok: false, erro: 'nome_invalido' })
  })
})

describe('nome do jogador', () => {
  it('conta emoji como um caractere, igual ao char_length do Postgres', () => {
    expect(nomeValido('🎮'.repeat(NOME_MAX))).toBe(true)
    expect(nomeValido('🎮'.repeat(NOME_MAX + 1))).toBe(false)
  })

  it('tira caractere de controle', () => {
    expect(normalizarNome('Bo\u0000b\n')).toBe('Bob')
  })
})

describe('migration do ranking (Postgres)', () => {
  const db = new PGlite()
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
  const registrar = async (jogador: number, nome: string, ticks: number) =>
    (
      await db.query<{ melhor: boolean; ticks: number; posicao: number }>(
        `select * from public.registrar_partida($1, $2, $3, 7, 'rici', '${VERSAO_MUNDO}', '[]'::jsonb)`,
        [id(jogador), nome, ticks],
      )
    ).rows[0]!

  beforeAll(async () => {
    // Os papéis que o Supabase já tem; o resto é a pasta de migrations, na ordem.
    await db.exec(`create role anon; create role authenticated; create role service_role;`)
    const pasta = join(import.meta.dirname, '../supabase/migrations')
    for (const arquivo of readdirSync(pasta).sort()) await db.exec(readFileSync(join(pasta, arquivo), 'utf8'))
  }, 60_000)

  it('ordena pelo menor tempo; empate fica com quem chegou nele primeiro', async () => {
    await registrar(1, 'Lenta', 9000)
    await registrar(2, 'Rápida', 3000)
    await registrar(3, 'Média', 6000)
    await registrar(4, 'Empate', 6000)
    const top = (await db.query('select * from public.ranking_top(10)')).rows
    expect(top).toEqual([
      { posicao: 1, nome: 'Rápida', ticks: 3000 },
      { posicao: 2, nome: 'Média', ticks: 6000 },
      { posicao: 3, nome: 'Empate', ticks: 6000 },
      { posicao: 4, nome: 'Lenta', ticks: 9000 },
    ])
  })

  it('guarda só a partida mais rápida de cada aparelho + nome; outra caixa é o mesmo nome', async () => {
    expect(await registrar(1, 'Lenta', 9500)).toEqual({ melhor: false, ticks: 9000, posicao: 4 })
    expect(await registrar(1, 'LENTA', 2000)).toEqual({ melhor: true, ticks: 2000, posicao: 1 })
    expect(await registrar(2, 'rápida', 3500)).toEqual({ melhor: false, ticks: 3000, posicao: 2 })
    const top = (await db.query<{ nome: string }>('select nome from public.ranking_top(10)')).rows.map((r) => r.nome)
    expect(top).toEqual(['LENTA', 'rápida', 'Média', 'Empate'])
  })

  it('pessoas diferentes no mesmo aparelho são linhas diferentes', async () => {
    expect(await registrar(1, 'Bia', 2500)).toEqual({ melhor: true, ticks: 2500, posicao: 2 })
    expect(await registrar(1, 'Caio', 9900)).toEqual({ melhor: true, ticks: 9900, posicao: 6 })
    const top = (await db.query<{ nome: string }>('select nome from public.ranking_top(10)')).rows.map((r) => r.nome)
    expect(top).toEqual(['LENTA', 'Bia', 'rápida', 'Média', 'Empate', 'Caio'])
  })

  it('o cliente (anon) só lê pela RPC, sem jogador_id, e não grava', async () => {
    await db.exec('set role anon')
    try {
      const top = await db.query('select * from public.ranking_top(1)')
      expect(Object.keys(top.rows[0]!)).toEqual(['posicao', 'nome', 'ticks'])
      await expect(db.query('select * from public.ranking')).rejects.toThrow()
      await expect(db.query('select * from public.replays_pendentes')).rejects.toThrow()
      await expect(db.query(`select * from public.registrar_partida('${id(9)}', 'X', 1, 1, 'rici', 'v', '[]')`)).rejects.toThrow()
      await expect(db.query(`select public.contar_envio_ip('1.2.3.4', 10)`)).rejects.toThrow()
    } finally {
      await db.exec('reset role')
    }
  })

  it('rate limit por IP conta na janela do minuto', async () => {
    const contar = async () => (await db.query<{ ok: boolean }>(`select public.contar_envio_ip('1.2.3.4', 2) as ok`)).rows[0]!.ok
    expect([await contar(), await contar(), await contar()]).toEqual([true, true, false])
  })

  it('o time inteiro atrás de um IP só termina no mesmo minuto sem bater no limite', async () => {
    // ~100 pessoas no mesmo Wi-Fi: o limite tem que caber o time três vezes, e as etapas de
    // partidas longas (~10 por partida) de todas elas.
    expect(ENVIOS_POR_MINUTO).toBeGreaterThanOrEqual(3 * 100)
    expect(ETAPAS_POR_MINUTO).toBeGreaterThanOrEqual(10 * ENVIOS_POR_MINUTO)

    const contar = async (chave: string, max: number) =>
      (await db.query<{ ok: boolean }>('select public.contar_envio_ip($1, $2) as ok', [chave, max])).rows[0]!.ok
    // Numa transação, now() não anda: a contagem não vira o minuto no meio do teste.
    await db.exec('begin')
    try {
      for (let i = 0; i < 100; i++) expect(await contar('10.0.0.1', ENVIOS_POR_MINUTO)).toBe(true)
      for (let i = 0; i < 1000; i++) expect(await contar('etapa:10.0.0.1', ETAPAS_POR_MINUTO)).toBe(true)

      // A defesa continua: passado o teto, o mesmo IP para de ser atendido naquele minuto.
      for (let i = 100; i < ENVIOS_POR_MINUTO; i++) await contar('10.0.0.1', ENVIOS_POR_MINUTO)
      expect(await contar('10.0.0.1', ENVIOS_POR_MINUTO)).toBe(false)
    } finally {
      await db.exec('rollback')
    }
  })

  it('tempo zero ou nome fora do limite não entram', async () => {
    await expect(registrar(5, 'Zero', 0)).rejects.toThrow()
    await expect(registrar(6, 'x'.repeat(17), 100)).rejects.toThrow()
  })
})
