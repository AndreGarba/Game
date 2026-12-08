import { CAMPO } from './cenas.ts'
import {
  ALCANCE_BOTE,
  ALCANCE_ROUBO,
  ALCANCE_TOQUE_LIVIA,
  ALTURA_PE,
  DIST_PRESSAO_RODA,
  DIST_PRONTO,
  MARGEM_RODA,
  PASSO_ANDANDO,
  PASSO_CORRENDO,
  RAIO_COMPANHEIRO,
  RAIO_RODA,
  TICKS_BOTE_FIM,
  TICKS_BOTE_INICIO,
  TICKS_MIN_SEGURAR,
  TICKS_PASSE_SOLTO,
  TICKS_RECARGA_ROUBO,
  TICKS_SEGURAR_RODA,
  TOQUES_RODA,
  VEL_LIVIA,
  VEL_LIVIA_TROTE,
  VEL_PASSE,
} from './constantes.ts'
import { norma } from './figurantes.ts'
import { GOL_QUE_A_LIVIA_ATACA } from './goleiros.ts'
import { arrastoDoTick, avancarTombo, derrubar } from './tombo.ts'
import type { Companheiro, EstadoMundo, Livia, Placar, Roda } from './tipos.ts'

// Roda de bobinho: a Livia pegou a bola e, em vez de sair direto para o gol, ela e os três
// companheiros trocam passes em volta do jogador, que é o bobinho. Mora no motor, como a Livia: os
// passes são a bola andando de verdade (`passoBola`), e tudo precisa repetir igual no replay. Não
// sorteia nada (não gasta o `estado.rng`) e é só `+ − × ÷`, com a `norma` aproximada dos figurantes.
//
// Quem está com a bola segura um pouco e passa para o companheiro com a linha de passe mais longe
// do jogador (sem devolver para quem acabou de passar, se houver outro). O jogador rouba chegando
// na bola: no meio do passe ou no pé de quem a segura. Roubou, a roda acaba e a bola é dele. Depois
// de TOQUES_RODA passes recebidos, o passe vai para a Livia, e ela parte para o gol esquerdo como
// antes da roda. Fora da roda, os companheiros acompanham a Livia em volta dela e não tocam na bola.
// Caem com o soco, como os goleiros; caído, ninguém recebe nem passa.
//
// Índices na roda: 0 é a Livia, 1 a 3 são `estado.companheiros[0..2]`.

export const VISUAIS_COMPANHEIROS = ['companheiro_livia_1', 'companheiro_livia_2', 'companheiro_livia_3']

// Vagas do losango em volta do centro, em unidades de RAIO_RODA. A 0 fica a +x (para o gol que a
// Livia defende): fora da roda, ela é a vaga dela, e os companheiros ocupam as outras três.
const VAGAS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const

const X_MIN = CAMPO.x + RAIO_COMPANHEIRO
const X_MAX = CAMPO.x + CAMPO.largura - RAIO_COMPANHEIRO
const Z_MIN = CAMPO.z + RAIO_COMPANHEIRO
const Z_MAX = CAMPO.z + CAMPO.profundidade - RAIO_COMPANHEIRO
// Mais longe que isso da vaga, corre; perto, trota.
const LONGE_DA_VAGA = 3
// Linha de passe a esta distância do jogador já está livre: daí em diante, conta quem recebe longe.
const LINHA_SEGURA = 2.5

type Membro = Livia | Companheiro

function abs(n: number): number {
  return n < 0 ? -n : n
}

function prender(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v
}

function maiorEixo(dx: number, dz: number): number {
  return Math.max(abs(dx), abs(dz))
}

export function criarRoda(): Roda {
  return { ativa: false, cx: 0, cz: 0, vagas: [0, 1, 2, 3], com: null, para: null, de: null, segura: 0, toques: 0, roubadas: 0, ultimaRoubada: null }
}

export function criarPlacar(): Placar {
  return { jogador: 0, livia: 0, vitorias: 0, derrotas: 0, fim: null }
}

// Fora da roda: o centro do losango fica RAIO_RODA atrás da Livia (para o lado do gol que ela ataca).
function apoio(l: Livia, k: number): { x: number; z: number } {
  const v = VAGAS[k + 1]!
  return {
    x: prender(l.x - RAIO_RODA + v[0] * RAIO_RODA, X_MIN, X_MAX),
    z: prender(l.z + v[1] * RAIO_RODA, Z_MIN, Z_MAX),
  }
}

