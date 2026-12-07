// Garba, Fábio, Fernanda e Roxa não andam: fora do jogador, cada um fica parado ao lado do quadro
// "Entregas 2026" do ambiente dele, sem sorteio. A troca de personagem para um deles, ou de um deles
// para outro, continua sem sorteio, e ida e volta devolve o mundo de antes.
import { describe, expect, it } from 'vitest'
import { CENAS, type Entrada, type EstadoMundo, type IdCena } from '../src/engine/rpg/index.ts'
import { sobrepoe } from '../src/engine/rpg/colisao.ts'
import { passoPostos } from '../src/engine/rpg/postos.ts'
import { LARGURA_BONECO, RAIO_FIGURANTE, RAIO_NPC, TICKS_SOCO_IMPACTO } from '../src/engine/rpg/constantes.ts'
import { ELENCO, POSTOS_DO_ELENCO } from '../src/engine/rpg/elenco.ts'
import { criarFigurantes, passoFigurantes } from '../src/engine/rpg/figurantes.ts'
import { criarMundo, passoMundo, trocarPersonagem } from '../src/engine/rpg/mundo.ts'
import { criarRng } from '../src/engine/rng.ts'

const PARADO: Entrada = { dx: 0, dz: 0, correr: false, interagir: false, voltar: false, socar: false, chutar: false, clicarLivia: false, segurarChute: false }

const QUADRO_DO_POSTO: Record<string, string> = {
  garba: 'quadro_entregas_loja',
  fabio: 'quadro_entregas_btg',
  fernanda: 'quadro_entregas_pan',
  roxa: 'quadro_entregas_feirao',
}

function entrarEm(e: EstadoMundo, destino: IdCena) {
  if (e.cena === destino) return
  const { c, p } = Object.values(CENAS)
    .flatMap((c) => c.portas.map((p) => ({ c, p })))
    .find(({ p }) => p.destino.cena === destino)!
  e.cena = c.id
  e.jogador.x = p.x + p.largura / 2
  e.jogador.z = p.z + p.profundidade / 2
  passoMundo(e, { ...PARADO, interagir: true })
  expect(e.cena).toBe(destino)
}

const doElenco = (e: EstadoMundo, id: string) => e.figurantes.filter((f) => f.elenco === id)

// Distância da borda do boneco à borda do retângulo.
function folga(x: number, z: number, r: { x: number; z: number; largura: number; profundidade: number }) {
  const fx = Math.max(r.x - x, 0, x - (r.x + r.largura))
  const fz = Math.max(r.z - z, 0, z - (r.z + r.profundidade))
  return Math.max(fx, fz) - RAIO_FIGURANTE
}

function sementeCom(id: string, cena: IdCena): number {
  for (let s = 1; s < 500; s++) if (criarMundo(s).elencoNoMapa[id] === cena) return s
  throw new Error(`nenhuma semente põe ${id} em ${cena}`)
}

function sementeSem(id: string, cena: IdCena): number {
  for (let s = 1; s < 500; s++) if (criarMundo(s).elencoNoMapa[id] !== cena) return s
  throw new Error(`toda semente põe ${id} em ${cena}`)
}

