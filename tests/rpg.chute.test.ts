// Futebol com altura: segurar o R carrega a potência (com teto), soltar chuta; o toque curto sai
// rasteiro e o cheio sobe e pode passar por cima do travessão, que não é gol. No ar a bola cai com a
// gravidade, quica perdendo energia e para. Andando, a bola fica presa no pé e vira junto, e a Livia
// ainda rouba. Ela não defende bola alta. Tudo repete igual com a mesma semente.
import { describe, expect, it } from 'vitest'
import { CAMPO, type Entrada, type EstadoMundo } from '../src/engine/rpg/index.ts'
import { forcaDoChute } from '../src/engine/rpg/bola.ts'
import {
  ALTURA_DEFESA_LIVIA,
  ALTURA_TRAVESSAO,
  DIST_PE,
  RAIO_BOLA,
  TICKS_CARGA_CHUTE,
  VEL_CHUTE_MAX,
  VEL_CHUTE_MIN,
} from '../src/engine/rpg/constantes.ts'
import { criarMundo, passoMundo } from '../src/engine/rpg/mundo.ts'

const PARADO: Entrada = { dx: 0, dz: 0, correr: false, interagir: false, voltar: false, socar: false, chutar: false, clicarLivia: false, segurarChute: false }
const CZ = CAMPO.z + CAMPO.profundidade / 2
const LINHA_DIREITA = CAMPO.x + CAMPO.largura
const passo = (e: EstadoMundo, entrada: Partial<Entrada> = {}) => passoMundo(e, { ...PARADO, ...entrada })
const esperar = (e: EstadoMundo, ticks: number) => {
  for (let i = 0; i < ticks; i++) passo(e)
}

// Bola parada a `dist` da linha do gol direito, jogador encostado nela olhando para o gol. Sem a
// Livia no lance, a não ser que o teste a queira, e sem goleiros (rpg.goleiros.test.ts).
function naFrenteDoGol(dist: number, comLivia = false): EstadoMundo {
  const e = criarMundo(7)
  e.figurantes = []
  if (!comLivia) e.livia.recarga = Number.MAX_SAFE_INTEGER
  e.goleiros = []
  e.bola.x = LINHA_DIREITA - dist
  e.bola.z = CZ
  Object.assign(e.jogador, { x: e.bola.x - 0.5, z: CZ, dirX: 1, dirZ: 0 })
  return e
}

// Aperta o R, segura `ticks` ticks no total e solta.
function carregarESoltar(e: EstadoMundo, ticks: number) {
  passo(e, { chutar: true, segurarChute: true })
  for (let i = 1; i < ticks; i++) passo(e, { segurarChute: true })
  passo(e)
}

// Segue a bola até o gol, a saída (espera da volta) ou `limite` ticks; devolve a maior altura.
function seguir(e: EstadoMundo, limite = 400): { fim: 'gol' | 'fora' | 'nada'; alturaMax: number; alturaNaLinha: number | null } {
  let alturaMax = 0
  let alturaNaLinha: number | null = null
  for (let i = 0; i < limite; i++) {
    const antes = e.bola.x
    passo(e)
    alturaMax = Math.max(alturaMax, e.bola.y)
    if (alturaNaLinha === null && antes < LINHA_DIREITA && e.bola.x >= LINHA_DIREITA) alturaNaLinha = e.bola.y
    if (e.bola.ultimoGol) return { fim: 'gol', alturaMax, alturaNaLinha }
    if (e.bola.espera > 0) return { fim: 'fora', alturaMax, alturaNaLinha }
  }
  return { fim: 'nada', alturaMax, alturaNaLinha }
}