export function criarCompanheiros(l: Livia): Companheiro[] {
  return VISUAIS_COMPANHEIROS.map((visual, k) => {
    const { x, z } = apoio(l, k)
    return {
      id: k,
      visual,
      x,
      z,
      xAnterior: x,
      zAnterior: z,
      dirX: -1,
      dirZ: 0,
      andando: false,
      correndo: false,
      fasePasso: 0,
      tombo: 0,
      tomboX: 0,
      tomboZ: 0,
      modo: 'apoio',
    }
  })
}

function membro(estado: EstadoMundo, i: number): Membro | undefined {
  return i === 0 ? estado.livia : estado.companheiros[i - 1]
}

function totalDeMembros(estado: EstadoMundo): number {
  return 1 + estado.companheiros.length
}

// De pé e livre para jogar: a Livia conversando (passoLivia já marcou neste tick) não joga.
function disponivel(estado: EstadoMundo, i: number): boolean {
  const m = membro(estado, i)
  if (!m || m.tombo > 0) return false
  return i !== 0 || estado.livia.modo !== 'conversa'
}

function vagaDe(r: Roda, i: number): { x: number; z: number } {
  const v = VAGAS[r.vagas[i]!]!
  return { x: r.cx + v[0] * RAIO_RODA, z: r.cz + v[1] * RAIO_RODA }
}

function virar(m: Membro, dx: number, dz: number) {
  if (dx === 0 && dz === 0) return
  m.dirX = dx
  m.dirZ = dz
}

// Um passo até (x, z) a `vel`, sem sair do campo. Chegou, para virado para (olharX, olharZ).
function mover(m: Membro, x: number, z: number, vel: number, olharX: number, olharZ: number) {
  const dx = prender(x, X_MIN, X_MAX) - m.x
  const dz = prender(z, Z_MIN, Z_MAX) - m.z
  const n = norma(dx, dz)
  if (n === 0) {
    virar(m, olharX - m.x, olharZ - m.z)
    return
  }
  const passo = n > vel ? vel / n : 1
  m.x = prender(m.x + dx * passo, X_MIN, X_MAX)
  m.z = prender(m.z + dz * passo, Z_MIN, Z_MAX)
  m.andando = true
  m.correndo = vel > VEL_LIVIA_TROTE
  m.fasePasso += m.correndo ? PASSO_CORRENDO : PASSO_ANDANDO
  virar(m, dx, dz)
}

function irPara(m: Membro, alvo: { x: number; z: number }, olharX: number, olharZ: number) {
  const vel = maiorEixo(alvo.x - m.x, alvo.z - m.z) > LONGE_DA_VAGA ? VEL_LIVIA : VEL_LIVIA_TROTE
  mover(m, alvo.x, alvo.z, vel, olharX, olharZ)
}

/** Algum companheiro de pé: sem ninguém, a Livia vai direto para o gol, como antes da roda. */
export function podeFazerRoda(estado: EstadoMundo): boolean {
  return estado.companheiros.some((c) => c.tombo === 0)
}

/**
 * A Livia tocou na bola sem estar atacando: começa a roda. O centro fica RAIO_RODA atrás dela,
 * dentro do campo a MARGEM_RODA das linhas, e cada um fica com a vaga livre mais perto (a Livia
 * escolhe primeiro). Ela passa logo no primeiro tick: a bola acabou de sair do pé do jogador.
 */
export function iniciarRoda(estado: EstadoMundo): void {
  const l = estado.livia
  const b = estado.bola
  const r = estado.roda
  r.ativa = true
  r.cx = prender(l.x - RAIO_RODA, CAMPO.x + RAIO_RODA + MARGEM_RODA, CAMPO.x + CAMPO.largura - RAIO_RODA - MARGEM_RODA)
  r.cz = prender(l.z, CAMPO.z + RAIO_RODA + MARGEM_RODA, CAMPO.z + CAMPO.profundidade - RAIO_RODA - MARGEM_RODA)
  const livres = [0, 1, 2, 3]
  r.vagas = []
  for (let i = 0; i < totalDeMembros(estado); i++) {
    const m = membro(estado, i)!
    let melhor = 0
    let menor = Infinity
    for (let k = 0; k < livres.length; k++) {
      const v = VAGAS[livres[k]!]!
      const d = norma(r.cx + v[0] * RAIO_RODA - m.x, r.cz + v[1] * RAIO_RODA - m.z)
      if (d < menor) {
        menor = d
        melhor = k
      }
    }
    r.vagas.push(livres[melhor]!)
    livres.splice(melhor, 1)
  }
  r.com = 0
  r.para = null
  r.de = null
  r.segura = TICKS_SEGURAR_RODA
  r.toques = 0
  b.vx = 0
  b.vz = 0
  b.autor = 'livia'
  b.chutadaEm = null
  b.solta = TICKS_PASSE_SOLTO
  l.modo = 'roda'
}

