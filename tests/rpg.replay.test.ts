// Replay do ranking do RPG: o log de comandos refaz a partida inteira, e o tempo sai do motor.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  avancarReplayRpg,
  COMANDOS_RPG,
  criarGravadorRpg,
  criarMundo,
  criarReplayRpg,
  ENTRADA_PARADA,
  LogInvalidoRpg,
  passoMundo,
  restaurarReplayRpg,
  serializarReplayRpg,
  simularMundo,
  TICKS_MAX_RPG,
  trocarPersonagem,
  VERSAO_MUNDO,
  type ComandoRpg,
  type Entrada,
} from '../src/engine/rpg/index.ts'
import { criarRng, inteiroEntre } from '../src/engine/rng.ts'

const FIXTURE = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures/replay-rpg.json'), 'utf8')) as {
  versaoMundo: string
  semente: number
  personagem: string
  log: ComandoRpg[]
}

describe('replay do RPG: golden master', () => {
  it('o log fixo é do mundo atual (mundo novo = rodar scripts/fixture-replay-rpg.ts)', () => {
    expect(FIXTURE.versaoMundo).toBe(VERSAO_MUNDO)
  })

  it('refaz a partida e chega sempre no mesmo tempo', () => {
    expect(simularMundo(FIXTURE.semente, FIXTURE.personagem, FIXTURE.log)).toMatchInlineSnapshot(`
      {
        "personagem": "rici",
        "semente": 7,
        "ticks": 4930,
        "versaoMundo": "rpg-36",
      }
    `)
  })

  it('o mundo no fim também é o mesmo', () => {
    const replay = criarReplayRpg(FIXTURE.semente, FIXTURE.personagem, FIXTURE.log)
    expect(avancarReplayRpg(replay, FIXTURE.log, TICKS_MAX_RPG)).toBe('concluida')
    const e = replay.estado
    expect({
      tick: e.tick,
      cena: e.cena,
      personagem: e.personagem,
      x: e.jogador.x,
      z: e.jogador.z,
      rng: e.rng.s,
      achados: e.cartoes.achados,
      revistados: Object.keys(e.cartoes.revistados).length,
    }).toMatchInlineSnapshot(`
      {
        "achados": 26,
        "cena": "concessionaria",
        "personagem": "garba",
        "revistados": 26,
        "rng": 683040365,
        "tick": 4930,
        "x": 1.8569756569287752,
        "z": 10.48634253300588,
      }
    `)
  })

  it('a troca de personagem e o toque na Livia estão no log e mudam o mundo', () => {
    const replay = criarReplayRpg(FIXTURE.semente, FIXTURE.personagem, FIXTURE.log)
    avancarReplayRpg(replay, FIXTURE.log, 121)
    expect(replay.estado.dialogo?.id).toBe('livia')
    avancarReplayRpg(replay, FIXTURE.log, 900 - 121)
    expect(replay.estado.personagem).toBe('rici')
    avancarReplayRpg(replay, FIXTURE.log, 1)
    expect(replay.estado.personagem).toBe('garba')

    // Sem a troca, o mundo é outro: o personagem e quem anda pelo mapa. O Garba tem posto, então
    // o mapa do elenco não muda (tests/rpg.postos.test.ts).
    const semTroca = FIXTURE.log.filter((c) => c[1] !== COMANDOS_RPG.indexOf('trocarPersonagem'))
    const outro = criarReplayRpg(FIXTURE.semente, FIXTURE.personagem, semTroca)
    avancarReplayRpg(outro, semTroca, 1000)
    const comTroca = criarReplayRpg(FIXTURE.semente, FIXTURE.personagem, FIXTURE.log)
    avancarReplayRpg(comTroca, FIXTURE.log, 1000)
    expect(outro.estado.personagem).toBe('rici')
    expect(comTroca.estado.personagem).toBe('garba')
    expect(outro.estado).not.toEqual(comTroca.estado)
  })

  it('em etapas, guardando o mundo como texto entre uma e outra, dá o mesmo mundo de uma vez só', () => {
    const direto = criarReplayRpg(FIXTURE.semente, FIXTURE.personagem, FIXTURE.log)
    avancarReplayRpg(direto, FIXTURE.log, TICKS_MAX_RPG)
    let texto = serializarReplayRpg(criarReplayRpg(FIXTURE.semente, FIXTURE.personagem, FIXTURE.log))
    let andamento = 'continua'
    while (andamento === 'continua') {
      const etapa = restaurarReplayRpg(texto)
      andamento = avancarReplayRpg(etapa, FIXTURE.log, 777)
      texto = serializarReplayRpg(etapa)
    }
    expect(restaurarReplayRpg(texto)).toEqual(direto)
  })

  it('o texto guarda −0 e infinitos, que o JSON perderia', () => {
    const replay = criarReplayRpg(1, 'rici', [])
    replay.estado.jogador.dirX = -0
    replay.estado.jogador.tomboX = Infinity
    const volta = restaurarReplayRpg(serializarReplayRpg(replay))
    expect(Object.is(volta.estado.jogador.dirX, -0)).toBe(true)
    expect(volta.estado.jogador.tomboX).toBe(Infinity)
  })
})

