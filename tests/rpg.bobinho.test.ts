// Roda de bobinho e placar do jogo "Lívia vs Você". A Livia pega a bola e, com os três
// companheiros, troca passes com o jogador no meio; ele rouba no passe ou no pé de quem a segura.
// Depois de TOQUES_RODA passes, a bola volta para ela, que parte para o gol esquerdo. O placar
// conta os gols de cada time (gol contra para o outro) e quem chega a GOLS_PARA_VENCER vence.
import { describe, expect, it } from 'vitest'
import pt from '../src/locales/pt/jogo.json'
import en from '../src/locales/en/jogo.json'
import es from '../src/locales/es/jogo.json'
import {
  avancarReplayRpg,
  CAMPO,
  criarGravadorRpg,
  criarReplayRpg,
  ELENCO,
  ESCONDERIJOS,
  placarNaTela,
  VISUAIS_COMPANHEIROS,
  type Entrada,
  type EstadoMundo,
} from '../src/engine/rpg/index.ts'
import {
  ALCANCE_ROUBO,
  GOLS_PARA_VENCER,
  TICKS_FIM_DE_JOGO,
  TICKS_RECARGA_ROUBO,
  TICKS_SOCO_IMPACTO,
  TICKS_TOMBO,
  TOQUES_RODA,
  VEL_PASSE,
} from '../src/engine/rpg/constantes.ts'
import { criarMundo, passoMundo } from '../src/engine/rpg/mundo.ts'
import { APARENCIAS } from '../src/features/rpg/visual/paleta.ts'

const PARADO: Entrada = { dx: 0, dz: 0, correr: false, interagir: false, voltar: false, socar: false, chutar: false, clicarLivia: false, segurarChute: false }
const CX = CAMPO.x + CAMPO.largura / 2
const CZ = CAMPO.z + CAMPO.profundidade / 2
const LINHA_DIREITA = CAMPO.x + CAMPO.largura

const passo = (e: EstadoMundo, entrada: Partial<Entrada> = {}) => passoMundo(e, { ...PARADO, ...entrada })
const esperar = (e: EstadoMundo, ticks: number) => {
  for (let i = 0; i < ticks; i++) passo(e)
}
const sinal = (v: number) => (v > 0.15 ? 1 : v < -0.15 ? -1 : 0)
const abs = (v: number) => (v < 0 ? -v : v)

// Sem figurantes e sem goleiros (o rng só anda com eles; as regras dos goleiros estão em
// rpg.goleiros.test.ts). O jogador conduz andando para a direita até a Livia roubar e começar a roda.
function naRoda(semente = 7, desvio = 0): EstadoMundo {
  const e = criarMundo(semente)
  e.figurantes = []
  e.goleiros = []
  Object.assign(e.jogador, { x: CX - 1 + (desvio % 5) * 0.3, z: CZ - 2 + (desvio % 4), dirX: 1, dirZ: 0 })
  for (let i = 0; i < 900 && !e.roda.ativa; i++) passo(e, { dx: 1 })
  return e
}

function membro(e: EstadoMundo, i: number) {
  return i === 0 ? e.livia : e.companheiros[i - 1]!
}

// Bot: corre para quem vai receber o passe; com a bola num pé, corre para a bola.
function bobinhoEsperto(e: EstadoMundo): Partial<Entrada> {
  const r = e.roda
  const alvo = r.para !== null ? membro(e, r.para) : e.bola
  return { dx: sinal(alvo.x - e.jogador.x), dz: sinal(alvo.z - e.jogador.z), correr: true }
}

// Até a roda acabar: 'roubou', 'livia' (a bola voltou para ela depois dos toques) ou 'nada'.
function jogarRoda(e: EstadoMundo, entrada: (e: EstadoMundo) => Partial<Entrada>, limite = 1500): 'roubou' | 'livia' | 'nada' {
  for (let i = 0; i < limite && e.roda.ativa; i++) passo(e, entrada(e))
  if (e.roda.ativa) return 'nada'
  return e.roda.ultimaRoubada === e.tick ? 'roubou' : e.livia.ataca ? 'livia' : 'nada'
}

// Campo sem ninguém no lance: a Livia não toca na bola, sem companheiros e sem goleiros.
function campoVazio(): EstadoMundo {
  const e = criarMundo(7)
  e.figurantes = []
  e.goleiros = []
  e.companheiros = []
  e.livia.recarga = Number.MAX_SAFE_INTEGER
  Object.assign(e.jogador, { x: CX, z: CZ - 4, dirX: 1, dirZ: 0 })
  return e
}

