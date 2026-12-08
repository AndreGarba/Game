import { criarRng } from '../rng.ts'
import { passoBaloes, soltarBaloes } from './baloes.ts'
import { bolaAoAlcance, chutarBola, criarBola, mirarNaBola, passoBola, sentidoDaBola } from './bola.ts'
import { caixaDoCarro, caixasDosCarros, criarCarros, passoCarros } from './carros.ts'
import { conversarComLivia, criarLivia, derrubarLivia, FALAS_LIVIA, ID_LIVIA, liviaDePe, passoLivia } from './livia.ts'
import { criarGoleiros, derrubarGoleiro, goleiroDePe, passoGoleiros } from './goleiros.ts'
import { bolaEmDisputa, companheiroDePe, criarCompanheiros, criarPlacar, criarRoda, derrubarCompanheiro, passoRoda } from './roda.ts'
import { criarManifestantes, passoManifestantes } from './manifestantes.ts'
import { criarMichael, derrubarMichael, entrarMichael, gritarMichael, ID_MICHAEL, michaelDePe, passoMichael } from './michael.ts'
import { chaveDoEsconderijo, ehEsconderijo, ehMesaDaCaneta, esconderCartoes, revistar } from './cartoes.ts'
import { CENA_INICIAL, CENAS, POSICAO_INICIAL } from './cenas.ts'
import { comecarCorrida, passoCorrida } from './corrida.ts'
import { bloqueios, moverCaixa } from './colisao.ts'
import {
  ALCANCE_DOMINIO,
  ALCANCE_INTERACAO,
  ALCANCE_MICHAEL,
  ALCANCE_SOCO,
  COS_LEQUE_SOCO,
  DIST_AUTO_BOTE,
  DIST_PERSEGUIR,
  FATOR_DIAGONAL,
  PASSO_ANDANDO,
  PASSO_CORRENDO,
  RAIO_FIGURANTE,
  RAIO_JOGADOR,
  RAIO_MICHAEL,
  RAIO_NPC,
  SEMENTE_PADRAO,
  TICKS_CANETA,
  TICKS_INVULNERAVEL,
  TICKS_RECARGA_SOCO,
  TICKS_SOCO,
  TICKS_SOCO_IMPACTO,
  TICKS_CARGA_CHUTE,
  TICKS_CHUTE,
  TICKS_CHUTE_IMPACTO,
  TICKS_SUSTO_PATINETE,
  TICKS_BOTE,
  TICKS_BOTE_ESTICA,
  TICKS_RECARGA_BOTE,
  VEL_ANDAR,
  VEL_BOTE,
  VEL_CORRER,
  VERSAO_MUNDO,
} from './constantes.ts'
import { ELENCO, espalharElenco, personagemDoElenco, PERSONAGEM_PADRAO, POSTOS_DO_ELENCO, postoDoElenco } from './elenco.ts'
import { criarFigurantes, figuranteNoPosto, fixarNoPosto, norma, passoFigurantes, type PessoaNoPosto } from './figurantes.ts'
import { passoPostos } from './postos.ts'
import { arrastoDoTick, avancarTombo, derrubar } from './tombo.ts'
import type { Alvo, Cena, Companheiro, Entrada, EstadoMundo, Figurante, Goleiro, IdCena, Interacao, Retangulo, Tombo } from './tipos.ts'

export { faseDoTombo } from './tombo.ts'

// Passo fixo do mundo: `passoMundo(estado, entrada)` avança exatamente um tick e muda `estado`
// no lugar. Só aritmética básica, como o motor do template: o mesmo log de entradas dá sempre o
// mesmo mundo, em qualquer aparelho.

export const ENTRADA_PARADA: Entrada = { dx: 0, dz: 0, correr: false, interagir: false, voltar: false, socar: false, chutar: false, clicarLivia: false, segurarChute: false }