function encerrar(r: Roda) {
  r.ativa = false
  r.com = null
  r.para = null
  r.de = null
}

/** A bola é de outro time agora: na roda, com a Livia atacando ou no chute dela. O R vira bote. */
export function bolaEmDisputa(estado: EstadoMundo): boolean {
  const l = estado.livia
  return estado.roda.ativa || l.ataca !== null || l.chute > 0
}

// Roubou (na roda ou com o bote): a bola para, é do jogador, e a Livia espera para tentar de novo.
function roubar(estado: EstadoMundo) {
  const r = estado.roda
  const b = estado.bola
  encerrar(r)
  r.roubadas += 1
  r.ultimaRoubada = estado.tick
  b.vx = 0
  b.vz = 0
  b.solta = 0
  b.autor = 'jogador'
  b.chutadaEm = null
  estado.livia.recarga = TICKS_RECARGA_ROUBO
  estado.livia.ataca = null
  estado.livia.chute = 0
}

// Desarme: na roda, chegar a ALCANCE_ROUBO da bola fora do passe solto, ou a ALCANCE_BOTE no
// bote. Com a Livia correndo para o gol, só o bote tira a bola dela: o `solta` da condução dela
// (que só impede o pé do jogador de grudar na bola) não protege do bote.
function desarmar(estado: EstadoMundo) {
  const j = estado.jogador
  const b = estado.bola
  if (estado.cena !== 'rua' || j.tombo > 0 || b.espera > 0 || b.y > ALTURA_PE) return
  const d = maiorEixo(b.x - j.x, b.z - j.z)
  const noBote = j.bote >= TICKS_BOTE_INICIO && j.bote <= TICKS_BOTE_FIM
  if (noBote && (!estado.roda.ativa || b.solta === 0) && bolaEmDisputa(estado) && d <= ALCANCE_BOTE) roubar(estado)
  else if (estado.roda.ativa && b.solta === 0 && d <= ALCANCE_ROUBO) roubar(estado)
}

// A bola chega na Livia depois dos TOQUES_RODA: a roda acaba e ela parte para o gol que ataca.
function partirParaOGol(estado: EstadoMundo) {
  encerrar(estado.roda)
  const l = estado.livia
  l.ataca = GOL_QUE_A_LIVIA_ATACA
  l.modo = 'conducao'
  l.recarga = 0
}

// Distância (norma aproximada) do jogador ao segmento do passe, de (ax, az) a (bx, bz).
function distanciaAoPasse(jx: number, jz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax
  const dz = bz - az
  const l2 = dx * dx + dz * dz
  const t = l2 === 0 ? 0 : prender(((jx - ax) * dx + (jz - az) * dz) / l2, 0, 1)
  return norma(jx - (ax + t * dx), jz - (az + t * dz))
}

// Para quem passar: depois dos TOQUES_RODA, para a Livia; senão, quem está pronto na vaga (ou
// qualquer um de pé, se ninguém estiver), sem devolver para quem passou se houver outro. Vale a
// linha de passe longe do jogador (até LINHA_SEGURA, mais longe que isso já é seguro) e, depois,
// quem recebe longe dele. Empate: o de menor índice.
function receptor(estado: EstadoMundo, de: number): number | null {
  const r = estado.roda
  if (r.toques >= TOQUES_RODA && de !== 0 && disponivel(estado, 0)) return 0
  const b = estado.bola
  const j = estado.jogador
  const todos: number[] = []
  for (let i = 0; i < totalDeMembros(estado); i++) if (i !== de && disponivel(estado, i)) todos.push(i)
  const prontos = todos.filter((i) => {
    const m = membro(estado, i)!
    const v = vagaDe(r, i)
    return maiorEixo(v.x - m.x, v.z - m.z) <= DIST_PRONTO
  })
  let lista = prontos.length > 0 ? prontos : todos
  if (lista.length > 1 && r.de !== null) {
    const semVolta = lista.filter((i) => i !== r.de)
    if (semVolta.length > 0) lista = semVolta
  }
  let melhor: number | null = null
  let maior = -Infinity
  for (const i of lista) {
    const m = membro(estado, i)!
    const nota = Math.min(distanciaAoPasse(j.x, j.z, b.x, b.z, m.x, m.z), LINHA_SEGURA) + norma(m.x - j.x, m.z - j.z) / 3
    if (nota > maior) {
      maior = nota
      melhor = i
    }
  }
  return melhor
}