// Bola rolando para dentro de um gol, com `autor`; espera o gol e a bola voltar ao centro.
function gol(e: EstadoMundo, lado: 'esquerdo' | 'direito', autor: 'jogador' | 'livia') {
  const x = lado === 'direito' ? LINHA_DIREITA - 1 : CAMPO.x + 1
  Object.assign(e.bola, { x, z: CZ, vx: lado === 'direito' ? 0.3 : -0.3, vz: 0, y: 0, vy: 0, espera: 0, solta: 0, autor })
  const antes = e.bola.ultimoGol?.tick ?? -1
  for (let i = 0; i < 60 && (e.bola.ultimoGol?.tick ?? -1) === antes; i++) passo(e)
  expect(e.bola.ultimoGol?.tick).not.toBe(antes)
}

function voltarAoCentro(e: EstadoMundo) {
  for (let i = 0; i < TICKS_FIM_DE_JOGO + 10 && e.bola.espera > 0; i++) passo(e)
  expect(e.bola.espera).toBe(0)
}

describe('companheiros da Livia', () => {
  it('são três, do time dela, sem escudo nem marca; não são do elenco e não escondem cartão', () => {
    const e = criarMundo()
    expect(e.companheiros).toHaveLength(3)
    expect(e.companheiros.map((c) => c.visual)).toEqual(VISUAIS_COMPANHEIROS)
    for (const visual of VISUAIS_COMPANHEIROS) {
      expect(ELENCO.some((p) => p.id === visual)).toBe(false)
      const a = APARENCIAS[visual]!
      // As cores do uniforme da Livia (como o goleiro de verde), sem estampa, logo nem marca.
      expect(a).toMatchObject({ camisa: APARENCIAS.livia!.camisa, calca: APARENCIAS.livia!.calca, meiao: APARENCIAS.livia!.meiao, golaV: APARENCIAS.livia!.golaV, detalhe: null })
      expect(a.estampa ?? a.estampaChamas ?? a.logoPeito ?? a.bone ?? null).toBeNull()
    }
    expect(ESCONDERIJOS.some((s) => s.id.startsWith('companheiro'))).toBe(false)
    expect(e.cartoes).toEqual(criarMundo().cartoes)
  })

  it('fora da roda acompanham a Livia, dentro do campo, e não tocam na bola', () => {
    const e = criarMundo(7)
    e.figurantes = []
    e.livia.recarga = Number.MAX_SAFE_INTEGER
    Object.assign(e.bola, { x: CX - 6, z: CZ + 3 })
    for (let i = 0; i < 600; i++) {
      passo(e)
      for (const c of e.companheiros) {
        expect(c.x).toBeGreaterThanOrEqual(CAMPO.x)
        expect(c.x).toBeLessThanOrEqual(CAMPO.x + CAMPO.largura)
        expect(c.z).toBeGreaterThanOrEqual(CAMPO.z)
        expect(c.z).toBeLessThanOrEqual(CAMPO.z + CAMPO.profundidade)
        expect(c.modo).toBe('apoio')
      }
    }
    expect(e.roda.ativa).toBe(false)
    expect(e.bola.autor).toBeNull()
    // Perto dela: a menos de duas vezes o raio da roda.
    for (const c of e.companheiros) expect(Math.max(abs(c.x - e.livia.x), abs(c.z - e.livia.z))).toBeLessThan(8)
  })

  it('o A não conversa com eles: não viram alvo', () => {
    const e = criarMundo(7)
    e.figurantes = []
    const c = e.companheiros[0]!
    Object.assign(e.jogador, { x: c.x - 0.8, z: c.z, dirX: 1, dirZ: 0 })
    e.livia.recarga = Number.MAX_SAFE_INTEGER
    passo(e)
    expect(e.alvo?.id ?? '').not.toMatch(/companheiro/)
  })
})