// O elenco que não está sendo jogado e anda nesta cena, para entrar entre os figurantes.
function elencoNaCena(elencoNoMapa: Record<string, IdCena>, personagem: string, cena: IdCena) {
  return Object.keys(elencoNoMapa)
    .filter((id) => id !== personagem && elencoNoMapa[id] === cena)
    .map((id) => ({ id, visual: personagemDoElenco(id).visual }))
}

function pessoaNoPosto(id: string): PessoaNoPosto | null {
  const posto = postoDoElenco(id)
  return posto ? { id, visual: personagemDoElenco(id).visual, x: posto.x, z: posto.z, dirX: posto.dirX, dirZ: posto.dirZ } : null
}

// Os do elenco com posto nesta cena, menos quem está sendo jogado.
function postosNaCena(personagem: string, cena: IdCena): PessoaNoPosto[] {
  return Object.keys(POSTOS_DO_ELENCO)
    .filter((id) => id !== personagem && POSTOS_DO_ELENCO[id]!.cena === cena)
    .map((id) => pessoaNoPosto(id)!)
}

function figurantesDaCena(estado: Pick<EstadoMundo, 'rng' | 'elencoNoMapa' | 'personagem'>, cena: IdCena, carros: Retangulo[]) {
  return criarFigurantes(CENAS[cena], estado.rng, elencoNaCena(estado.elencoNoMapa, estado.personagem, cena), carros, postosNaCena(estado.personagem, cena))
}

export function criarMundo(semente = SEMENTE_PADRAO, personagem = PERSONAGEM_PADRAO): EstadoMundo {
  const escolhido = personagemDoElenco(personagem)
  const rng = criarRng(semente)
  // Ordem fixa no rng: cartões, a cena de cada personagem não escolhido, figurantes.
  const cartoes = esconderCartoes(rng)
  const elencoNoMapa = espalharElenco(rng)
  const carros = criarCarros()
  const caixas = carros.map(caixaDoCarro)
  const livia = criarLivia()
  const estado: EstadoMundo = {
    versao: VERSAO_MUNDO,
    tick: 0,
    cena: CENA_INICIAL,
    jogador: {
      visual: escolhido.visual,
      ...POSICAO_INICIAL,
      andando: false,
      correndo: false,
      fasePasso: 0,
      tombo: 0,
      tomboX: 0,
      tomboZ: 0,
      invulneravel: 0,
      soco: 0,
      recargaSoco: 0,
      chute: 0,
      carga: 0,
      potencia: 0,
      bote: 0,
      recargaBote: 0,
      fino: 0,
    },
    alvo: null,
    dialogo: null,
    trocasDeCena: 0,
    rng,
    figurantes: figurantesDaCena({ rng, elencoNoMapa, personagem: escolhido.id }, CENA_INICIAL, CENA_INICIAL === 'rua' ? caixas : []),
    npcsDerrubados: {},
    cartoes,
    personagem: escolhido.id,
    elencoNoMapa,
    quadro: null,
    baloes: [],
    proximoBalao: 1,
    festa: null,
    bola: criarBola(),
    livia,
    goleiros: criarGoleiros(),
    companheiros: criarCompanheiros(livia),
    roda: criarRoda(),
    placar: criarPlacar(),
    carros,
    buzina: null,
    manifestantes: criarManifestantes(),
    protesto: false,
    caneta: null,
    corrida: null,
    michael: criarMichael(),
  }
  entrarMichael(estado)
  return estado
}

/**
 * Troca o personagem jogado sem sair do lugar: cena, posição, direção, cartões, tempo e o resto do
 * estado ficam como estão; muda só quem o jogador é. Sem sorteio: a mesma troca no mesmo estado dá
 * sempre o mesmo mapa, e ida e volta devolve o de antes.
 * - Entre dois que andam, os dois trocam de cena em `elencoNoMapa`: o antigo vai para onde o novo
 *   andava (e, se o novo estava nesta cena, assume o boneco dele ali mesmo, na mesma posição).
 * - Quem tem posto (`POSTOS_DO_ELENCO`) não tem cena no mapa: deixando de ser o jogador, volta para
 *   o posto; virando o jogador, sai dele. O que anda continua com a cena dele em `elencoNoMapa`
 *   (o jogador também tem a sua), então nada muda no mapa.
 * Devolve false (e não mexe em nada) para id desconhecido ou para quem já está sendo jogado.
 */
