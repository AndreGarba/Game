// Goleiros: um em cada gol (verde no direito, que o jogador ataca; preto no esquerdo, que a Livia
// ataca), acompanham a bola sem sair da boca do gol, defendem metade das bolas que iam entrar (o
// sorteio sai do `estado.rng`, um número por lance), inclusive as da Livia, caem com o soco e no chão
// não defendem, tiram a bola parada na frente deles e não fecham caminho.
import { describe, expect, it } from 'vitest'
import pt from '../src/locales/pt/jogo.json'
import en from '../src/locales/en/jogo.json'
import es from '../src/locales/es/jogo.json'
import { BOCA_GOL, CAMPO, type Entrada, type EstadoMundo, type Goleiro } from '../src/engine/rpg/index.ts'
import { RAIO_GOLEIRO, TICKS_SOCO_IMPACTO, TICKS_TOMBO, TICKS_VOLTA_GOL } from '../src/engine/rpg/constantes.ts'
import { planoDoGoleiro, VISUAL_GOLEIRO_PRETO, VISUAL_GOLEIRO_VERDE } from '../src/engine/rpg/goleiros.ts'
import { criarMundo, passoMundo } from '../src/engine/rpg/mundo.ts'
import { proximo } from '../src/engine/rng.ts'

const PARADO: Entrada = { dx: 0, dz: 0, correr: false, interagir: false, voltar: false, socar: false, chutar: false, clicarLivia: false, segurarChute: false }
const CX = CAMPO.x + CAMPO.largura / 2
const CZ = CAMPO.z + CAMPO.profundidade / 2
const LINHA_DIREITA = CAMPO.x + CAMPO.largura
const passo = (e: EstadoMundo, entrada: Partial<Entrada> = {}) => passoMundo(e, { ...PARADO, ...entrada })
const esperar = (e: EstadoMundo, ticks: number) => {
  for (let i = 0; i < ticks; i++) passo(e)
}

// Rua sem figurantes (o rng só anda com os goleiros) e com a Livia fora do lance.
function campo(semente = 7): EstadoMundo {
  const e = criarMundo(semente)
  e.figurantes = []
  e.livia.recarga = Number.MAX_SAFE_INTEGER
  return e
}

const esquerdo = (e: EstadoMundo): Goleiro => e.goleiros.find((g) => g.lado === 'esquerdo')!
const direito = (e: EstadoMundo): Goleiro => e.goleiros.find((g) => g.lado === 'direito')!

// Bola parada a `dist` da linha do gol `lado`, `desvio` em z do centro, e o jogador encostado nela
// olhando para o gol.
function prepararChute(e: EstadoMundo, lado: 'esquerdo' | 'direito', dist: number, desvio: number) {
  const sinal = lado === 'direito' ? 1 : -1
  const linha = lado === 'direito' ? LINHA_DIREITA : CAMPO.x
  const x = linha - sinal * dist
  Object.assign(e.bola, { x, z: CZ + desvio, vx: 0, vz: 0, y: 0, vy: 0, espera: 0, solta: 0, autor: null, chutadaEm: null })
  Object.assign(e.jogador, { x: x - sinal * 0.45, z: CZ + desvio, dirX: sinal, dirZ: 0, chute: 0, carga: 0 })
}

// Chuta (toque curto) e espera o lance acabar: defesa, gol ou nada.
function chutar(e: EstadoMundo, g: Goleiro): 'defesa' | 'gol' | 'nada' {
  const defesas = g.defesas
  const tickGol = e.bola.ultimoGol?.tick
  passo(e, { chutar: true })
  for (let i = 0; i < 200; i++) {
    passo(e)
    if (g.defesas > defesas) return 'defesa'
    if (e.bola.ultimoGol && e.bola.ultimoGol.tick !== tickGol) return 'gol'
  }
  return 'nada'
}

