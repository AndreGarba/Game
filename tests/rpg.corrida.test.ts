// Corrida de patinetes em volta do quarteirão: largada pela estação, checkpoints em ordem, três
// voltas, turbo com recarga, queda no carro ou no pedestre com volta ao último checkpoint, rivais
// do elenco que terminam a prova, e o mapa novo (ruas do quarteirão e prédios só na parte de cima).
import { describe, expect, it } from 'vitest'
import {
  CENAS,
  ELENCO,
  FAIXAS_CARROS,
  GRID,
  PISTA,
  QUARTEIRAO,
  classificacao,
  abandonarCorrida,
  trocarPersonagem,
  type Entrada,
  type EstadoMundo,
} from '../src/engine/rpg/index.ts'
import { comecarCorrida } from '../src/engine/rpg/corrida.ts'
import { sobrepoe } from '../src/engine/rpg/colisao.ts'
import {
  FATOR_TURBO,
  LARGURA_CARRO,
  RAIO_JOGADOR,
  TICKS_INVULNERAVEL,
  TICKS_LARGADA,
  TICKS_RECARGA_TURBO,
  TICKS_TOMBO,
  TICKS_TURBO,
  VEL_CARRO,
  VEL_PATINETE_CORRIDA,
  VOLTAS_CORRIDA,
} from '../src/engine/rpg/constantes.ts'
import { criarMundo, passoMundo } from '../src/engine/rpg/mundo.ts'

const PARADO: Entrada = { dx: 0, dz: 0, correr: false, interagir: false, voltar: false, socar: false, chutar: false, clicarLivia: false, segurarChute: false }
const rua = CENAS.rua

// Corrida já valendo, sem carros nem pedestres (cada teste põe o que precisa).
function corridaLimpa(): EstadoMundo {
  const e = criarMundo(7)
  comecarCorrida(e)
  e.carros = []
  e.figurantes = []
  for (let i = 0; i < TICKS_LARGADA; i++) passoMundo(e, PARADO)
  expect(e.corrida!.fase).toBe('correndo')
  return e
}

// Piloto que segue os centros dos checkpoints, com turbo sempre que puder.
function piloto(e: EstadoMundo): Entrada {
  const cp = PISTA[e.corrida!.jogador.proximo]!
  const dx = cp.cx - e.jogador.x
  const dz = cp.cz - e.jogador.z
  return { ...PARADO, dx: dx > 0.15 ? 1 : dx < -0.15 ? -1 : 0, dz: dz > 0.15 ? 1 : dz < -0.15 ? -1 : 0, correr: true }
}

function correrTudo(semente: number) {
  const e = criarMundo(semente)
  comecarCorrida(e)
  const c = e.corrida!
  let t = 0
  while (c.fase !== 'resultado' && t < 60 * 600) {
    passoMundo(e, c.fase === 'correndo' ? piloto(e) : PARADO)
    t++
  }
  // Depois da chegada do jogador, os rivais seguem até todos chegarem.
  while (c.rivais.some((r) => r.chegada === null) && t < 60 * 900) {
    passoMundo(e, PARADO)
    t++
  }
  return { e, c }
}