export function trocarPersonagem(estado: EstadoMundo, id: string): boolean {
  const novo = ELENCO.find((p) => p.id === id)
  // Na corrida, o pelotão saiu do elenco sem quem joga: trocar ali poria a mesma pessoa duas vezes.
  if (!novo || novo.id === estado.personagem || estado.corrida) return false
  const antigo = personagemDoElenco(estado.personagem)
  const m = estado.elencoNoMapa
  const cenaDoNovo = m[novo.id]
  const cenaDoAntigo = m[antigo.id]
  if (cenaDoNovo && cenaDoAntigo) {
    m[antigo.id] = cenaDoNovo
    m[novo.id] = cenaDoAntigo
  }
  // Nesta cena, o boneco do novo sai e o antigo aparece se for daqui: no lugar do boneco do novo,
  // ou, se não havia, no posto dele ou onde o jogador está.
  const postoDoAntigo = pessoaNoPosto(antigo.id)
  const ficaAqui = postoDoAntigo ? postoDoElenco(antigo.id)!.cena === estado.cena : m[antigo.id] === estado.cena
  const i = estado.figurantes.findIndex((f) => f.elenco === novo.id)
  const figurante = estado.figurantes[i]
  if (figurante && ficaAqui) {
    figurante.id = `elenco_${antigo.id}`
    figurante.visual = antigo.visual
    figurante.elenco = antigo.id
    if (postoDoAntigo) fixarNoPosto(figurante, postoDoAntigo)
    else figurante.posto = null
  } else if (figurante) {
    estado.figurantes.splice(i, 1)
  } else if (ficaAqui) {
    const j = estado.jogador
    const p = postoDoAntigo ?? { id: antigo.id, visual: antigo.visual, x: j.x, z: j.z, dirX: j.dirX, dirZ: j.dirZ }
    const f = figuranteNoPosto(CENAS[estado.cena], p)
    if (!postoDoAntigo) f.posto = null
    estado.figurantes.push(f)
  }
  estado.personagem = novo.id
  estado.jogador.visual = novo.visual
  return true
}

export function cenaAtual(estado: EstadoMundo): Cena {
  return CENAS[estado.cena]
}

function sinal(n: number): number {
  return n > 0 ? 1 : n < 0 ? -1 : 0
}

// O jogador bate nos carros como num sólido (eles param antes dele, então nunca o empurram).
function mover(estado: EstadoMundo, cena: Cena, passoX: number, passoZ: number) {
  const j = estado.jogador
  const novo = moverCaixa(cena, [...bloqueios(cena), ...caixasDosCarros(estado)], RAIO_JOGADOR, j.x, j.z, passoX, passoZ)
  j.x = novo.x
  j.z = novo.z
}

// Distância ao quadrado entre a borda do jogador e o retângulo (0 se encostado ou dentro).
function distancia2(x: number, z: number, r: Retangulo): number {
  const fx = Math.max(r.x - (x + RAIO_JOGADOR), 0, x - RAIO_JOGADOR - (r.x + r.largura))
  const fz = Math.max(r.z - (z + RAIO_JOGADOR), 0, z - RAIO_JOGADOR - (r.z + r.profundidade))
  return fx * fx + fz * fz
}

interface Candidato {
  alvo: Alvo
  interacao: Interacao
  d2: number
}