describe('elenco nos postos', () => {
  it('são os quatro pedidos, todos do elenco, cada um num ambiente com quadro de entregas', () => {
    expect(Object.keys(POSTOS_DO_ELENCO).sort()).toEqual(['fabio', 'fernanda', 'garba', 'roxa'])
    expect(POSTOS_DO_ELENCO.garba!.cena).toBe('concessionaria')
    expect(POSTOS_DO_ELENCO.fabio!.cena).toBe('escritorio')
    expect(POSTOS_DO_ELENCO.fernanda!.cena).toBe('escritorio_pan')
    expect(POSTOS_DO_ELENCO.roxa!.cena).toBe('rua')
    for (const id of Object.keys(POSTOS_DO_ELENCO)) expect(ELENCO.some((p) => p.id === id)).toBe(true)
  })

  it.each(Object.keys(POSTOS_DO_ELENCO))('%s: ao lado do quadro, fora dos móveis, longe da porta e sem tapar o quadro na câmera', (id) => {
    const posto = POSTOS_DO_ELENCO[id]!
    const cena = CENAS[posto.cena]
    const quadro = cena.solidos.find((s) => s.id === QUADRO_DO_POSTO[id])!
    expect(quadro.interacao?.tipo).toBe('quadro')
    expect(folga(posto.x, posto.z, quadro)).toBeLessThan(1)
    for (const s of cena.solidos) expect(sobrepoe(posto.x, posto.z, RAIO_FIGURANTE, s), s.id).toBe(false)
    for (const p of cena.portas) expect(folga(posto.x, posto.z, p), p.id).toBeGreaterThan(2)
    for (const n of cena.npcs) expect(Math.max(Math.abs(n.x - posto.x), Math.abs(n.z - posto.z)), n.id).toBeGreaterThan(RAIO_NPC + RAIO_FIGURANTE)
    // Na câmera (1, 1, 1), o horizontal da tela é x − z: o boneco não cruza a faixa do quadro.
    const cantos = [quadro.x - quadro.z, quadro.x + quadro.largura - quadro.z, quadro.x - quadro.z - quadro.profundidade, quadro.x + quadro.largura - quadro.z - quadro.profundidade]
    const [esq, dir] = [Math.min(...cantos), Math.max(...cantos)]
    const meio = posto.x - posto.z
    expect(meio + LARGURA_BONECO / 2 < esq || meio - LARGURA_BONECO / 2 > dir).toBe(true)
  })

  it.each(Object.keys(POSTOS_DO_ELENCO))('%s: fora do jogador, fica parado no posto, só nesta cena, com o nome dele', (id) => {
    const posto = POSTOS_DO_ELENCO[id]!
    const e = criarMundo(7)
    expect(e.elencoNoMapa[id]).toBeUndefined()
    entrarEm(e, posto.cena)
    expect(doElenco(e, id)).toHaveLength(1)
    const f = doElenco(e, id)[0]!
    expect(f).toMatchObject({ id: `elenco_${id}`, visual: id, elenco: id, x: posto.x, z: posto.z, dirX: posto.dirX, dirZ: posto.dirZ })
    for (let t = 0; t < 1800; t++) {
      passoMundo(e, PARADO)
      expect(f).toMatchObject({ x: posto.x, z: posto.z, andando: false })
    }
    for (const outra of Object.keys(CENAS) as IdCena[]) {
      if (outra === posto.cena) continue
      entrarEm(e, outra)
      expect(doElenco(e, id)).toHaveLength(0)
    }
  })

  it('quem está jogando não aparece no próprio posto', () => {
    const e = criarMundo(7, 'garba')
    entrarEm(e, 'concessionaria')
    expect(doElenco(e, 'garba')).toHaveLength(0)
  })

  it('o posto não gasta o rng: nem para nascer, nem parado', () => {
    const p = { id: 'garba', visual: 'garba', ...POSTOS_DO_ELENCO.garba! }
    const a = criarRng(5)
    const b = criarRng(5)
    criarFigurantes(CENAS.concessionaria, a)
    const figurantes = criarFigurantes(CENAS.concessionaria, b, [], [], [p])
    expect(b).toEqual(a)
    const so = figurantes.filter((f) => f.posto)
    for (let t = 0; t < 600; t++) {
      passoFigurantes(so, CENAS.concessionaria, b)
      passoPostos(so, CENAS.concessionaria)
    }
    expect(b).toEqual(a)
  })

  it('leva soco, cai e volta para o posto, virado como antes', () => {
    const e = criarMundo(7)
    entrarEm(e, 'concessionaria')
    const posto = POSTOS_DO_ELENCO.garba!
    const f = doElenco(e, 'garba')[0]!
    Object.assign(e.jogador, { x: posto.x, z: posto.z + 0.7, dirX: 0, dirZ: -1 })
    passoMundo(e, { ...PARADO, socar: true })
    for (let t = 1; t < TICKS_SOCO_IMPACTO; t++) passoMundo(e, PARADO)
    expect(f.tombo).toBe(1)
    for (let t = 0; t < 600; t++) passoMundo(e, PARADO)
    expect(f).toMatchObject({ tombo: 0, x: posto.x, z: posto.z, dirX: posto.dirX, dirZ: posto.dirZ, andando: false })
  })
})

