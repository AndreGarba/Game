// Bote: o R sem a bola no pé estica a perna para roubar; segurado, o jogador vai sozinho atrás da
// bola e dá botes seguidos. Com a bola no pé, o R continua sendo o chute com potência.
import { describe, expect, it } from 'vitest'
import {
  avancarReplayRpg,
  CAMPO,
  COMANDOS_RPG,
  criarGravadorRpg,
  criarReplayRpg,
  type Entrada,
  type EstadoMundo,
} from '../src/engine/rpg/index.ts'
import {
  ALCANCE_BOTE,
  ALCANCE_ROUBO,
  TICKS_BOTE,
  TICKS_BOTE_INICIO,
  TICKS_RECARGA_BOTE,
  VEL_BOTE,
} from '../src/engine/rpg/constantes.ts'
import { criarMundo, passoMundo } from '../src/engine/rpg/mundo.ts'

const PARADO: Entrada = { dx: 0, dz: 0, correr: false, interagir: false, voltar: false, socar: false, chutar: false, clicarLivia: false, segurarChute: false }
const CX = CAMPO.x + CAMPO.largura / 2
const CZ = CAMPO.z + CAMPO.profundidade / 2

const passo = (e: EstadoMundo, entrada: Partial<Entrada> = {}) => passoMundo(e, { ...PARADO, ...entrada })
const tocarR = (e: EstadoMundo) => passo(e, { chutar: true, segurarChute: true })

// Sem figurantes e sem goleiros: o rng só anda com eles.
function campo(semente = 7): EstadoMundo {
  const e = criarMundo(semente)
  e.figurantes = []
  e.goleiros = []
  return e
}

// O jogador conduz andando para a direita até a Livia roubar e começar a roda (como em rpg.bobinho).
function naRoda(semente: number, desvio: number): EstadoMundo {
  const e = campo(semente)
  Object.assign(e.jogador, { x: CX - 1 + (desvio % 5) * 0.3, z: CZ - 2 + (desvio % 4), dirX: 1, dirZ: 0 })
  for (let i = 0; i < 900 && !e.roda.ativa; i++) passo(e, { dx: 1 })
  return e
}

// Até a roda acabar: se roubou e em quantos ticks.
function jogarRoda(e: EstadoMundo, entrada: (e: EstadoMundo, i: number) => Partial<Entrada>) {
  const inicio = e.tick
  for (let i = 0; i < 1500 && e.roda.ativa; i++) passo(e, entrada(e, i))
  return { roubou: !e.roda.ativa && e.roda.ultimaRoubada === e.tick, ticks: e.tick - inicio }
}

const PARTIDAS = 60
function taxa(entrada: (e: EstadoMundo, i: number) => Partial<Entrada>) {
  let roubos = 0
  let ticks = 0
  let rodas = 0
  for (let k = 0; k < PARTIDAS; k++) {
    const e = naRoda(1 + k, k)
    if (!e.roda.ativa) continue
    rodas += 1
    const r = jogarRoda(e, entrada)
    if (r.roubou) {
      roubos += 1
      ticks += r.ticks
    }
  }
  return { rodas, roubos, segundosAteRoubar: roubos > 0 ? ticks / roubos / 60 : Infinity }
}