// Só o que está ao alcance do A: fora dele, nenhum candidato chega a ser escolhido.
function candidatos(estado: EstadoMundo, cena: Cena, x: number, z: number): Candidato[] {
  const limite = ALCANCE_INTERACAO * ALCANCE_INTERACAO
  const saida: Candidato[] = []
  for (const p of cena.portas) {
    const d2 = distancia2(x, z, p)
    if (d2 > limite) continue
    saida.push({ alvo: { id: p.id, tipo: 'porta', destino: p.destino.cena }, interacao: { tipo: 'porta', destino: p.destino }, d2 })
  }
  for (const n of cena.npcs) {
    // No chão (ou levantando) não conversa.
    if (estado.npcsDerrubados[n.id]) continue
    const d2 = distancia2(x, z, { x: n.x - RAIO_NPC, z: n.z - RAIO_NPC, largura: 2 * RAIO_NPC, profundidade: 2 * RAIO_NPC })
    if (d2 > limite) continue
    saida.push({ alvo: { id: n.id, tipo: 'conversa' }, interacao: { tipo: 'conversa', dialogo: n.dialogo, linhas: n.linhas }, d2 })
  }
  if (cena.id === 'rua' && liviaDePe(estado)) {
    const l = estado.livia
    const d2 = distancia2(x, z, { x: l.x - RAIO_NPC, z: l.z - RAIO_NPC, largura: 2 * RAIO_NPC, profundidade: 2 * RAIO_NPC })
    if (d2 <= limite) saida.push({ alvo: { id: ID_LIVIA, tipo: 'conversa' }, interacao: { tipo: 'conversa', dialogo: ID_LIVIA, linhas: FALAS_LIVIA }, d2 })
  }
  if (michaelDePe(estado)) {
    const m = estado.michael
    const d2 = distancia2(x, z, { x: m.x - RAIO_MICHAEL, z: m.z - RAIO_MICHAEL, largura: 2 * RAIO_MICHAEL, profundidade: 2 * RAIO_MICHAEL })
    if (d2 <= ALCANCE_MICHAEL * ALCANCE_MICHAEL) saida.push({ alvo: { id: ID_MICHAEL, tipo: 'michael' }, interacao: { tipo: 'olhar' }, d2 })
  }
  for (const s of cena.solidos) {
    const d2 = distancia2(x, z, s)
    if (d2 > limite) continue
    if (s.interacao) {
      saida.push({ alvo: { id: s.id, tipo: s.interacao.tipo }, interacao: s.interacao, d2 })
    } else if (ehMesaDaCaneta(cena.id, s.id)) {
      // Fino, a mesa não é alvo: a caneta só volta depois de o efeito acabar.
      if (estado.jogador.fino === 0) saida.push({ alvo: { id: s.id, tipo: 'revistar' }, interacao: { tipo: 'olhar' }, d2 })
    } else if (ehEsconderijo(cena.id, s.id) && !estado.cartoes.revistados[chaveDoEsconderijo(cena.id, s.id)]) {
      // Revistado, o objeto sem diálogo deixa de ser alvo: não tem mais nada ali.
      saida.push({ alvo: { id: s.id, tipo: 'revistar' }, interacao: { tipo: 'olhar' }, d2 })
    }
  }
  return saida
}

// O mais perto dentro do alcance; empate fica com o que veio antes na lista (porta, NPC, objeto).
// Objeto só para revistar perde para porta, conversa e diálogo ao alcance: a recepcionista atrás
// do balcão continua atendendo. Para revistar o balcão, é chegar pela ponta.
// O grito do Michael perde para tudo isso e, contra o revistar, fica com o mais perto (empate é
// do revistar).
function maisPerto(estado: EstadoMundo, cena: Cena, x: number, z: number): Candidato | null {
  let melhor: Candidato | null = null
  let revista: Candidato | null = null
  let michael: Candidato | null = null
  for (const c of candidatos(estado, cena, x, z)) {
    if (c.alvo.tipo === 'michael') michael = c
    else if (c.alvo.tipo === 'revistar') {
      if (!revista || c.d2 < revista.d2) revista = c
    } else if (!melhor || c.d2 < melhor.d2) melhor = c
  }
  if (melhor) return melhor
  if (!michael) return revista
  if (!revista) return michael
  return michael.d2 < revista.d2 ? michael : revista
}