describe('chute com potência', () => {
  it('segurar enche a carga até o teto; o jogador anda enquanto carrega', () => {
    const e = naFrenteDoGol(20)
    passo(e, { chutar: true, segurarChute: true })
    expect(e.jogador.carga).toBe(1)
    for (let i = 0; i < 30; i++) passo(e, { segurarChute: true, dx: 1 })
    expect(e.jogador.carga).toBe(31)
    expect(e.jogador.andando).toBe(true)
    for (let i = 0; i < 200; i++) passo(e, { segurarChute: true })
    expect(e.jogador.carga).toBe(TICKS_CARGA_CHUTE)
    passo(e)
    expect(e.jogador.carga).toBe(0)
    expect(e.jogador.potencia).toBe(1)
    expect(e.jogador.chute).toBeGreaterThan(0)
  })

  it('conduzindo, parar e carregar: o pé segura a bola e o chute cheio sai', () => {
    const e = naFrenteDoGol(30)
    for (let i = 0; i < 60; i++) passo(e, { dx: 1 })
    passo(e, { chutar: true, segurarChute: true })
    for (let i = 1; i < TICKS_CARGA_CHUTE; i++) passo(e, { segurarChute: true })
    expect(Math.abs(e.bola.x - e.jogador.x - DIST_PE)).toBeLessThan(0.1)
    expect(Math.abs(e.bola.vx)).toBeLessThan(0.01)
    passo(e)
    const r = seguir(e)
    expect(r.alturaMax).toBeGreaterThan(2)
  })

  it('sem a bola ao alcance, o R não carrega', () => {
    const e = naFrenteDoGol(20)
    e.jogador.x -= 5
    passo(e, { chutar: true, segurarChute: true })
    passo(e, { segurarChute: true })
    expect(e.jogador.carga).toBe(0)
  })

  it('a força cresce com a potência; só a carga alta tira a bola do chão', () => {
    expect(forcaDoChute(0)).toEqual({ vel: VEL_CHUTE_MIN, vy: 0 })
    expect(forcaDoChute(1).vel).toBe(VEL_CHUTE_MAX)
    expect(forcaDoChute(0.4).vy).toBe(0)
    expect(forcaDoChute(0.7).vy).toBeGreaterThan(0)
    expect(forcaDoChute(1).vy).toBeGreaterThan(forcaDoChute(0.7).vy)
  })

  it('toque curto: chute rasteiro, fraco, e entra de perto', () => {
    const e = naFrenteDoGol(8)
    carregarESoltar(e, 1)
    const r = seguir(e)
    expect(r.fim).toBe('gol')
    expect(r.alturaMax).toBe(0)
  })

  it('carga cheia de longe: a bola sobe, passa por cima do travessão e não é gol', () => {
    const e = naFrenteDoGol(16)
    carregarESoltar(e, TICKS_CARGA_CHUTE)
    const r = seguir(e)
    expect(r.fim).toBe('fora')
    expect(r.alturaNaLinha! + 2 * RAIO_BOLA).toBeGreaterThan(ALTURA_TRAVESSAO)
    expect(e.bola.gols).toBe(0)
    expect(e.festa).toBeNull()
  })

  it('carga média sobe um pouco e entra por baixo do travessão', () => {
    const e = naFrenteDoGol(16)
    carregarESoltar(e, 45)
    const r = seguir(e)
    expect(r.fim).toBe('gol')
    expect(r.alturaMax).toBeGreaterThan(0.3)
    expect(r.alturaMax).toBeLessThan(ALTURA_TRAVESSAO)
  })

  it('o chute cheio é mais forte que o toque curto', () => {
    const fraco = naFrenteDoGol(30)
    carregarESoltar(fraco, 1)
    esperar(fraco, 30)
    const forte = naFrenteDoGol(30)
    carregarESoltar(forte, TICKS_CARGA_CHUTE)
    esperar(forte, 30)
    expect(forte.bola.x - fraco.bola.x).toBeGreaterThan(5)
  })

  it('cair, abrir conversa ou socar perde a carga', () => {
    const e = naFrenteDoGol(20)
    passo(e, { chutar: true, segurarChute: true })
    passo(e, { segurarChute: true, socar: true })
    expect(e.jogador.carga).toBe(0)
    passo(e, { segurarChute: true })
    expect(e.jogador.chute).toBe(0)
  })
})