describe('bote (R sem a bola)', () => {
  it('estica a perna deslizando para a frente, acaba em TICKS_BOTE e tem recarga curta', () => {
    const e = campo()
    e.livia.recarga = Number.MAX_SAFE_INTEGER
    Object.assign(e.jogador, { x: CX - 8, z: CZ, dirX: 1, dirZ: 0 })
    const x0 = e.jogador.x
    tocarR(e)
    expect(e.jogador.bote).toBe(1)
    expect(e.jogador.carga).toBe(0)
    for (let i = 1; i < TICKS_BOTE; i++) {
      expect(e.jogador.bote).toBeGreaterThan(0)
      expect(e.jogador.andando).toBe(false)
      passo(e)
    }
    expect(e.jogador.bote).toBe(0)
    expect(e.jogador.recargaBote).toBe(TICKS_RECARGA_BOTE)
    expect(e.jogador.x - x0).toBeGreaterThan(VEL_BOTE * 5)
    // Na recarga, outro R não começa outro bote.
    tocarR(e)
    expect(e.jogador.bote).toBe(0)
    for (let i = 0; i < TICKS_RECARGA_BOTE; i++) passo(e)
    tocarR(e)
    expect(e.jogador.bote).toBe(1)
  })

  it('com a bola no pé, fora de disputa, o R continua sendo o chute com potência', () => {
    const e = campo()
    e.livia.recarga = Number.MAX_SAFE_INTEGER
    Object.assign(e.jogador, { x: CX - 8, z: CZ, dirX: 1, dirZ: 0 })
    Object.assign(e.bola, { x: CX - 7.5, z: CZ, vx: 0, vz: 0 })
    tocarR(e)
    expect(e.jogador.carga).toBe(1)
    expect(e.jogador.bote).toBe(0)
  })

  it('fora da rua, o R não faz nada', () => {
    const e = campo()
    e.cena = 'agencia'
    tocarR(e)
    expect(e.jogador.bote).toBe(0)
  })

  it('no bote, rouba o passe da roda mais longe que o roubo normal', () => {
    const e = naRoda(7, 0)
    expect(e.roda.ativa).toBe(true)
    // Bola parada no pé de quem segura, entre o roubo normal e o do bote.
    const m = e.companheiros[0]!
    e.roda.com = 1
    e.roda.para = null
    e.roda.segura = 0
    Object.assign(e.bola, { x: m.x, z: m.z, vx: 0, vz: 0, solta: 0 })
    // Na abertura da janela (TICKS_BOTE_INICIO), o deslize andou dois ticks.
    const d = (ALCANCE_ROUBO + ALCANCE_BOTE) / 2
    Object.assign(e.jogador, { x: m.x - d - VEL_BOTE * (TICKS_BOTE_INICIO - 1), z: m.z, dirX: 0, dirZ: 1 })
    m.tombo = 0
    tocarR(e)
    expect(e.jogador.bote).toBe(1)
    // Virou para a bola e deslizou até ela.
    expect(e.jogador).toMatchObject({ dirX: 1, dirZ: 0 })
    for (let i = 0; i < TICKS_BOTE && e.roda.ativa; i++) passo(e)
    expect(e.roda.ativa).toBe(false)
    expect(e.jogador.bote).toBe(TICKS_BOTE_INICIO)
    expect(e.bola.x - e.jogador.x).toBeGreaterThan(ALCANCE_ROUBO)
    expect(e.roda.roubadas).toBe(1)
    expect(e.bola.autor).toBe('jogador')
  })

  it('tira a bola da Livia correndo para o gol', () => {
    const e = campo(3)
    e.companheiros = []
    Object.assign(e.livia, { x: CX + 4, z: CZ })
    Object.assign(e.bola, { x: CX + 3.6, z: CZ })
    Object.assign(e.jogador, { x: CX + 6, z: CZ + 3 })
    for (let i = 0; i < 60 && !e.livia.ataca; i++) passo(e)
    expect(e.livia.ataca).toBe('esquerdo')
    // Na frente dela, no caminho do gol: o bote rouba mesmo com o `solta` da condução.
    Object.assign(e.jogador, { x: e.bola.x - 1.6, z: e.bola.z, dirX: 1, dirZ: 0 })
    expect(e.bola.solta).toBeGreaterThan(0)
    tocarR(e)
    for (let i = 0; i < TICKS_BOTE && e.roda.roubadas === 0; i++) passo(e)
    expect(e.roda.roubadas).toBe(1)
    expect(e.livia.ataca).toBeNull()
    expect(e.bola.autor).toBe('jogador')
  })

  it('com a bola solta, sem disputa, o bote não conta roubo', () => {
    const e = campo()
    e.livia.recarga = Number.MAX_SAFE_INTEGER
    Object.assign(e.jogador, { x: CX - 8, z: CZ, dirX: 1, dirZ: 0 })
    Object.assign(e.bola, { x: CX - 7, z: CZ, vx: 0, vz: 0 })
    e.jogador.recargaBote = 0
    passo(e, { chutar: true, segurarChute: true, dx: 0 })
    // Ao alcance do pé: é o chute, não o bote.
    expect(e.jogador.carga).toBe(1)
    for (let i = 0; i < TICKS_BOTE; i++) passo(e)
    expect(e.roda.roubadas).toBe(0)
  })
})