function interagir(estado: EstadoMundo, cena: Cena) {
  const c = maisPerto(estado, cena, estado.jogador.x, estado.jogador.z)
  if (!c) return
  if (c.alvo.tipo === 'michael') {
    gritarMichael(estado)
    return
  }
  const { interacao } = c
  if (interacao.tipo === 'porta' && interacao.destino) {
    const d = interacao.destino
    estado.cena = d.cena
    estado.jogador.x = d.x
    estado.jogador.z = d.z
    estado.jogador.dirX = d.dirX
    estado.jogador.dirZ = d.dirZ
    estado.jogador.andando = false
    estado.jogador.correndo = false
    estado.trocasDeCena += 1
    estado.figurantes = figurantesDaCena(estado, d.cena, caixasDosCarros(estado))
    estado.npcsDerrubados = {}
    entrarMichael(estado)
    return
  }
  if (interacao.tipo === 'corrida') {
    comecarCorrida(estado)
    return
  }
  if (interacao.tipo === 'quadro') {
    estado.quadro = c.alvo.id
    estado.jogador.andando = false
    estado.jogador.correndo = false
    return
  }
  if (ehMesaDaCaneta(estado.cena, c.alvo.id)) {
    estado.caneta = estado.tick
    estado.jogador.fino = TICKS_CANETA
    return
  }
  // O A revista e conversa no mesmo toque: o cartão aparece e o diálogo abre embaixo dele.
  revistar(estado.cartoes, estado.cena, c.alvo.id, estado.tick)
  if (interacao.dialogo && interacao.linhas) {
    estado.dialogo = { id: interacao.dialogo, linha: 0, linhas: interacao.linhas, origem: c.alvo.id }
  }
}

// Sinal de `a` se ele pesa na direção (até 67,5° do eixo): vira as 8 direções do jogador.
function sinalDominante(a: number, b: number): number {
  const x = a < 0 ? -a : a
  const z = b < 0 ? -b : b
  return x * 2.4142 >= z ? sinal(a) : 0
}

// Derrubado: entrada ignorada, arrasto freando no sentido do tranco e, no fim, levanta.
function passoTombo(estado: EstadoMundo) {
  const j = estado.jogador
  j.andando = false
  j.correndo = false
  const v = arrastoDoTick(j)
  if (v > 0) mover(estado, cenaAtual(estado), j.tomboX * v, j.tomboZ * v)
  if (avancarTombo(j)) j.invulneravel = TICKS_INVULNERAVEL
}

// Patinete andando que encosta no jogador o derruba; pedestre e patinete parado atravessam.
function atropelar(estado: EstadoMundo) {
  const j = estado.jogador
  if (j.tombo > 0 || j.invulneravel > 0 || estado.dialogo || estado.quadro) return
  const alcance = RAIO_JOGADOR + RAIO_FIGURANTE
  for (const f of estado.figurantes) {
    if (!f.veiculo || !f.andando) continue
    const dx = f.x - j.x
    const dz = f.z - j.z
    if (dx >= alcance || -dx >= alcance || dz >= alcance || -dz >= alcance) continue
    const n = norma(f.dirX, f.dirZ)
    derrubar(j, n > 0 ? f.dirX / n : 0, n > 0 ? f.dirZ / n : 0)
    // Cai de costas para o tranco: fica virado para quem o atropelou.
    if (n > 0) {
      // `0 -` em vez de `-`: −0 viraria diferença no golden master.
      j.dirX = 0 - sinalDominante(j.tomboX, j.tomboZ)
      j.dirZ = 0 - sinalDominante(j.tomboZ, j.tomboX)
    }
    j.andando = false
    j.correndo = false
    j.soco = 0
    f.susto = TICKS_SUSTO_PATINETE
    f.espera = TICKS_SUSTO_PATINETE
    f.andando = false
    return
  }
}