describe('roda de bobinho', () => {
  it('a Livia rouba de quem conduz: começa a roda, e a bola anda de verdade de pé em pé', () => {
    const e = naRoda()
    expect(e.roda.ativa).toBe(true)
    expect(e.livia.modo).toBe('roda')
    expect(e.livia.ataca).toBeNull()
    // Cada um numa vaga diferente.
    expect(new Set(e.roda.vagas).size).toBe(4)
    const recebidos = new Set<number>()
    let x = e.bola.x
    let z = e.bola.z
    let rapido = 0
    for (let i = 0; i < 1500 && e.roda.ativa; i++) {
      passo(e)
      // A bola nunca salta: anda no máximo o passe por tick.
      expect(Math.max(abs(e.bola.x - x), abs(e.bola.z - z))).toBeLessThanOrEqual(VEL_PASSE + 1e-9)
      x = e.bola.x
      z = e.bola.z
      if (Math.max(abs(e.bola.vx), abs(e.bola.vz)) > VEL_PASSE * 0.8) rapido += 1
      if (e.roda.com !== null) recebidos.add(e.roda.com)
    }
    expect(rapido).toBeGreaterThan(0)
    // Os três companheiros tocaram na bola, e ela voltou para a Livia no fim.
    expect([...recebidos].sort()).toEqual([1, 2, 3])
    expect(e.livia.ataca).toBe('esquerdo')
  })

  it(`sem roubada, depois de ${TOQUES_RODA} toques a bola volta para a Livia, que parte para o gol esquerdo e marca`, () => {
    const e = naRoda()
    expect(jogarRoda(e, () => ({}))).toBe('livia')
    expect(e.roda.toques).toBeGreaterThanOrEqual(TOQUES_RODA)
    expect(e.roda.roubadas).toBe(0)
    expect(e.livia.ataca).toBe('esquerdo')
    for (let i = 0; i < 900 && !e.bola.ultimoGol; i++) passo(e)
    expect(e.bola.ultimoGol).toMatchObject({ lado: 'esquerdo', autor: 'livia', contra: false })
    expect(e.placar).toMatchObject({ livia: 1, jogador: 0 })
  })

  it('roubada no passe: o jogador na linha intercepta, a roda acaba e a bola fica com ele', () => {
    const e = naRoda()
    // Espera um passe sair e põe o jogador na frente da bola, na linha dele.
    for (let i = 0; i < 300 && !(e.roda.com === null && e.roda.para !== null && e.roda.toques > 0); i++) passo(e)
    const b = e.bola
    const v = Math.max(abs(b.vx), abs(b.vz))
    Object.assign(e.jogador, { x: b.x + (b.vx / v) * 2.5, z: b.z + (b.vz / v) * 2.5 })
    for (let i = 0; i < 30 && e.roda.ativa; i++) passo(e)
    expect(e.roda).toMatchObject({ ativa: false, roubadas: 1, com: null, para: null })
    expect(e.roda.ultimaRoubada).toBe(e.tick)
    expect(e.bola).toMatchObject({ autor: 'jogador', vx: 0, vz: 0 })
    expect(e.livia.recarga).toBe(TICKS_RECARGA_ROUBO)
    expect(e.livia.ataca).toBeNull()
  })

  it('roubada no pé: chegando em quem segura a bola, o jogador a toma', () => {
    const e = naRoda()
    for (let i = 0; i < 300 && !(e.roda.com !== null && e.roda.com > 0 && e.bola.solta === 0); i++) passo(e)
    const b = e.bola
    Object.assign(e.jogador, { x: b.x - ALCANCE_ROUBO * 0.8, z: b.z })
    passo(e)
    expect(e.roda.ativa).toBe(false)
    expect(e.roda.roubadas).toBe(1)
    expect(e.bola.autor).toBe('jogador')
  })

  it('depois da roubada, a bola é dele: conduz, e a Livia não toca nela na recarga', () => {
    const e = naRoda()
    expect(jogarRoda(e, bobinhoEsperto)).toBe('roubou')
    for (let i = 0; i < TICKS_RECARGA_ROUBO - 1; i++) {
      passo(e, { dx: -1, correr: true })
      expect(e.bola.autor).toBe('jogador')
      expect(e.roda.ativa).toBe(false)
    }
  })

  it('é vencível: correndo para quem vai receber, rouba antes dos toques em boa parte das partidas; parado, nunca', () => {
    let roubos = 0
    for (let s = 1; s <= 20; s++) {
      const esperto = naRoda(s, s)
      if (jogarRoda(esperto, bobinhoEsperto) === 'roubou') roubos += 1
      const parado = naRoda(s, s)
      expect(jogarRoda(parado, () => ({}))).toBe('livia')
    }
    expect(roubos).toBeGreaterThanOrEqual(8)
    expect(roubos).toBeLessThan(20)
  })

  it('caído, o companheiro não segura a bola: ela fica sem dono e outro vai buscá-la', () => {
    const e = naRoda()
    for (let i = 0; i < 300 && !(e.roda.com !== null && e.roda.com > 0); i++) passo(e)
    const i = e.roda.com!
    e.companheiros[i - 1]!.tombo = 1
    passo(e)
    expect(e.roda.ativa).toBe(true)
    expect(e.roda.com).not.toBe(i)
    expect(e.roda.para).not.toBe(i)
    expect(e.roda.para).not.toBeNull()
  })

  it('o soco derruba o companheiro, como um goleiro: não é roubada, e ele levanta e volta a jogar', () => {
    const e = naRoda()
    e.jogador.x = CAMPO.x + 2
    const c = e.companheiros[0]!
    // Encostado nele, do lado de fora da roda, virado para ele, até o impacto do soco.
    const encostar = () => Object.assign(e.jogador, { x: c.x - 0.7, z: c.z, dirX: 1, dirZ: 0 })
    encostar()
    passo(e, { socar: true })
    for (let k = 1; k < TICKS_SOCO_IMPACTO && c.tombo === 0; k++) {
      encostar()
      passo(e)
    }
    expect(c.tombo).toBeGreaterThan(0)
    expect(c.modo).toBe('caida')
    expect(e.roda.roubadas).toBe(0)
    e.jogador.x = CAMPO.x + 1
    e.jogador.z = CAMPO.z + 1
    esperar(e, TICKS_TOMBO + 1)
    expect(c.tombo).toBe(0)
    expect(c.modo).not.toBe('caida')
  })

  it('fora da rua, a roda acaba', () => {
    const e = naRoda()
    e.cena = 'agencia'
    passo(e)
    expect(e.roda.ativa).toBe(false)
    expect(e.roda.roubadas).toBe(0)
  })

  it('sem companheiro de pé, a Livia vai direto para o gol, como antes', () => {
    const e = criarMundo(7)
    e.figurantes = []
    e.goleiros = []
    for (const c of e.companheiros) c.tombo = 1
    Object.assign(e.jogador, { x: CX - 1, z: CZ, dirX: 1, dirZ: 0 })
    for (let i = 0; i < 400 && e.bola.autor !== 'livia'; i++) passo(e, { dx: 1 })
    expect(e.roda.ativa).toBe(false)
    expect(e.livia.ataca).toBe('esquerdo')
  })

  it('não gasta o rng: a roda inteira sem lance no gol deixa o gerador igual', () => {
    const e = naRoda(11)
    const rng = structuredClone(e.rng)
    for (let i = 0; i < 1500 && e.roda.ativa; i++) passo(e)
    expect(e.livia.ataca).toBe('esquerdo')
    expect(e.rng).toEqual(rng)
  })

  it('o replay refaz a roda igual: mesmo log, mesmo mundo', () => {
    const vivo = criarMundo(5)
    const gravador = criarGravadorRpg()
    // Da calçada ao campo, conduz até a Livia roubar e faz o bobinho correndo atrás de quem recebe.
    const entradas: Entrada[] = []
    const jogar = (entrada: Partial<Entrada>) => {
      const completa = { ...PARADO, ...entrada }
      gravador.passo(vivo.tick, completa)
      entradas.push(completa)
      passoMundo(vivo, completa)
    }
    for (let i = 0; i < 600 && vivo.jogador.z < 19.6; i++) jogar({ dz: 1 })
    for (let i = 0; i < 114; i++) jogar({ dx: 1, correr: true })
    for (let i = 0; i < 900 && vivo.jogador.z < vivo.bola.z; i++) jogar({ dz: 1, correr: true })
    for (let i = 0; i < 400 && !vivo.roda.ativa; i++) jogar({ dx: -1 })
    expect(vivo.roda.ativa).toBe(true)
    for (let i = 0; i < 600; i++) jogar(vivo.roda.ativa ? bobinhoEsperto(vivo) : { dx: -1, correr: i % 2 === 0 })
    // O replay para no último comando: este fecha o log no último tick.
    jogar({ correr: !entradas.at(-1)!.correr })
    const replay = criarReplayRpg(5, vivo.personagem, gravador.log)
    avancarReplayRpg(replay, gravador.log, entradas.length)
    expect(replay.estado.tick).toBe(vivo.tick)
    expect(replay.estado.roda).toEqual(vivo.roda)
    expect(replay.estado.companheiros).toEqual(vivo.companheiros)
    expect(replay.estado.bola).toEqual(vivo.bola)
    expect(replay.estado.placar).toEqual(vivo.placar)
  })
})

