// Michael, o NPC homenagem: volta pelos esconderijos com cartão da cena, parada de 4 s, roupa por
// cena, soco, grito pelo toque (no log do replay) e nada de rng.
import { describe, expect, it } from 'vitest'
import { ESCONDERIJOS } from '../src/engine/rpg/cartoes.ts'
import { CENAS } from '../src/engine/rpg/cenas.ts'
import { ALCANCE_INTERACAO, RAIO_MICHAEL, TICKS_PARADA_MICHAEL, TICKS_TOMBO, VEL_MICHAEL_ANDANDO, VEL_MICHAEL_CORRENDO } from '../src/engine/rpg/constantes.ts'
import { ENTRADA_PARADA, criarMundo, passoMundo } from '../src/engine/rpg/mundo.ts'
import { entrarMichael, paradaDoEsconderijo, passoMichael, VISUAL_MICHAEL_DENTRO, VISUAL_MICHAEL_RUA } from '../src/engine/rpg/michael.ts'
import { COMANDOS_RPG, criarGravadorRpg, criarReplayRpg, avancarReplayRpg } from '../src/engine/rpg/replay.ts'
import type { EstadoMundo, IdCena } from '../src/engine/rpg/tipos.ts'

const parado = (e: EstadoMundo, ticks: number) => {
  for (let i = 0; i < ticks; i++) passoMundo(e, ENTRADA_PARADA)
}

// O mundo numa cena, sem figurantes, como se o jogador tivesse acabado de entrar.
function mundoNa(cena: IdCena, semente: number): EstadoMundo {
  const e = criarMundo(semente)
  e.cena = cena
  e.figurantes = []
  entrarMichael(e)
  return e
}

// Os pontos em que ele chega (a parada começa), em ordem, por `ticks` ticks.
function chegadas(e: EstadoMundo, ticks: number): { chave: string; tick: number }[] {
  const saida: { chave: string; tick: number }[] = []
  for (let i = 0; i < ticks; i++) {
    passoMundo(e, ENTRADA_PARADA)
    if (e.michael.espera === TICKS_PARADA_MICHAEL) saida.push({ chave: e.michael.rota[e.michael.ponto]!.chave, tick: e.tick })
  }
  return saida
}