interface AlvoSoco {
  tombo: Tombo
  d2: number
  figurante?: Figurante
  npc?: string
  livia?: true
  michael?: true
  goleiro?: Goleiro
  companheiro?: Companheiro
}

// O mais perto, de pé, num leque à frente do jogador: figurante ou NPC. Empate: figurante antes.
function alvoDoSoco(estado: EstadoMundo, ux: number, uz: number): AlvoSoco | null {
  const j = estado.jogador
  let melhor: AlvoSoco | null = null
  const considerar = (x: number, z: number, alvo: Omit<AlvoSoco, 'd2'>) => {
    const dx = x - j.x
    const dz = z - j.z
    const d2 = dx * dx + dz * dz
    if (d2 > ALCANCE_SOCO * ALCANCE_SOCO) return
    const frente = dx * ux + dz * uz
    if (frente <= 0 || frente * frente < COS_LEQUE_SOCO * COS_LEQUE_SOCO * d2) return
    if (!melhor || d2 < melhor.d2) melhor = { ...alvo, d2 }
  }
  for (const f of estado.figurantes) {
    if (f.tombo === 0) considerar(f.x, f.z, { tombo: f, figurante: f })
  }
  for (const n of cenaAtual(estado).npcs) {
    if (!estado.npcsDerrubados[n.id]) considerar(n.x, n.z, { tombo: { tombo: 0, tomboX: 0, tomboZ: 0 }, npc: n.id })
  }
  if (liviaDePe(estado)) considerar(estado.livia.x, estado.livia.z, { tombo: estado.livia, livia: true })
  if (michaelDePe(estado)) considerar(estado.michael.x, estado.michael.z, { tombo: estado.michael, michael: true })
  for (const g of estado.goleiros) {
    if (goleiroDePe(estado, g)) considerar(g.x, g.z, { tombo: g, goleiro: g })
  }
  for (const c of estado.companheiros) {
    if (companheiroDePe(estado, c)) considerar(c.x, c.z, { tombo: c, companheiro: c })
  }
  return melhor
}

function golpear(estado: EstadoMundo) {
  const j = estado.jogador
  const diagonal = j.dirX !== 0 && j.dirZ !== 0
  const ux = diagonal ? j.dirX * FATOR_DIAGONAL : j.dirX
  const uz = diagonal ? j.dirZ * FATOR_DIAGONAL : j.dirZ
  const alvo = alvoDoSoco(estado, ux, uz)
  if (!alvo) return
  if (alvo.livia) {
    derrubarLivia(estado, ux, uz)
    return
  }
  if (alvo.goleiro) {
    derrubarGoleiro(alvo.goleiro, ux, uz)
    return
  }
  if (alvo.companheiro) {
    derrubarCompanheiro(alvo.companheiro, ux, uz)
    return
  }
  if (alvo.michael) {
    derrubarMichael(estado, ux, uz)
    return
  }
  derrubar(alvo.tombo, ux, uz)
  if (alvo.npc) estado.npcsDerrubados[alvo.npc] = alvo.tombo
  const f = alvo.figurante
  if (f) {
    // Cai de costas, virado para o jogador; o patinete para junto com o piloto.
    f.dirX = 0 - ux
    f.dirZ = 0 - uz
    f.andando = false
    f.espera = 0
    f.susto = 0
  }
}

// Socando: parado, sem A. No último tick o controle já volta para o próximo. O golpe sai em
// `passoMundo`, depois do passo dos figurantes: quem cai começa em tombo 1, como no atropelamento.
function passoSoco(estado: EstadoMundo) {
  const j = estado.jogador
  j.andando = false
  j.correndo = false
  j.soco += 1
  if (j.soco >= TICKS_SOCO) j.soco = 0
}

// Chutando: parado, como no soco. A bola sai no impacto (em `passoMundo`, depois dos figurantes).
function passoChute(estado: EstadoMundo) {
  const j = estado.jogador
  j.andando = false
  j.correndo = false
  j.chute += 1
  if (j.chute >= TICKS_CHUTE) j.chute = 0
}