describe('troca com quem tem posto', () => {
  it('trocando para ele, sai do posto; o antigo continua com a cena dele no mapa', () => {
    const s = sementeSem('rici', 'concessionaria')
    const e = criarMundo(s, 'rici')
    entrarEm(e, 'concessionaria')
    const mapa = { ...e.elencoNoMapa }
    expect(trocarPersonagem(e, 'garba')).toBe(true)
    expect(doElenco(e, 'garba')).toHaveLength(0)
    expect(doElenco(e, 'rici')).toHaveLength(0)
    expect(e.elencoNoMapa).toEqual(mapa)
  })

  it('se o antigo anda nesta cena, assume o boneco do posto ali mesmo e sai andando', () => {
    const s = sementeCom('rici', 'concessionaria')
    const e = criarMundo(s, 'rici')
    entrarEm(e, 'concessionaria')
    const posto = POSTOS_DO_ELENCO.garba!
    trocarPersonagem(e, 'garba')
    const rici = doElenco(e, 'rici')
    expect(rici).toHaveLength(1)
    expect(rici[0]).toMatchObject({ id: 'elenco_rici', visual: 'rici', x: posto.x, z: posto.z, posto: null })
    let afastou = 0
    for (let t = 0; t < 1800; t++) {
      passoMundo(e, PARADO)
      afastou = Math.max(afastou, Math.abs(rici[0]!.x - posto.x) + Math.abs(rici[0]!.z - posto.z))
    }
    expect(afastou).toBeGreaterThan(1)
  })

  it('deixando de ser ele, volta para o posto: aparece lá, ou vem andando de onde o novo estava', () => {
    const posto = POSTOS_DO_ELENCO.garba!
    const longe = criarMundo(sementeSem('rici', 'concessionaria'), 'garba')
    entrarEm(longe, 'concessionaria')
    trocarPersonagem(longe, 'rici')
    expect(doElenco(longe, 'garba')[0]).toMatchObject({ x: posto.x, z: posto.z, andando: false })

    const perto = criarMundo(sementeCom('rici', 'concessionaria'), 'garba')
    entrarEm(perto, 'concessionaria')
    for (let t = 0; t < 600; t++) passoMundo(perto, PARADO)
    const { x, z } = doElenco(perto, 'rici')[0]!
    trocarPersonagem(perto, 'rici')
    expect(doElenco(perto, 'rici')).toHaveLength(0)
    const garba = doElenco(perto, 'garba')[0]!
    expect(garba).toMatchObject({ x, z })
    for (let t = 0; t < 1800; t++) passoMundo(perto, PARADO)
    expect(garba).toMatchObject({ x: posto.x, z: posto.z, dirX: posto.dirX, dirZ: posto.dirZ, andando: false })
  })

  it('ida e volta devolve o mundo inteiro de antes, em todas as combinações', () => {
    const pares: [string, string][] = [
      ['rici', 'garba'],
      ['garba', 'rici'],
      ['garba', 'roxa'],
      ['roxa', 'garba'],
      ['rici', 'rogerio'],
      ['fabio', 'fernanda'],
    ]
    for (const cena of ['concessionaria', 'rua', 'escritorio', 'escritorio_pan'] as IdCena[]) {
      for (const [a, b] of pares) {
        for (const s of [sementeCom(a === 'rici' ? 'rici' : 'rogerio', cena), sementeSem('rici', cena), 3]) {
          const e = criarMundo(s, a)
          entrarEm(e, cena)
          for (let t = 0; t < 120; t++) passoMundo(e, PARADO)
          const antes = structuredClone(e)
          expect(trocarPersonagem(e, b)).toBe(true)
          expect(trocarPersonagem(e, a)).toBe(true)
          expect(e, `${a} → ${b} → ${a} em ${cena}, semente ${s}`).toEqual(antes)
        }
      }
    }
  })

  it('é determinística e não gasta o rng', () => {
    const a = criarMundo(11, 'rici')
    const b = criarMundo(11, 'rici')
    entrarEm(a, 'concessionaria')
    entrarEm(b, 'concessionaria')
    const rng = structuredClone(a.rng)
    trocarPersonagem(a, 'garba')
    trocarPersonagem(b, 'garba')
    expect(a.rng).toEqual(rng)
    for (let t = 0; t < 600; t++) {
      passoMundo(a, PARADO)
      passoMundo(b, PARADO)
    }
    expect(a).toEqual(b)
  })
})