describe('corrida de patinetes', () => {
  it('o A na estação de patinetes começa a corrida, com o jogador e 10 pessoas do elenco no grid', () => {
    const e = criarMundo(3, 'garba')
    // Patinete sorteado passando pela estação derrubaria o jogador antes do A.
    e.figurantes = e.figurantes.filter((f) => !f.veiculo)
    const estacao = rua.solidos.find((s) => s.id === 'estacao_patinetes_1')!
    e.jogador.x = estacao.x + estacao.largura / 2
    e.jogador.z = estacao.z - 0.5
    passoMundo(e, PARADO)
    expect(e.alvo).toMatchObject({ tipo: 'corrida' })
    passoMundo(e, { ...PARADO, interagir: true })
    const c = e.corrida!
    expect(c.fase).toBe('largada')
    expect(c.rivais).toHaveLength(10)
    const ids = c.rivais.map((r) => r.id)
    expect(new Set(ids).size).toBe(10)
    expect(ids).not.toContain('garba')
    for (const id of ids) expect(ELENCO.some((p) => p.id === id)).toBe(true)
    const lugares = [{ x: e.jogador.x, z: e.jogador.z }, ...c.rivais.map((r) => ({ x: r.x, z: r.z }))]
    for (const l of lugares) expect(GRID.some((g) => g.x === l.x && g.z === l.z)).toBe(true)
    expect(new Set(lugares.map((l) => `${l.x}:${l.z}`)).size).toBe(11)
    // Corrida não tem alvo do A nem troca de personagem.
    expect(e.alvo).toBeNull()
    expect(trocarPersonagem(e, 'rici')).toBe(false)
  })

  it('na contagem ninguém sai do lugar; depois dela, a corrida vale', () => {
    const e = criarMundo(4)
    comecarCorrida(e)
    const antes = e.corrida!.rivais.map((r) => [r.x, r.z])
    const jx = e.jogador.x
    for (let i = 0; i < TICKS_LARGADA - 1; i++) passoMundo(e, { ...PARADO, dx: 1 })
    expect(e.corrida!.fase).toBe('largada')
    expect(e.jogador.x).toBe(jx)
    expect(e.corrida!.rivais.map((r) => [r.x, r.z])).toEqual(antes)
    passoMundo(e, PARADO)
    expect(e.corrida!.fase).toBe('correndo')
  })

  it('não gasta o estado.rng: a corrida inteira sem pedestres deixa o sorteio onde estava', () => {
    const e = criarMundo(5)
    e.figurantes = []
    const rng = e.rng
    comecarCorrida(e)
    for (let i = 0; i < 60 * 40; i++) passoMundo(e, e.corrida!.fase === 'correndo' ? piloto(e) : PARADO)
    expect(e.rng).toEqual(rng)
  })

  it('a volta só conta passando pelos checkpoints em ordem; pular um não fecha a volta', () => {
    const e = corridaLimpa()
    const c = e.corrida!
    // Do grid direto para a linha de chegada, de ré: não passou pelo resto.
    e.jogador.x = PISTA[0]!.cx + 1
    e.jogador.z = PISTA[0]!.cz
    for (let i = 0; i < 20; i++) passoMundo(e, { ...PARADO, dx: -1 })
    expect(c.jogador.voltas).toBe(0)
    expect(c.jogador.proximo).toBe(1)
    // Agora em ordem, de checkpoint em checkpoint.
    for (let k = 1; k <= PISTA.length; k++) {
      const cp = PISTA[k % PISTA.length]!
      e.jogador.x = cp.cx - cp.dirX
      e.jogador.z = cp.cz - cp.dirZ
      for (let i = 0; i < 12; i++) passoMundo(e, { ...PARADO, dx: cp.dirX, dz: cp.dirZ })
    }
    expect(c.jogador.voltas).toBe(1)
    expect(c.jogador.proximo).toBe(1)
  })

  it('turbo: o Shift dá alguns segundos mais rápido e só volta depois de 15 s de recarga', () => {
    const e = corridaLimpa()
    const c = e.corrida!
    e.jogador.x = 30
    e.jogador.z = 14
    for (let i = 0; i < 90; i++) passoMundo(e, { ...PARADO, dx: 1 })
    expect(c.vel).toBeCloseTo(VEL_PATINETE_CORRIDA, 6)
    passoMundo(e, { ...PARADO, dx: 1, correr: true })
    expect(c.jogador.turbo).toBe(TICKS_TURBO)
    for (let i = 0; i < 60; i++) passoMundo(e, { ...PARADO, dx: 1, correr: true })
    expect(c.vel).toBeCloseTo(VEL_PATINETE_CORRIDA * FATOR_TURBO, 6)
    for (let i = 0; i < TICKS_TURBO; i++) passoMundo(e, { ...PARADO, dx: 1 })
    expect(c.jogador.turbo).toBe(0)
    expect(c.jogador.recargaTurbo).toBeGreaterThan(TICKS_RECARGA_TURBO - TICKS_TURBO)
    expect(TICKS_RECARGA_TURBO).toBe(15 * 60)
    // Segurar o Shift na recarga não liga.
    e.jogador.x = 30
    while (c.jogador.recargaTurbo > 1) {
      passoMundo(e, { ...PARADO, correr: true })
      expect(c.jogador.turbo).toBe(0)
    }
    passoMundo(e, { ...PARADO, correr: true })
    passoMundo(e, { ...PARADO, correr: true })
    expect(c.jogador.turbo).toBeGreaterThan(0)
  })

  it('bater num carro derruba do patinete e renasce no último checkpoint, invulnerável', () => {
    const e = corridaLimpa()
    const c = e.corrida!
    // Passa pelo checkpoint 1 e vai de encontro a um carro parado na faixa.
    e.jogador.x = PISTA[1]!.cx - 1
    e.jogador.z = 12.5
    for (let i = 0; i < 10; i++) passoMundo(e, { ...PARADO, dx: 1 })
    expect(c.jogador.proximo).toBe(2)
    e.carros = [{ id: 0, faixa: 0, variante: 'azul', x: e.jogador.x + 1.5, xAnterior: e.jogador.x + 1.5, vel: 0, freando: false }]
    let t = 0
    while (e.jogador.tombo === 0 && t < 120) {
      passoMundo(e, { ...PARADO, dx: 1 })
      t++
    }
    expect(e.jogador.tombo).toBeGreaterThan(0)
    expect(c.jogador.quedas).toBe(1)
    expect(c.vel).toBe(0)
    e.carros = []
    for (let i = 0; i < TICKS_TOMBO; i++) passoMundo(e, { ...PARADO, dx: 1 })
    expect(e.jogador.tombo).toBe(0)
    expect(e.jogador.x).toBe(PISTA[1]!.cx)
    expect(e.jogador.z).toBe(PISTA[1]!.cz)
    expect(e.jogador.invulneravel).toBeGreaterThan(TICKS_INVULNERAVEL - 3)
    expect(c.jogador.proximo).toBe(2)
  })

  it('raspão de lado num carro não derruba: a lataria só segura', () => {
    const e = corridaLimpa()
    const c = e.corrida!
    // Carro parado na faixa de cima (z 11,6 a 13,4); o patinete passa colado, 0,1 m por dentro.
    e.carros = [{ id: 0, faixa: 0, variante: 'azul', x: 34, xAnterior: 34, vel: 0, freando: false }]
    e.jogador.x = 30
    e.jogador.z = 13.4 + RAIO_JOGADOR - 0.1
    for (let i = 0; i < 120; i++) passoMundo(e, { ...PARADO, dx: 1 })
    expect(c.jogador.quedas).toBe(0)
    expect(e.jogador.tombo).toBe(0)
  })

  it('atropelar um pedestre derruba os dois', () => {
    const e = corridaLimpa()
    const c = e.corrida!
    e.jogador.x = 40
    e.jogador.z = 14
    e.figurantes = [
      {
        id: 'p',
        visual: 'pedestre',
        elenco: null,
        veiculo: null,
        grupo: 0,
        x: 42,
        z: 14,
        xAnterior: 42,
        zAnterior: 14,
        alvoX: 42,
        alvoZ: 14,
        espera: 9999,
        ticksNoTrajeto: 0,
        dirX: 0,
        dirZ: 1,
        andando: false,
        fasePasso: 0,
        susto: 0,
        tombo: 0,
        tomboX: 0,
        tomboZ: 0,
        posto: null,
      },
    ]
    for (let i = 0; i < 60 && e.jogador.tombo === 0; i++) passoMundo(e, { ...PARADO, dx: 1 })
    expect(e.jogador.tombo).toBeGreaterThan(0)
    expect(e.figurantes[0]!.tombo).toBeGreaterThan(0)
    expect(c.jogador.quedas).toBe(1)
  })

  it('carro parado em cima do lugar de renascer: o rival renasce na linha do outro lado', () => {
    const e = corridaLimpa()
    const cp = PISTA[0]!
    const r = e.corrida!.rivais.find((k) => Math.abs(k.linha) > 0.5)!
    const x = cp.cx + cp.normalX * r.linha
    const z = cp.cz + cp.normalZ * r.linha
    const faixa = FAIXAS_CARROS.findIndex((f) => z > f.z && z < f.z + LARGURA_CARRO)
    expect(faixa).toBeGreaterThanOrEqual(0)
    e.carros = [{ ...criarMundo(7).carros[0]!, faixa, x: x - 2, xAnterior: x - 2, vel: 0 }]
    Object.assign(r, { proximo: 1, tombo: TICKS_TOMBO, tomboX: 0, tomboZ: 0 })
    passoMundo(e, PARADO)
    expect(r.tombo).toBe(0)
    expect(r.x).toBeCloseTo(cp.cx - cp.normalX * r.linha)
    expect(r.z).toBeCloseTo(cp.cz - cp.normalZ * r.linha)
  })

  it('a corrida inteira é determinística, e os 10 rivais terminam as três voltas', () => {
    for (const semente of [1, 2]) {
      const a = correrTudo(semente)
      if (semente === 1) {
        const b = correrTudo(semente)
        expect(a.c.classificacaoFinal).toEqual(b.c.classificacaoFinal)
        expect(a.c.chegadas).toEqual(b.c.chegadas)
      }
      expect(a.c.classificacaoFinal).toHaveLength(11)
      for (const r of a.c.rivais) {
        expect(r.chegada, `${semente}:${r.id}`).not.toBeNull()
        expect(r.voltas).toBeGreaterThanOrEqual(VOLTAS_CORRIDA)
        // Ninguém fica preso: a prova cabe em 3 minutos.
        expect(r.chegada! - a.c.largada).toBeLessThan(60 * 180)
      }
    }
  }, 60_000)

  it('o jogador chegando: resultado, confete na linha de chegada, quem chega depois entra atrás, e o A volta ao mapa', () => {
    const e = corridaLimpa()
    const c = e.corrida!
    c.jogador.voltas = VOLTAS_CORRIDA - 1
    c.jogador.proximo = 0
    e.jogador.x = PISTA[0]!.cx - 1.5
    e.jogador.z = PISTA[0]!.cz
    for (let i = 0; i < 120 && c.fase === 'correndo'; i++) passoMundo(e, { ...PARADO, dx: 1 })
    expect(c.fase).toBe('resultado')
    expect(c.jogador.chegada).not.toBeNull()
    expect(c.classificacaoFinal![0]).toBe('jogador')
    expect(c.classificacaoFinal).toHaveLength(11)
    expect(e.festa).toMatchObject({ cena: 'rua', x: PISTA[0]!.cx, z: PISTA[0]!.cz })
    // Quem chega depois entra atrás do jogador, pela ordem de chegada.
    for (let i = 0; i < 60 * 120 && c.chegadas.length < 11; i++) passoMundo(e, PARADO)
    expect(c.chegadas).toHaveLength(11)
    expect(c.classificacaoFinal).toEqual(c.chegadas)
    expect(c.classificacaoFinal![0]).toBe('jogador')
    passoMundo(e, { ...PARADO, interagir: true })
    expect(e.corrida).toBeNull()
  })

  it('a classificação põe quem andou mais na frente, e sair pela pausa encerra a corrida', () => {
    const e = corridaLimpa()
    for (let i = 0; i < 60 * 5; i++) passoMundo(e, PARADO)
    const ordem = classificacao(e)
    expect(ordem).toHaveLength(11)
    expect(ordem[ordem.length - 1]).toBe('jogador')
    expect(e.corrida!.posicao).toBe(11)
    expect(abandonarCorrida(e)).toBe(true)
    expect(e.corrida).toBeNull()
    expect(abandonarCorrida(e)).toBe(false)
  })
})