// Bote: perna esticada, deslizando no sentido em que começou até TICKS_BOTE_ESTICA. O desarme
// (a janela de TICKS_BOTE_INICIO a TICKS_BOTE_FIM) sai em `passoRoda`, depois da Livia.
function passoBote(estado: EstadoMundo) {
  const j = estado.jogador
  j.andando = false
  j.correndo = false
  j.bote += 1
  if (j.bote <= TICKS_BOTE_ESTICA) {
    const fator = (j.dirX !== 0 && j.dirZ !== 0 ? FATOR_DIAGONAL : 1) * VEL_BOTE
    mover(estado, cenaAtual(estado), j.dirX * fator, j.dirZ * fator)
  }
  if (j.bote >= TICKS_BOTE) {
    j.bote = 0
    j.recargaBote = TICKS_RECARGA_BOTE
  }
}

// Só no campo da rua, sem bote nem recarga.
function podeDarBote(estado: EstadoMundo): boolean {
  const j = estado.jogador
  return estado.cena === 'rua' && j.bote === 0 && j.recargaBote === 0
}

function iniciarBote(estado: EstadoMundo) {
  const j = estado.jogador
  const s = sentidoDaBola(estado)
  if (bolaAoAlcance(estado, DIST_PERSEGUIR) && (s.dx !== 0 || s.dz !== 0)) {
    j.dirX = s.dx
    j.dirZ = s.dz
  }
  j.bote = 1
  j.andando = false
  j.correndo = false
}

// R segurado sem a bola no pé: corre para ela. Com a bola parada no pé dele (fora de disputa), para.
function devePerseguir(estado: EstadoMundo): boolean {
  if (estado.bola.espera > 0 || !bolaAoAlcance(estado, DIST_PERSEGUIR)) return false
  return bolaEmDisputa(estado) || !bolaAoAlcance(estado, ALCANCE_DOMINIO)
}

function passoNpcsDerrubados(estado: EstadoMundo) {
  for (const id of Object.keys(estado.npcsDerrubados)) {
    if (avancarTombo(estado.npcsDerrubados[id]!)) delete estado.npcsDerrubados[id]
  }
}