function passar(estado: EstadoMundo, de: number, para: number) {
  const r = estado.roda
  const b = estado.bola
  const alvo = membro(estado, para)!
  const dx = alvo.x - b.x
  const dz = alvo.z - b.z
  const n = norma(dx, dz)
  if (n === 0) return
  b.vx = (dx / n) * VEL_PASSE
  b.vz = (dz / n) * VEL_PASSE
  b.vy = 0
  b.solta = TICKS_PASSE_SOLTO
  b.autor = 'livia'
  b.chutadaEm = null
  r.com = null
  r.para = para
  r.de = de
  r.segura = 0
}

function receber(estado: EstadoMundo, i: number) {
  const r = estado.roda
  const b = estado.bola
  b.vx = 0
  b.vz = 0
  b.autor = 'livia'
  r.com = i
  r.para = null
  r.segura = 0
  r.toques += 1
  if (i === 0 && r.toques >= TOQUES_RODA) partirParaOGol(estado)
}

// A bola sem dono (quem a tinha caiu, ou quem ia receber caiu): vai buscá-la quem está de pé mais
// perto dela.
function maisPertoDaBola(estado: EstadoMundo): number | null {
  const b = estado.bola
  let melhor: number | null = null
  let menor = Infinity
  for (let i = 0; i < totalDeMembros(estado); i++) {
    if (!disponivel(estado, i)) continue
    const m = membro(estado, i)!
    const d = norma(b.x - m.x, b.z - m.z)
    if (d < menor) {
      menor = d
      melhor = i
    }
  }
  return melhor
}

function passoCaido(c: Companheiro) {
  c.modo = 'caida'
  const v = arrastoDoTick(c)
  if (v > 0) {
    c.x = prender(c.x + c.tomboX * v, X_MIN, X_MAX)
    c.z = prender(c.z + c.tomboZ * v, Z_MIN, Z_MAX)
  }
  avancarTombo(c)
}

/** Um tick da roda e dos companheiros. Roda depois da Livia e antes dos goleiros e da bola. */
export function passoRoda(estado: EstadoMundo): void {
  const r = estado.roda
  const b = estado.bola
  const j = estado.jogador
  for (const c of estado.companheiros) {
    c.xAnterior = c.x
    c.zAnterior = c.z
    c.andando = false
    c.correndo = false
    if (c.tombo > 0) passoCaido(c)
  }

  if (r.ativa && (estado.cena !== 'rua' || b.espera > 0)) encerrar(r)
  desarmar(estado)

  if (!r.ativa) {
    for (const c of estado.companheiros) {
      if (c.tombo > 0) continue
      c.modo = 'apoio'
      irPara(c, apoio(estado.livia, c.id), b.x, b.z)
    }
    return
  }

  // Quem estava com a bola (ou ia recebê-la) caiu: a bola fica sem dono, e o mais perto vai nela.
  if (r.com !== null && !disponivel(estado, r.com)) {
    r.com = null
    r.de = null
    r.para = maisPertoDaBola(estado)
  } else if (r.com === null && (r.para === null || !disponivel(estado, r.para))) r.para = maisPertoDaBola(estado)

  if (r.com !== null) {
    r.segura += 1
    const pressionado = maiorEixo(j.x - b.x, j.z - b.z) <= DIST_PRESSAO_RODA
    if (r.segura >= TICKS_SEGURAR_RODA || (pressionado && r.segura >= TICKS_MIN_SEGURAR)) {
      const para = receptor(estado, r.com)
      if (para !== null) passar(estado, r.com, para)
    }
  }

  for (let i = 0; i < totalDeMembros(estado); i++) {
    if (!disponivel(estado, i)) continue
    const m = membro(estado, i)!
    if (i > 0) (m as Companheiro).modo = i === r.com ? 'segura' : i === r.para ? 'recebe' : 'vaga'
    else estado.livia.modo = 'roda'
    if (i === r.com) {
      virar(m, b.x - m.x, b.z - m.z)
      continue
    }
    if (i === r.para) {
      mover(m, b.x, b.z, VEL_LIVIA, b.x, b.z)
      if (b.y <= ALTURA_PE && maiorEixo(b.x - m.x, b.z - m.z) <= ALCANCE_TOQUE_LIVIA) receber(estado, i)
      if (!r.ativa) return
      continue
    }
    irPara(m, vagaDe(r, i), b.x, b.z)
  }
}

/** Pode apanhar: na rua e de pé. */
export function companheiroDePe(estado: EstadoMundo, c: Companheiro): boolean {
  return estado.cena === 'rua' && c.tombo === 0
}

/** Soco: cai como um goleiro; caído, não passa nem recebe. Levanta e volta para a roda ou para o apoio. */
export function derrubarCompanheiro(c: Companheiro, sentidoX: number, sentidoZ: number): void {
  derrubar(c, sentidoX, sentidoZ)
  c.modo = 'caida'
  c.dirX = 0 - sentidoX
  c.dirZ = 0 - sentidoZ
}