describe('bola no ar', () => {
  it('cai com a gravidade, quica cada vez mais baixo e para no chão', () => {
    const e = naFrenteDoGol(30)
    Object.assign(e.bola, { x: CAMPO.x + 8, y: 3, vy: 0, vx: 0.1, vz: 0 })
    e.jogador.x = CAMPO.x + 2
    const picos: number[] = []
    let pico = 0
    let subindo = false
    for (let i = 0; i < 600; i++) {
      passo(e)
      expect(e.bola.y).toBeGreaterThanOrEqual(0)
      if (e.bola.vy > 0) subindo = true
      if (subindo && e.bola.vy <= 0) {
        picos.push(pico)
        subindo = false
        pico = 0
      }
      pico = Math.max(pico, e.bola.y)
    }
    expect(picos.length).toBeGreaterThanOrEqual(2)
    for (let i = 1; i < picos.length; i++) expect(picos[i]!).toBeLessThan(picos[i - 1]!)
    expect(e.bola.y).toBe(0)
    expect(e.bola.vy).toBe(0)
    expect(e.bola.vx).toBe(0)
  })

  it('bola alta não está ao alcance do pé', () => {
    const e = naFrenteDoGol(20)
    e.bola.y = 1.5
    passo(e)
    expect(e.bola.aoAlcance).toBe(false)
  })
})

describe('condução com a bola no pé', () => {
  it('virando para cada lado, a bola vai para a frente do pé no sentido novo', () => {
    const e = naFrenteDoGol(20)
    const viradas: [number, number][] = [
      [0, 1],
      [-1, 0],
      [0, -1],
      [1, 0],
    ]
    for (let i = 0; i < 30; i++) passo(e, { dx: 1 })
    for (const [dx, dz] of viradas) {
      for (let i = 0; i < 30; i++) passo(e, { dx, dz })
      // A bola fica o passo de um tick à frente do ponto do pé.
      expect(Math.abs(e.bola.x - e.jogador.x - dx * DIST_PE)).toBeLessThan(0.1)
      expect(Math.abs(e.bola.z - e.jogador.z - dz * DIST_PE)).toBeLessThan(0.1)
      expect(e.bola.autor).toBe('jogador')
    }
  })

  it('a Livia ainda rouba a bola presa no pé', () => {
    const e = naFrenteDoGol(20, true)
    Object.assign(e.jogador, { x: CAMPO.x + CAMPO.largura / 2 - 1, dirX: 1, dirZ: 0 })
    Object.assign(e.bola, { x: e.jogador.x + 0.5, z: CZ })
    let roubou = false
    for (let i = 0; i < 900 && !roubou; i++) {
      passo(e, { dx: 1 })
      if (e.bola.autor === 'livia') roubou = true
    }
    expect(roubou).toBe(true)
  })
})

describe('Livia e a altura', () => {
  it('não defende o chute cheio que vai por cima do gol', () => {
    const e = naFrenteDoGol(16, true)
    e.livia.x = LINHA_DIREITA - 0.8
    e.livia.z = CZ
    carregarESoltar(e, TICKS_CARGA_CHUTE)
    const r = seguir(e)
    expect(r.fim).toBe('fora')
    expect(e.livia.defesas).toBe(0)
  })

  it(`bola acima de ${ALTURA_DEFESA_LIVIA} m passa por cima dela`, () => {
    const e = naFrenteDoGol(5, true)
    Object.assign(e.livia, { x: LINHA_DIREITA - 3, z: CZ })
    Object.assign(e.bola, { x: LINHA_DIREITA - 6, y: ALTURA_DEFESA_LIVIA + 0.5, vx: 0.3, vy: 0.02, vz: 0, autor: 'jogador', chutadaEm: e.tick })
    e.jogador.x = CAMPO.x + 2
    for (let i = 0; i < 20; i++) passo(e)
    expect(e.livia.defesas).toBe(0)
    expect(e.bola.autor).toBe('jogador')
  })
})

describe('determinismo', () => {
  it('mesma semente e mesmas entradas, mesma bola com carga, altura e quique', () => {
    const jogar = () => {
      const e = criarMundo(11)
      Object.assign(e.jogador, { x: CAMPO.x + 10, z: CZ, dirX: 1, dirZ: 0 })
      Object.assign(e.bola, { x: CAMPO.x + 10.5, z: CZ })
      for (let i = 0; i < 1800; i++) {
        const fase = Math.floor(i / 70) % 4
        passo(e, { dx: [1, 0, -1, 1][fase]!, dz: [0, 1, 0, -1][fase]!, chutar: i % 97 === 0, segurarChute: i % 97 < 60 })
      }
      return e
    }
    expect(jogar()).toEqual(jogar())
  })
})