describe('goleiros', () => {
  it('um em cada gol, na frente da linha e entre as traves: verde no direito, preto no esquerdo', () => {
    const e = criarMundo()
    expect(e.goleiros).toHaveLength(2)
    expect(direito(e)).toMatchObject({ visual: VISUAL_GOLEIRO_VERDE, x: planoDoGoleiro('direito'), z: CZ, modo: 'meta', defesas: 0, vazados: 0 })
    expect(esquerdo(e)).toMatchObject({ visual: VISUAL_GOLEIRO_PRETO, x: planoDoGoleiro('esquerdo'), z: CZ, modo: 'meta' })
    expect(planoDoGoleiro('esquerdo')).toBeGreaterThan(CAMPO.x)
    expect(planoDoGoleiro('direito')).toBeLessThan(LINHA_DIREITA)
  })

  it('acompanham a bola em z sem sair da boca do gol, com a partida rolando', () => {
    const e = criarMundo(5)
    e.figurantes = []
    Object.assign(e.jogador, { x: CX, z: CZ })
    for (let i = 0; i < 60 * 60; i++) {
      const fase = Math.floor(i / 70) % 8
      passo(e, { dx: [1, 1, 0, -1, -1, -1, 0, 1][fase]!, dz: [0, 1, 1, 1, 0, -1, -1, -1][fase]!, correr: fase % 2 === 0, chutar: i % 37 === 0 })
      for (const g of e.goleiros) {
        if (g.tombo > 0) continue
        expect(g.z, `tick ${i}`).toBeGreaterThanOrEqual(CZ - BOCA_GOL / 2 + RAIO_GOLEIRO)
        expect(g.z, `tick ${i}`).toBeLessThanOrEqual(CZ + BOCA_GOL / 2 - RAIO_GOLEIRO)
      }
    }
    // Bola parada fora do centro: o goleiro vai para o meio do caminho entre ela e o centro do gol.
    const g = direito(e)
    Object.assign(e.bola, { x: LINHA_DIREITA - 6, z: CZ + 2, vx: 0, vz: 0, y: 0, vy: 0, espera: 0 })
    e.jogador.x = CX - 10
    e.livia.recarga = Number.MAX_SAFE_INTEGER
    e.roda.ativa = false
    e.companheiros = []
    esperar(e, 120)
    expect(g.z).toBeCloseTo(CZ + 1, 5)
    expect(g.x).toBeCloseTo(planoDoGoleiro('direito'), 5)
  })

  it('defende perto de 50% das bolas que iam entrar, em volume, e é vencível', () => {
    const e = campo(2026)
    const g = direito(e)
    const resultado = { defesa: 0, gol: 0, nada: 0 }
    for (let i = 0; i < 600; i++) {
      prepararChute(e, 'direito', 4 + (i % 5), ((i % 7) - 3) * 0.5)
      resultado[chutar(e, g)] += 1
    }
    // Todo chute ia entrar e passou pelo sorteio: ou ele defendeu, ou foi gol.
    expect(resultado.nada).toBe(0)
    expect(g.defesas + g.vazados).toBe(600)
    expect(resultado.defesa).toBe(g.defesas)
    expect(resultado.gol).toBe(g.vazados)
    const taxa = g.defesas / 600
    expect(taxa).toBeGreaterThan(0.45)
    expect(taxa).toBeLessThan(0.55)
  })

  it('a taxa fica perto de 50% em várias sementes, e cada semente tem defesa e gol', () => {
    let defesas = 0
    let total = 0
    for (let semente = 1; semente <= 40; semente++) {
      const e = campo(semente)
      const g = direito(e)
      for (let i = 0; i < 12; i++) {
        prepararChute(e, 'direito', 5, 0)
        chutar(e, g)
      }
      expect(g.defesas, `semente ${semente}`).toBeGreaterThan(0)
      expect(g.vazados, `semente ${semente}`).toBeGreaterThan(0)
      defesas += g.defesas
      total += g.defesas + g.vazados
    }
    expect(total).toBe(40 * 12)
    expect(defesas / total).toBeGreaterThan(0.43)
    expect(defesas / total).toBeLessThan(0.57)
  })

  it('o sorteio é um número do estado.rng por bola que ia entrar; chute para fora não sorteia', () => {
    const e = campo(9)
    const g = direito(e)
    const esperado = structuredClone(e.rng)
    // Para fora da trave: passa sem sorteio.
    prepararChute(e, 'direito', 5, BOCA_GOL / 2 + 1)
    expect(chutar(e, g)).toBe('nada')
    expect(e.rng).toEqual(esperado)
    // No gol: exatamente um número, e o resultado é o desse número.
    prepararChute(e, 'direito', 5, 0)
    const sorteio = proximo(esperado)
    expect(chutar(e, g)).toBe(sorteio < 0.5 ? 'defesa' : 'gol')
    expect(e.rng).toEqual(esperado)
  })

  it('a defesa devolve a bola para o campo, sem mudar o autor, e o lance não vira gol', () => {
    for (let semente = 1; semente < 50; semente++) {
      const e = campo(semente)
      const g = direito(e)
      prepararChute(e, 'direito', 5, 0)
      if (chutar(e, g) !== 'defesa') continue
      expect(e.bola.vx).toBeLessThan(0)
      expect(e.bola.x).toBeLessThan(planoDoGoleiro('direito'))
      expect(e.bola.autor).toBe('jogador')
      expect(g.ultimaDefesa).toBe(e.tick)
      esperar(e, 60)
      expect(e.bola.ultimoGol).toBeNull()
      return
    }
    throw new Error('nenhuma defesa em 50 sementes')
  })

  it('defende também os chutes da Livia, no gol esquerdo, perto de 50%; o gol dela conta para ela', () => {
    const e = campo(31)
    const g = esquerdo(e)
    let gols = 0
    for (let i = 0; i < 300; i++) {
      Object.assign(e.bola, { x: CAMPO.x + 6, z: CZ + ((i % 5) - 2) * 0.6, vx: -0.34, vz: 0, y: 0, vy: 0, espera: 0, solta: 30, autor: 'livia', chutadaEm: null })
      e.jogador.x = CX + 10
      const tickGol = e.bola.ultimoGol?.tick
      for (let t = 0; t < 120; t++) {
        passo(e)
        if (e.bola.ultimoGol && e.bola.ultimoGol.tick !== tickGol) {
          gols += 1
          break
        }
      }
    }
    expect(g.defesas + g.vazados).toBe(300)
    expect(gols).toBe(g.vazados)
    expect(e.livia.gols).toBe(gols)
    expect(e.bola.ultimoGol).toMatchObject({ lado: 'esquerdo', autor: 'livia', contra: false })
    expect(g.defesas / 300).toBeGreaterThan(0.42)
    expect(g.defesas / 300).toBeLessThan(0.58)
  })

  it('gol do jogador no goleiro de preto é gol contra', () => {
    const e = campo(4)
    const g = esquerdo(e)
    for (let i = 0; i < 40 && !e.bola.ultimoGol; i++) {
      prepararChute(e, 'esquerdo', 5, 0)
      chutar(e, g)
    }
    expect(e.bola.ultimoGol).toMatchObject({ lado: 'esquerdo', autor: 'jogador', contra: true })
    expect(e.bola.gols).toBe(0)
    expect(e.livia.gols).toBe(1)
    expect(e.festa).toBeNull()
  })

  it('o soco o derruba: no chão não defende nem sorteia (o gol vale); levanta e volta para o gol', () => {
    const e = campo(7)
    const g = direito(e)
    Object.assign(e.jogador, { x: g.x - 0.7, z: g.z, dirX: 1, dirZ: 0 })
    passo(e, { socar: true })
    esperar(e, TICKS_SOCO_IMPACTO)
    expect(g.modo).toBe('caida')
    expect(g.tombo).toBeGreaterThan(0)
    while (e.jogador.soco > 0) passo(e)
    const rng = structuredClone(e.rng)
    prepararChute(e, 'direito', 4, 1.5)
    expect(chutar(e, g)).toBe('gol')
    expect(e.rng).toEqual(rng)
    expect(g.defesas + g.vazados).toBe(0)
    esperar(e, TICKS_TOMBO + TICKS_VOLTA_GOL)
    expect(g.tombo).toBe(0)
    expect(g.modo).toBe('meta')
    expect(g.x).toBeCloseTo(planoDoGoleiro('direito'), 5)
  })

  it('bola parada entre ele e a linha: tira para o campo, sem sorteio', () => {
    const e = campo(7)
    e.jogador.x = CX - 10
    const rng = structuredClone(e.rng)
    Object.assign(e.bola, { x: planoDoGoleiro('direito') + 0.2, z: CZ + 1, vx: 0, vz: 0 })
    passo(e)
    expect(e.bola.vx).toBeLessThan(0)
    expect(e.bola.x).toBeLessThan(planoDoGoleiro('direito'))
    expect(e.rng).toEqual(rng)
    esperar(e, 120)
    expect(e.bola.ultimoGol).toBeNull()
  })

  it('com a bola esperando voltar ao centro, ficam no centro do gol', () => {
    const e = campo(7)
    for (const g of e.goleiros) g.z = CZ + 2
    e.bola.espera = 200
    esperar(e, 90)
    for (const g of e.goleiros) expect(g.z).toBeCloseTo(CZ, 5)
  })

  it('não fecham caminho: o jogador passa por cima deles', () => {
    const e = campo(7)
    const g = direito(e)
    Object.assign(e.jogador, { x: g.x - 1.5, z: CZ })
    Object.assign(e.bola, { x: CX, z: CAMPO.z + 2 })
    for (let i = 0; i < 40; i++) passo(e, { dx: 1 })
    expect(e.jogador.x).toBeGreaterThan(g.x + 0.5)
  })

  it('mesma semente e mesmas entradas, mesmos goleiros', () => {
    const jogar = () => {
      const e = criarMundo(3)
      Object.assign(e.jogador, { x: CX + 6, z: CZ })
      for (let i = 0; i < 1500; i++) passo(e, { dx: i % 300 < 200 ? 1 : -1, dz: i % 90 < 30 ? 1 : 0, correr: i % 300 < 150, chutar: i % 41 === 0 })
      return { goleiros: e.goleiros, bola: e.bola, rng: e.rng }
    }
    expect(jogar()).toEqual(jogar())
  })

  it.each([
    ['pt', pt, 'Gol contra!! O que você está fazendo?'],
    ['en', en, null],
    ['es', es, null],
  ] as const)('%s: a mensagem do gol contra existe', (_, idioma, texto) => {
    expect(idioma.rpg.futebol.golContra.length).toBeGreaterThan(0)
    expect(idioma.rpg.futebol.defesaGoleiro.length).toBeGreaterThan(0)
    if (texto) expect(idioma.rpg.futebol.golContra).toBe(texto)
  })
})