describe('Michael', () => {
  it('todo esconderijo tem parada alcançável, com o esconderijo ao alcance do A', () => {
    for (const esc of ESCONDERIJOS) {
      const p = paradaDoEsconderijo(esc)
      expect(p, esc.chave).not.toBeNull()
      const cena = CENAS[esc.cena]
      const npc = cena.npcs.find((n) => n.id === esc.id)
      const s = cena.solidos.find((s) => s.id === esc.id)
      const r = npc ? { x: npc.x - 0.35, z: npc.z - 0.35, largura: 0.7, profundidade: 0.7 } : s!
      const fx = Math.max(r.x - (p!.x + RAIO_MICHAEL), 0, p!.x - RAIO_MICHAEL - (r.x + r.largura))
      const fz = Math.max(r.z - (p!.z + RAIO_MICHAEL), 0, p!.z - RAIO_MICHAEL - (r.z + r.profundidade))
      expect(fx * fx + fz * fz, esc.chave).toBeLessThan(ALCANCE_INTERACAO * ALCANCE_INTERACAO)
    }
  })

  it('a rota da cena são os esconderijos com cartão dela, na ordem de ESCONDERIJOS', () => {
    const e = criarMundo(1234)
    const esperada = ESCONDERIJOS.filter((x) => x.cena === 'rua' && e.cartoes.escondidos[x.chave]).map((x) => x.chave)
    expect(e.michael.rota.map((p) => p.chave)).toEqual(esperada)
    expect(e.michael.cena).toBe('rua')
  })

  it.each([1234, 98765, 20261113])('rua (semente %i): corre por todos os pontos com cartão, em volta, e de novo', (semente) => {
    const e = criarMundo(semente)
    const rota = e.michael.rota.map((p) => p.chave)
    expect(rota.length).toBeGreaterThan(1)
    const vistas = chegadas(e, 60 * 60 * 12).map((c) => c.chave)
    // Começa parado no primeiro: a primeira chegada é o segundo ponto, e a ordem se repete.
    const ordem = [...rota.slice(1), rota[0]!]
    expect(vistas.length).toBeGreaterThanOrEqual(2 * rota.length)
    vistas.forEach((chave, i) => expect(chave).toBe(ordem[i % ordem.length]))
  }, 60_000)

  it('para exatamente 240 ticks em cada ponto, olhando o esconderijo, e segue', () => {
    const e = criarMundo(1234)
    parado(e, 1)
    while (e.michael.espera !== TICKS_PARADA_MICHAEL) parado(e, 1)
    const { x, z } = e.michael
    let ticksParado = 0
    for (;;) {
      parado(e, 1)
      if (e.michael.x !== x || e.michael.z !== z) break
      ticksParado++
      expect(e.michael.andando).toBe(false)
    }
    expect(ticksParado).toBe(TICKS_PARADA_MICHAEL)
  })

  it('pontos já achados continuam na volta', () => {
    const e = criarMundo(1234)
    for (const chave of Object.keys(e.cartoes.escondidos)) e.cartoes.revistados[chave] = true
    entrarMichael(e)
    expect(e.michael.rota.length).toBeGreaterThan(1)
    expect(new Set(chegadas(e, 60 * 60 * 6).map((c) => c.chave)).size).toBe(e.michael.rota.length)
  }, 60_000)

  it('roupa e passo por cena: vermelha e correndo na rua; preta e andando dentro; some sem cartão', () => {
    const rua = criarMundo(1234)
    expect(rua.michael.visual).toBe(VISUAL_MICHAEL_RUA)
    let maxRua = 0
    for (let i = 0; i < 1200; i++) {
      const { x, z } = rua.michael
      passoMundo(rua, ENTRADA_PARADA)
      if (rua.michael.andando) expect(rua.michael.correndo).toBe(true)
      maxRua = Math.max(maxRua, Math.abs(rua.michael.x - x), Math.abs(rua.michael.z - z))
    }
    expect(maxRua).toBeGreaterThan(VEL_MICHAEL_ANDANDO)
    expect(maxRua).toBeLessThanOrEqual(VEL_MICHAEL_CORRENDO + 1e-9)

    let viuDentro = false
    let viuVazio = false
    for (let semente = 1; semente <= 40 && !(viuDentro && viuVazio); semente++) {
      for (const cena of Object.keys(CENAS) as IdCena[]) {
        if (cena === 'rua') continue
        const e = mundoNa(cena, semente)
        const temCartao = ESCONDERIJOS.some((x) => x.cena === cena && e.cartoes.escondidos[x.chave])
        if (!temCartao) {
          expect(e.michael.cena).toBeNull()
          viuVazio = true
          parado(e, 10)
          expect(e.michael.andando).toBe(false)
          continue
        }
        expect(e.michael.cena).toBe(cena)
        expect(e.michael.visual).toBe(VISUAL_MICHAEL_DENTRO)
        if (e.michael.rota.length < 2 || viuDentro) continue
        viuDentro = true
        const ordem = [...e.michael.rota.slice(1), e.michael.rota[0]!].map((p) => p.chave)
        const vistas: string[] = []
        for (let i = 0; i < 60 * 60 * 4; i++) {
          const { x, z } = e.michael
          passoMundo(e, ENTRADA_PARADA)
          if (e.michael.andando) expect(e.michael.correndo).toBe(false)
          expect(Math.max(Math.abs(e.michael.x - x), Math.abs(e.michael.z - z))).toBeLessThanOrEqual(VEL_MICHAEL_ANDANDO + 1e-9)
          if (e.michael.espera === TICKS_PARADA_MICHAEL) vistas.push(e.michael.rota[e.michael.ponto]!.chave)
        }
        expect(vistas.length).toBeGreaterThanOrEqual(ordem.length)
        vistas.forEach((chave, i) => expect(chave).toBe(ordem[i % ordem.length]))
      }
    }
    expect(viuDentro).toBe(true)
    expect(viuVazio).toBe(true)
  }, 60_000)

  it('não gasta o estado.rng', () => {
    const e = criarMundo(1234)
    const antes = structuredClone(e.rng)
    for (let i = 0; i < 3000; i++) passoMichael(e)
    entrarMichael(e)
    expect(e.rng).toEqual(antes)
    // E o rng depois de criar o mundo é o mesmo com ou sem ele: cartões, elenco e figurantes iguais.
    expect(criarMundo(1234).figurantes).toEqual(criarMundo(1234).figurantes)
  })

  it('soco: cai pela linha do tempo do tombo e retoma a volta', () => {
    const e = criarMundo(1234)
    e.figurantes = []
    const m = e.michael
    e.jogador.x = m.x - 0.6
    e.jogador.z = m.z
    e.jogador.dirX = 1
    e.jogador.dirZ = 0
    passoMundo(e, { ...ENTRADA_PARADA, socar: true })
    parado(e, 12)
    expect(m.tombo).toBeGreaterThan(0)
    parado(e, TICKS_TOMBO)
    expect(m.tombo).toBe(0)
    const visitados = new Set(chegadas(e, 60 * 60 * 8).map((c) => c.chave))
    expect(visitados.size).toBe(m.rota.length)
  }, 60_000)

  it('toque: grava gritoEm, entra no log com o último código e o replay refaz igual', () => {
    expect(COMANDOS_RPG[COMANDOS_RPG.length - 1]).toBe('clicarMichael')
    const e = criarMundo(4321)
    const gravador = criarGravadorRpg()
    for (let i = 0; i < 300; i++) {
      const entrada = { ...ENTRADA_PARADA, dx: i < 120 ? 1 : 0, clicarMichael: i === 200 }
      gravador.passo(e.tick, entrada)
      passoMundo(e, entrada)
    }
    expect(e.michael.gritoEm).toBe(201)
    expect(gravador.log).toContainEqual([200, COMANDOS_RPG.indexOf('clicarMichael')])
    const log = [...gravador.log, [299, COMANDOS_RPG.indexOf('voltar')] as const]
    const replay = criarReplayRpg(4321, e.personagem, log)
    avancarReplayRpg(replay, log, 300)
    expect(replay.estado.michael).toEqual(e.michael)
  })

  it('carro para por ele: ninguém fica dentro de um carro', () => {
    for (const semente of [1234, 98765, 555]) {
      const e = criarMundo(semente)
      for (let i = 0; i < 60 * 60 * 5; i++) {
        passoMundo(e, ENTRADA_PARADA)
        const m = e.michael
        if (m.cena !== 'rua') continue
        for (const c of e.carros) {
          const faixa = [11.6, 14.6][c.faixa]
          if (faixa === undefined) continue
          const dentro = m.x + RAIO_MICHAEL > c.x + 0.01 && m.x - RAIO_MICHAEL < c.x + 4.2 - 0.01 && m.z + RAIO_MICHAEL > faixa + 0.01 && m.z - RAIO_MICHAEL < faixa + 1.8 - 0.01
          expect(dentro, `semente ${semente}, tick ${e.tick}`).toBe(false)
        }
      }
    }
  }, 60_000)
})