describe('gravador do log', () => {
  it('grava só mudanças e o replay refaz exatamente as mesmas entradas', () => {
    const rng = criarRng(99)
    const direto = criarMundo(5, 'garba')
    const gravador = criarGravadorRpg()
    let segurado: Entrada = { ...ENTRADA_PARADA }
    const botoes = ['interagir', 'voltar', 'socar', 'chutar', 'clicarLivia'] as const
    for (let t = 0; t < 3000; t++) {
      if (inteiroEntre(rng, 0, 20) === 0) {
        segurado = {
          ...ENTRADA_PARADA,
          dx: inteiroEntre(rng, -1, 1),
          dz: inteiroEntre(rng, -1, 1),
          correr: inteiroEntre(rng, 0, 1) === 1,
          segurarChute: inteiroEntre(rng, 0, 3) === 0,
        }
      }
      const entrada: Entrada = { ...segurado }
      if (inteiroEntre(rng, 0, 30) === 0) entrada[botoes[inteiroEntre(rng, 0, botoes.length - 1)]!] = true
      // Último comando bem no fim, para o replay correr até o tick 3000: um B, sozinho no tick
      // (outro botão sorteado ali seria um segundo comando que o direto não teve).
      if (t === 2999) Object.assign(entrada, { interagir: false, socar: false, chutar: false, clicarLivia: false, voltar: true })
      if (t === 1500 && trocarPersonagem(direto, 'fernanda')) gravador.trocou(direto.tick, 'fernanda')
      gravador.passo(direto.tick, entrada)
      passoMundo(direto, entrada)
    }
    // Uma mudança por grupo, nunca uma linha por tick.
    expect(gravador.log.length).toBeLessThan(3000)
    const log = gravador.log
    expect(log.at(-1)).toEqual([2999, COMANDOS_RPG.indexOf('voltar')])
    const replay = criarReplayRpg(5, 'garba', log)
    expect(() => avancarReplayRpg(replay, log, 3000)).not.toThrow()
    expect(replay.estado).toEqual(direto)
  })
})

describe('log inválido', () => {
  const VOLTAR = COMANDOS_RPG.indexOf('voltar')
  const TROCAR = COMANDOS_RPG.indexOf('trocarPersonagem')
  const casos: [string, unknown][] = [
    ['não é lista', 'nada'],
    ['tick fora de ordem', [[10, VOLTAR], [9, VOLTAR]]],
    ['tick negativo', [[-1, VOLTAR]]],
    ['tick quebrado', [[1.5, VOLTAR]]],
    ['tick acima do limite', [[TICKS_MAX_RPG, VOLTAR]]],
    ['código desconhecido', [[10, COMANDOS_RPG.length]]],
    ['dois botões no mesmo tick', [[10, VOLTAR], [10, VOLTAR + 1]]],
    ['duas direções no mesmo tick', [[10, 0], [10, 1]]],
    ['troca sem personagem', [[10, TROCAR]]],
    ['troca com personagem que não existe', [[10, TROCAR, 'ninguem']]],
    ['personagem em comando que não é troca', [[10, VOLTAR, 'rici']]],
    ['comando sem formato', [[10]]],
    ['log grande demais', Array.from({ length: TICKS_MAX_RPG + 1 }, () => [0, VOLTAR])],
  ]
  it.each(casos)('%s', (_, log) => {
    // Recusado antes de simular o primeiro tick.
    expect(() => criarReplayRpg(FIXTURE.semente, FIXTURE.personagem, log as ComandoRpg[])).toThrow(LogInvalidoRpg)
  })

  it('personagem inicial que não existe', () => {
    expect(() => simularMundo(FIXTURE.semente, 'ninguem', FIXTURE.log)).toThrow(LogInvalidoRpg)
  })

  it('log que acaba antes do último cartão não conclui (e não simula além do último comando)', () => {
    const cortado = FIXTURE.log.slice(0, -5)
    expect(() => simularMundo(FIXTURE.semente, FIXTURE.personagem, cortado)).toThrow(LogInvalidoRpg)
    const replay = criarReplayRpg(FIXTURE.semente, FIXTURE.personagem, cortado)
    expect(() => avancarReplayRpg(replay, cortado, TICKS_MAX_RPG)).toThrow(LogInvalidoRpg)
    expect(replay.estado.tick).toBe(cortado[cortado.length - 1]![0] + 1)
  })

  it('outra semente com o mesmo log não acha os cartões', () => {
    expect(() => simularMundo(FIXTURE.semente + 1, FIXTURE.personagem, FIXTURE.log)).toThrow(LogInvalidoRpg)
  })
})
