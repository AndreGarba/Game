// Michael, o NPC homenagem: volta pelos esconderijos com cartão da cena, parada de 4 s, roupa por
// cena, soco, grito pelo A (alvo próprio, alcance generoso) e nada de rng.
import { describe, expect, it } from 'vitest'
import { ESCONDERIJOS } from '../src/engine/rpg/cartoes.ts'
import { CENAS } from '../src/engine/rpg/cenas.ts'
import { ALCANCE_INTERACAO, ALCANCE_MICHAEL, CELULA_MICHAEL, DIST_PARADA_MICHAEL, LARGURA_BONECO, RAIO_JOGADOR, RAIO_MICHAEL, TICKS_PARADA_MICHAEL, TICKS_TOMBO, VEL_MICHAEL_ANDANDO, VEL_MICHAEL_CORRENDO } from '../src/engine/rpg/constantes.ts'
import { ENTRADA_PARADA, criarMundo, passoMundo } from '../src/engine/rpg/mundo.ts'
import { entrarMichael, ID_MICHAEL, paradaDoEsconderijo, passoMichael, VISUAL_MICHAEL_DENTRO, VISUAL_MICHAEL_RUA } from '../src/engine/rpg/michael.ts'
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
  it('todo esconderijo tem parada alcançável, a uns 4 bonecos dele e fora do asfalto', () => {
    expect(DIST_PARADA_MICHAEL).toBeCloseTo(4 * LARGURA_BONECO)
    for (const esc of ESCONDERIJOS) {
      const p = paradaDoEsconderijo(esc)
      expect(p, esc.chave).not.toBeNull()
      const cena = CENAS[esc.cena]
      const npc = cena.npcs.find((n) => n.id === esc.id)
      const s = cena.solidos.find((s) => s.id === esc.id)
      const r = npc ? { x: npc.x - 0.35, z: npc.z - 0.35, largura: 0.7, profundidade: 0.7 } : s!
      const fx = Math.max(r.x - (p!.x + RAIO_MICHAEL), 0, p!.x - RAIO_MICHAEL - (r.x + r.largura))
      const fz = Math.max(r.z - (p!.z + RAIO_MICHAEL), 0, p!.z - RAIO_MICHAEL - (r.z + r.profundidade))
      const d = Math.hypot(fx, fz)
      // Hoje cabe em todo lugar, até nos interiores: nem mais perto, nem muito além.
      expect(d, esc.chave).toBeGreaterThanOrEqual(DIST_PARADA_MICHAEL)
      expect(d, esc.chave).toBeLessThan(DIST_PARADA_MICHAEL + 2 * CELULA_MICHAEL)
      for (const a of cena.decoracoes.filter((x) => x.visual === 'asfalto')) {
        const em = p!.x + RAIO_MICHAEL > a.x && p!.x - RAIO_MICHAEL < a.x + a.largura && p!.z + RAIO_MICHAEL > a.z && p!.z - RAIO_MICHAEL < a.z + a.profundidade
        expect(em, esc.chave).toBe(false)
      }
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

  it('A: com ele ao alcance (generoso) vira alvo, grava gritoEm e não revista nada', () => {
    const e = mundoNa('rua', 4321)
    const m = e.michael
    for (const p of m.rota) e.cartoes.revistados[p.chave] = true
    while (m.espera === 0) passoMundo(e, ENTRADA_PARADA)
    // Do lado (dx, dz) dele, a `borda` de distância entre as bordas.
    const lado = (dx: number, dz: number, borda: number) => {
      const centro = borda + RAIO_MICHAEL + RAIO_JOGADOR
      e.jogador.x = m.x + dx * centro
      e.jogador.z = m.z + dz * centro
      passoMundo(e, ENTRADA_PARADA)
    }
    const dentro = ALCANCE_MICHAEL - 0.1
    expect(dentro).toBeGreaterThan(ALCANCE_INTERACAO)
    const dir = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).find(([dx, dz]) => {
      lado(dx, dz, dentro)
      return e.alvo?.tipo === 'michael'
    })
    expect(dir, 'algum lado livre de porta e conversa').toBeDefined()
    expect(e.alvo).toEqual({ id: ID_MICHAEL, tipo: 'michael' })
    lado(dir![0], dir![1], ALCANCE_MICHAEL + 0.1)
    expect(e.alvo?.tipo).not.toBe('michael')
    lado(dir![0], dir![1], dentro)
    const revistas = e.cartoes.ultimaRevista
    passoMundo(e, { ...ENTRADA_PARADA, interagir: true })
    expect(m.gritoEm).toBe(e.tick)
    expect(e.cartoes.ultimaRevista).toBe(revistas)
    expect(e.dialogo).toBeNull()
  })

  it('prioridade: contra o revistar fica o mais perto; porta ganha dele', () => {
    const e = mundoNa('rua', 4321)
    const m = e.michael
    m.espera = 1_000_000
    const esc = ESCONDERIJOS.find((x) => x.cena === 'rua' && x.tipo === 'solido' && !CENAS.rua.solidos.find((s) => s.id === x.id)!.interacao)!
    const s = CENAS.rua.solidos.find((x) => x.id === esc.id)!
    // Encostado no objeto, com o Michael a 1 m: procura o cartão.
    const jx = s.x + s.largura + RAIO_JOGADOR
    const jz = s.z + s.profundidade / 2
    e.jogador.x = jx
    e.jogador.z = jz
    m.x = jx + 1 + RAIO_JOGADOR + RAIO_MICHAEL
    m.z = jz
    passoMundo(e, ENTRADA_PARADA)
    expect(e.alvo).toEqual({ id: esc.id, tipo: 'revistar' })
    // Em cima do Michael, a 0,6 m do objeto: o grito.
    e.jogador.x = jx + 0.6
    m.x = e.jogador.x
    passoMundo(e, ENTRADA_PARADA)
    expect(e.alvo?.tipo).toBe('michael')

    // Na porta, com ele do lado: a porta ganha.
    const porta = CENAS.rua.portas[0]!
    e.jogador.x = porta.x + porta.largura / 2
    e.jogador.z = porta.z + porta.profundidade + RAIO_JOGADOR
    m.x = e.jogador.x + 0.5
    m.z = e.jogador.z
    passoMundo(e, ENTRADA_PARADA)
    expect(e.alvo?.tipo).toBe('porta')
  })

  it('replay: o grito vai pelo A; o código antigo clicarMichael fica no fim e não faz nada', () => {
    expect(COMANDOS_RPG[COMANDOS_RPG.length - 1]).toBe('clicarMichael')
    const semente = 4321
    const base = criarMundo(semente)
    const gravador = criarGravadorRpg()
    let gritou = -1
    for (let i = 0; i < 60 * 60 && gritou < 0; i++) {
      const perto = base.alvo?.tipo === 'michael'
      const m = base.michael
      const entrada = { ...ENTRADA_PARADA, interagir: perto, dx: perto ? 0 : Math.sign(m.x - base.jogador.x), dz: perto ? 0 : Math.sign(m.z - base.jogador.z) }
      gravador.passo(base.tick, entrada)
      passoMundo(base, entrada)
      if (base.michael.gritoEm !== null) gritou = base.tick
    }
    expect(gritou).toBeGreaterThan(0)
    expect(base.michael.gritoEm).toBe(gritou)
    // Um último botão, para o replay ir até aqui.
    const fim = { ...ENTRADA_PARADA, voltar: true }
    gravador.passo(base.tick, fim)
    passoMundo(base, fim)
    const log = gravador.log
    const replay = criarReplayRpg(semente, base.personagem, log)
    avancarReplayRpg(replay, log, base.tick)
    expect(replay.estado.michael).toEqual(base.michael)

    // O mesmo log com clicarMichael no meio chega no mesmo mundo.
    const comAntigo = [...log, [base.tick - 5, COMANDOS_RPG.indexOf('clicarMichael')] as const].sort((a, b) => a[0] - b[0])
    const outro = criarReplayRpg(semente, base.personagem, comAntigo)
    avancarReplayRpg(outro, comAntigo, base.tick)
    expect(outro.estado).toEqual(replay.estado)
  }, 60_000)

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