describe('quarteirão', () => {
  const asfaltos = [
    { x: QUARTEIRAO.esquerda.x, z: 17, largura: QUARTEIRAO.esquerda.largura, profundidade: QUARTEIRAO.baixo.z + QUARTEIRAO.baixo.profundidade - 17 },
    { x: QUARTEIRAO.direita.x, z: 17, largura: QUARTEIRAO.direita.largura, profundidade: QUARTEIRAO.baixo.z + QUARTEIRAO.baixo.profundidade - 17 },
    { x: QUARTEIRAO.esquerda.x, z: QUARTEIRAO.baixo.z, largura: QUARTEIRAO.direita.x + QUARTEIRAO.direita.largura - QUARTEIRAO.esquerda.x, profundidade: QUARTEIRAO.baixo.profundidade },
  ]

  it('nenhum sólido nas ruas novas, e os checkpoints ficam no asfalto', () => {
    for (const s of rua.solidos) {
      for (const a of asfaltos) {
        const cruza = s.x < a.x + a.largura && s.x + s.largura > a.x && s.z < a.z + a.profundidade && s.z + s.profundidade > a.z
        expect(cruza, s.id).toBe(false)
      }
    }
    for (const cp of PISTA) expect(cp.cz >= 11 && cp.cz <= QUARTEIRAO.baixo.z + QUARTEIRAO.baixo.profundidade).toBe(true)
  })

  it('prédios novos só na parte de cima da tela (além da rua da esquerda), fora dos esconderijos', () => {
    const predios = rua.solidos.filter((s) => s.id.startsWith('predio_quadra_'))
    expect(predios.length).toBeGreaterThanOrEqual(3)
    for (const p of predios) {
      expect(p.x + p.largura).toBeLessThanOrEqual(QUARTEIRAO.esquerda.x - 2)
      expect(p.z).toBeGreaterThan(17)
    }
    // Nenhum prédio depois da rua de baixo nem da rua da direita: ali taparia a corrida.
    for (const s of rua.solidos.filter((s) => s.visual === 'predio')) {
      expect(s.z < QUARTEIRAO.baixo.z && (s.z < 11 || s.x < QUARTEIRAO.direita.x), s.id).toBe(true)
    }
  })

  it('a rua de baixo tem carros nas duas mãos, e pedestres atravessam as ruas do quarteirão', () => {
    const faixasDeBaixo = FAIXAS_CARROS.map((f, i) => ({ ...f, i })).filter((f) => f.z > QUARTEIRAO.baixo.z)
    expect(faixasDeBaixo.map((f) => f.sentido).sort()).toEqual([-1, 1])
    const e = criarMundo(1)
    expect(e.carros.some((c) => faixasDeBaixo.some((f) => f.i === c.faixa))).toBe(true)
    expect(VEL_CARRO).toBeGreaterThan(0)
    const grupos = rua.figurantes ?? []
    expect(grupos.some((g) => g.travessia === 'x')).toBe(true)
    expect(grupos.filter((g) => g.travessia === 'z' && g.area.z > QUARTEIRAO.baixo.z - 3).length).toBeGreaterThanOrEqual(1)
  })

  it('o grid de largada fica livre de sólidos', () => {
    for (const g of GRID) for (const s of rua.solidos) expect(sobrepoe(g.x, g.z, 0.3, s), s.id).toBe(false)
  })
})