export function passoMundo(estado: EstadoMundo, entrada: Entrada): void {
  estado.tick += 1
  const j = estado.jogador

  passoNpcsDerrubados(estado)

  // No tick em que levanta, passoTombo já devolve o controle só para o próximo.
  const derrubado = j.tombo > 0
  if (!derrubado && j.invulneravel > 0) j.invulneravel -= 1
  if (j.recargaSoco > 0) j.recargaSoco -= 1
  if (j.recargaBote > 0) j.recargaBote -= 1
  // Conta em qualquer situação (caído, no diálogo, no quadro): são 4 s de jogo, não de andar.
  if (j.fino > 0) j.fino -= 1

  // Caiu, abriu conversa ou quadro, ou está na corrida: a carga do chute se perde.
  if (derrubado || estado.dialogo || estado.quadro || estado.corrida) {
    j.carga = 0
    j.bote = 0
  }

  if (estado.corrida) {
    // No patinete: a corrida cuida do jogador (direcional, turbo, quedas, checkpoints) e dos rivais.
    passoCorrida(estado, entrada)
  } else if (derrubado) {
    passoTombo(estado)
  } else if (estado.quadro) {
    // Quadro de entregas aberto: parado, sem A nem soco; B (ou o X da tela) fecha e solta a festa.
    j.andando = false
    j.correndo = false
    if (entrada.voltar) {
      estado.quadro = null
      soltarBaloes(estado)
      estado.festa = { cena: estado.cena, x: j.x, z: j.z, tick: estado.tick }
    }
  } else if (estado.dialogo) {
    // Com diálogo aberto o jogador não anda nem soca: A passa a fala, B fecha.
    j.andando = false
    j.correndo = false
    if (entrada.voltar) estado.dialogo = null
    else if (entrada.interagir) {
      estado.dialogo.linha += 1
      if (estado.dialogo.linha >= estado.dialogo.linhas) estado.dialogo = null
    }
  } else if (j.soco > 0) {
    passoSoco(estado)
  } else if (j.chute > 0) {
    passoChute(estado)
  } else if (j.bote > 0) {
    passoBote(estado)
  } else if (j.carga > 0 && !entrada.segurarChute) {
    // Soltou o R: chuta com a potência da carga.
    j.potencia = Math.min(1, j.carga / TICKS_CARGA_CHUTE)
    j.carga = 0
    mirarNaBola(estado)
    j.chute = 1
    j.andando = false
    j.correndo = false
  } else if (entrada.socar && j.recargaSoco === 0) {
    j.carga = 0
    j.soco = 1
    j.recargaSoco = TICKS_RECARGA_SOCO
    j.andando = false
    j.correndo = false
  } else {
    let dx = sinal(entrada.dx)
    let dz = sinal(entrada.dz)
    // O direcional manda; sem ele, o R segurado sem a bola leva o jogador correndo até ela.
    const perseguir = entrada.segurarChute && j.carga === 0 && dx === 0 && dz === 0 && devePerseguir(estado)
    if (perseguir) {
      const s = sentidoDaBola(estado)
      dx = s.dx
      dz = s.dz
    }
    j.andando = dx !== 0 || dz !== 0
    j.correndo = j.andando && (entrada.correr || perseguir)
    if (j.andando) {
      const fator = (dx !== 0 && dz !== 0 ? FATOR_DIAGONAL : 1) * (j.correndo ? VEL_CORRER : VEL_ANDAR)
      mover(estado, cenaAtual(estado), dx * fator, dz * fator)
      j.dirX = dx
      j.dirZ = dz
      j.fasePasso += j.correndo ? PASSO_CORRENDO : PASSO_ANDANDO
    }
    // Carregando, continua andando e conduzindo. Longe da bola, o R não começa a carga (e o
    // botão nem aparece).
    // Com a bola no pé (e não em disputa), o R é o chute com potência; sem ela, o bote. Segurado,
    // o bote se repete sozinho sempre que a bola em disputa chega a DIST_AUTO_BOTE.
    const disputa = bolaEmDisputa(estado)
    if (j.carga > 0) j.carga = Math.min(TICKS_CARGA_CHUTE, j.carga + 1)
    else if (entrada.chutar && bolaAoAlcance(estado) && !disputa) j.carga = 1
    else if (podeDarBote(estado) && (entrada.chutar || (entrada.segurarChute && disputa && bolaAoAlcance(estado, DIST_AUTO_BOTE)))) iniciarBote(estado)
    if (entrada.interagir) interagir(estado, cenaAtual(estado))
    else if (entrada.clicarLivia) conversarComLivia(estado)
  }

  const carros = caixasDosCarros(estado)
  passoFigurantes(estado.figurantes, cenaAtual(estado), estado.rng, carros)
  passoPostos(estado.figurantes, cenaAtual(estado), carros)
  passoMichael(estado)
  if (!estado.corrida) {
    if (j.soco === TICKS_SOCO_IMPACTO) golpear(estado)
    if (j.chute === TICKS_CHUTE_IMPACTO) chutarBola(estado)
    atropelar(estado)
  }
  passoBaloes(estado)
  passoLivia(estado)
  passoRoda(estado)
  passoGoleiros(estado)
  passoBola(estado)
  passoCarros(estado)
  passoManifestantes(estado)

  const c = estado.corrida || estado.dialogo || estado.quadro || j.tombo > 0 || j.soco > 0 || j.chute > 0 || j.bote > 0 ? null : maisPerto(estado, cenaAtual(estado), j.x, j.z)
  estado.alvo = c ? c.alvo : null
}