describe('placar Lívia vs Você', () => {
  it('cada gol soma para quem ataca aquele gol; o gol contra conta para o outro time', () => {
    const e = campoVazio()
    gol(e, 'direito', 'jogador')
    expect(e.placar).toMatchObject({ jogador: 1, livia: 0 })
    voltarAoCentro(e)
    gol(e, 'esquerdo', 'livia')
    expect(e.placar).toMatchObject({ jogador: 1, livia: 1 })
    voltarAoCentro(e)
    // Contra do jogador (no gol esquerdo): é da Livia.
    gol(e, 'esquerdo', 'jogador')
    expect(e.bola.ultimoGol).toMatchObject({ contra: true, autor: 'jogador' })
    expect(e.placar).toMatchObject({ jogador: 1, livia: 2 })
    voltarAoCentro(e)
    // Contra da Livia (no gol direito): é do jogador.
    gol(e, 'direito', 'livia')
    expect(e.placar).toMatchObject({ jogador: 2, livia: 2, fim: null })
  })

  it(`quem fizer ${GOLS_PARA_VENCER} primeiro vence: vitória com confete no jogador; depois, o placar zera e a bola volta ao centro`, () => {
    const e = campoVazio()
    for (let n = 0; n < GOLS_PARA_VENCER - 1; n++) {
      gol(e, 'direito', 'jogador')
      voltarAoCentro(e)
      gol(e, 'esquerdo', 'livia')
      voltarAoCentro(e)
    }
    expect(e.placar).toMatchObject({ jogador: GOLS_PARA_VENCER - 1, livia: GOLS_PARA_VENCER - 1, fim: null })
    gol(e, 'direito', 'jogador')
    const fim = e.tick
    expect(e.placar).toMatchObject({ jogador: GOLS_PARA_VENCER, vitorias: 1, derrotas: 0 })
    expect(e.placar.fim).toEqual({ tick: fim, vencedor: 'jogador', jogador: GOLS_PARA_VENCER, livia: GOLS_PARA_VENCER - 1 })
    expect(e.festa).toEqual({ cena: 'rua', x: e.jogador.x, z: e.jogador.z, tick: fim })
    expect(e.bola.espera).toBe(TICKS_FIM_DE_JOGO)
    // Durante a mensagem, o placar fica 5 x 4 na tela.
    esperar(e, TICKS_FIM_DE_JOGO - 1)
    expect(e.placar).toMatchObject({ jogador: GOLS_PARA_VENCER, livia: GOLS_PARA_VENCER - 1 })
    expect(placarNaTela(e)).toBe(true)
    passo(e)
    expect(e.placar).toMatchObject({ jogador: 0, livia: 0, vitorias: 1 })
    expect(e.placar.fim?.tick).toBe(fim)
    expect(e.bola).toMatchObject({ x: CX, z: CZ, vx: 0, vz: 0, espera: 0 })
  })

  it(`a Livia chegando a ${GOLS_PARA_VENCER}: derrota, sem confete`, () => {
    const e = campoVazio()
    for (let n = 0; n < GOLS_PARA_VENCER; n++) {
      gol(e, 'esquerdo', 'livia')
      if (n < GOLS_PARA_VENCER - 1) voltarAoCentro(e)
    }
    expect(e.placar.fim).toMatchObject({ vencedor: 'livia', livia: GOLS_PARA_VENCER, jogador: 0 })
    expect(e.placar).toMatchObject({ derrotas: 1, vitorias: 0 })
    expect(e.festa).toBeNull()
    voltarAoCentro(e)
    expect(e.placar).toMatchObject({ jogador: 0, livia: 0 })
  })

  it('o fim de jogo repete igual: mesmas entradas, mesmo placar e mesmo tick', () => {
    const jogar = () => {
      const e = campoVazio()
      for (let n = 0; n < GOLS_PARA_VENCER; n++) {
        gol(e, n % 2 === 0 ? 'direito' : 'esquerdo', 'jogador')
        voltarAoCentro(e)
      }
      for (let n = 0; n < 3; n++) {
        gol(e, 'direito', 'jogador')
        voltarAoCentro(e)
      }
      return { placar: e.placar, tick: e.tick, bola: e.bola }
    }
    const a = jogar()
    expect(a.placar.fim?.vencedor).toBe('jogador')
    expect(jogar()).toEqual(a)
  })

  it('aparece com o jogador no campo ou com o jogo rolando; fora do campo, com 0 x 0, não', () => {
    const e = campoVazio()
    expect(placarNaTela(e)).toBe(true)
    e.jogador.z = CAMPO.z - 3
    expect(placarNaTela(e)).toBe(false)
    gol(e, 'direito', 'jogador')
    expect(placarNaTela(e)).toBe(true)
    e.cena = 'agencia'
    expect(placarNaTela(e)).toBe(false)
  })

  it.each([
    ['pt', pt],
    ['en', en],
    ['es', es],
  ] as const)('%s: o nome Lívia no placar é igual nos três idiomas', (_, idioma) => {
    expect(idioma.rpg.futebol.placar.livia).toBe('Lívia')
  })
})