describe('auto-bote (R segurado sem a bola)', () => {
  it('vai sozinho atrás da bola, correndo; o direcional manda; soltar o R para', () => {
    const e = campo()
    e.livia.recarga = Number.MAX_SAFE_INTEGER
    Object.assign(e.jogador, { x: CX - 8, z: CZ, dirX: 0, dirZ: 1 })
    Object.assign(e.bola, { x: CX - 2, z: CZ, vx: 0, vz: 0 })
    passo(e, { segurarChute: true })
    expect(e.jogador).toMatchObject({ andando: true, correndo: true, dirX: 1, dirZ: 0 })
    const x = e.jogador.x
    passo(e, { segurarChute: true, dx: -1 })
    expect(e.jogador.x).toBeLessThan(x)
    passo(e)
    expect(e.jogador.andando).toBe(false)
    // Chegou na bola solta: para com ela no pé.
    for (let i = 0; i < 300; i++) passo(e, { segurarChute: true })
    expect(e.jogador.andando).toBe(false)
    expect(Math.max(Math.abs(e.bola.x - e.jogador.x), Math.abs(e.bola.z - e.jogador.z))).toBeLessThan(1)
    expect(e.roda.roubadas).toBe(0)
  })

  it('na roda, rouba em pouco tempo, mas não sempre (taxa medida em 60 rodas)', () => {
    const segurando = taxa(() => ({ segurarChute: true }))
    const parado = taxa(() => ({}))
    // Medido no rpg-36: segurando o R parado, rouba em 48 de 60 rodas (80%), em 1,65 s em média;
    // sem o R, parado, nunca.
    expect(segurando.rodas).toBe(PARTIDAS)
    expect(segurando.roubos / segurando.rodas).toBeGreaterThan(0.6)
    expect(segurando.roubos / segurando.rodas).toBeLessThan(0.95)
    expect(segurando.segundosAteRoubar).toBeLessThan(3)
    expect(parado.roubos).toBe(0)
  })

  it('não gasta o rng', () => {
    const e = naRoda(5, 2)
    const rng = structuredClone(e.rng)
    jogarRoda(e, () => ({ segurarChute: true }))
    expect(e.rng).toEqual(rng)
  })

  it('o replay refaz os botes igual', () => {
    const direto = campo(11)
    const gravador = criarGravadorRpg()
    const roteiro = (t: number): Partial<Entrada> => (t < 200 ? { dx: 1 } : t % 90 < 60 ? { segurarChute: true, chutar: t % 90 === 0 } : { dx: t % 180 < 90 ? 1 : -1 })
    Object.assign(direto.jogador, { x: CX - 1, z: CZ - 2, dirX: 1, dirZ: 0 })
    const inicio = structuredClone(direto)
    let botes = 0
    for (let t = 0; t < 1200; t++) {
      const entrada = { ...PARADO, ...roteiro(t), ...(t === 1199 ? { voltar: true } : {}) }
      gravador.passo(direto.tick, entrada)
      passoMundo(direto, entrada)
      if (direto.jogador.bote === 1) botes += 1
    }
    expect(botes).toBeGreaterThan(3)
    expect(gravador.log.at(-1)).toEqual([inicio.tick + 1199, COMANDOS_RPG.indexOf('voltar')])
    const replay = criarReplayRpg(11, inicio.personagem, gravador.log)
    // O replay começa do mundo criado; aqui o teste mexeu no jogador e nos figurantes antes.
    Object.assign(replay.estado, structuredClone(inicio))
    avancarReplayRpg(replay, gravador.log, 1200)
    expect(replay.estado.jogador).toEqual(direto.jogador)
    expect(replay.estado.bola).toEqual(direto.bola)
    expect(replay.estado.roda).toEqual(direto.roda)
    expect(replay.estado.livia).toEqual(direto.livia)
  })
})
