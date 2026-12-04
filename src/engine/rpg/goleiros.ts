import { proximo } from '../rng.ts'
import { BOCA_GOL, CAMPO, FUNDO_GOL } from './cenas.ts'
import {
  ALTURA_TRAVESSAO,
  CHANCE_DEFESA_GOLEIRO,
  GRAVIDADE_BOLA,
  PASSO_ANDANDO,
  RAIO_BOLA,
  RAIO_GOLEIRO,
  REBOTE_GOLEIRO,
  RECUO_GOLEIRO,
  TICKS_BOLA_SOLTA,
  TICKS_MERGULHO_GOLEIRO,
  VEL_GOLEIRO,
  VEL_MIN_REBOTE_GOLEIRO,
} from './constantes.ts'
import { norma } from './figurantes.ts'
import { arrastoDoTick, avancarTombo, derrubar } from './tombo.ts'
import type { Bola, EstadoMundo, Goleiro, LadoDoGol } from './tipos.ts'

// Goleiros do campo de futebol, um em cada gol. O jogador ataca o gol direito, onde fica o goleiro
// de verde (o time da Livia); a Livia ataca o esquerdo, onde fica o goleiro de preto, "do jogador".
// Moram no motor, como a Livia: ficam na frente do gol acompanhando a bola em z e, quando a bola
// passa a vir para dentro do gol pela frente deles (entre as traves e por baixo do travessão),
// sorteiam no `estado.rng` se defendem, com CHANCE_DEFESA_GOLEIRO. Um número por bola que vinha
// entrar: o resto da partida (figurantes sorteados depois) muda com ele, mas o replay refaz o mesmo
// sorteio. Cartões e a cena do elenco saem no `criarMundo`, antes de qualquer chute, e não mudam.
//
// O jogador, a Livia e a bola que não vem para o gol os atravessam: não fecham caminho. O soco os
// derruba pela linha do tempo do tombo, e no chão não defendem (gol com o goleiro caído vale). Bola
// parada na frente deles, entre o goleiro e a linha, ele tira para o campo, sem sorteio.

export const GOL_QUE_O_JOGADOR_ATACA: LadoDoGol = 'direito'
export const GOL_QUE_A_LIVIA_ATACA: LadoDoGol = 'esquerdo'
export const VISUAL_GOLEIRO_VERDE = 'goleiro_verde'
export const VISUAL_GOLEIRO_PRETO = 'goleiro_preto'

const CENTRO_Z = CAMPO.z + CAMPO.profundidade / 2
const BOCA_Z0 = CENTRO_Z - BOCA_GOL / 2
const BOCA_Z1 = CENTRO_Z + BOCA_GOL / 2
const Z_MIN = BOCA_Z0 + RAIO_GOLEIRO
const Z_MAX = BOCA_Z1 - RAIO_GOLEIRO
// Derrubado, o arrasto não o leva para longe do gol.
const AREA = 2.5

function prender(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v
}

function linhaDoGol(lado: LadoDoGol): number {
  return lado === 'esquerdo' ? CAMPO.x : CAMPO.x + CAMPO.largura
}

// −1 para o gol esquerdo, 1 para o direito: o sentido de quem vai para dentro dele.
function paraDentro(lado: LadoDoGol): number {
  return lado === 'esquerdo' ? -1 : 1
}

/** Frente do goleiro: a bola que passa daqui para dentro, entre as traves, é com ele. */
export function planoDoGoleiro(lado: LadoDoGol): number {
  return lado === 'esquerdo' ? CAMPO.x + RECUO_GOLEIRO : CAMPO.x + CAMPO.largura - RECUO_GOLEIRO
}

function criarGoleiro(lado: LadoDoGol): Goleiro {
  const x = planoDoGoleiro(lado)
  return {
    lado,
    visual: lado === GOL_QUE_O_JOGADOR_ATACA ? VISUAL_GOLEIRO_VERDE : VISUAL_GOLEIRO_PRETO,
    x,
    z: CENTRO_Z,
    xAnterior: x,
    zAnterior: CENTRO_Z,
    dirX: 0 - paraDentro(lado),
    dirZ: 0,
    andando: false,
    fasePasso: 0,
    tombo: 0,
    tomboX: 0,
    tomboZ: 0,
    modo: 'meta',
    ameaca: false,
    mergulho: 0,
    defesas: 0,
    vazados: 0,
    ultimaDefesa: null,
    ultimoVazado: null,
  }
}

export function criarGoleiros(): Goleiro[] {
  return [criarGoleiro('esquerdo'), criarGoleiro('direito')]
}

// Entre o goleiro e o fundo da rede, entre as traves.
function naFrenteDoGol(lado: LadoDoGol, x: number, z: number): boolean {
  if (z <= BOCA_Z0 || z >= BOCA_Z1) return false
  const plano = planoDoGoleiro(lado)
  const linha = linhaDoGol(lado)
  return lado === 'esquerdo' ? x <= plano && x > linha - FUNDO_GOL : x >= plano && x < linha + FUNDO_GOL
}

// Onde a bola cruza a linha, pela reta de agora.
function zNaLinha(b: Bola, lado: LadoDoGol): number {
  return b.vx === 0 ? b.z : b.z + (b.vz * (linhaDoGol(lado) - b.x)) / b.vx
}

// Vindo para dentro e, pela reta e pela parábola de agora (só `+ − × ÷`, sem contar quique),
// cruzando a linha entre as traves e por baixo do travessão.
function vaiEntrar(b: Bola, lado: LadoDoGol): boolean {
  if (b.vx * paraDentro(lado) <= 0) return false
  const z = zNaLinha(b, lado)
  if (z <= BOCA_Z0 || z >= BOCA_Z1) return false
  const t = (linhaDoGol(lado) - b.x) / b.vx
  const y = t <= 0 ? b.y : b.y + b.vy * t - (GRAVIDADE_BOLA * t * t) / 2
  return y + 2 * RAIO_BOLA < ALTURA_TRAVESSAO
}

function deMergulho(estado: EstadoMundo, g: Goleiro): boolean {
  const ultimo = Math.max(g.ultimaDefesa ?? -TICKS_MERGULHO_GOLEIRO, g.ultimoVazado ?? -TICKS_MERGULHO_GOLEIRO)
  return estado.tick - ultimo < TICKS_MERGULHO_GOLEIRO
}

// A bola sai pela frente dele, de volta para o campo.
function devolver(b: Bola, lado: LadoDoGol, vel: number) {
  const sai = 0 - paraDentro(lado)
  b.x = planoDoGoleiro(lado) + sai * RAIO_BOLA
  b.vx = sai * Math.max(vel, VEL_MIN_REBOTE_GOLEIRO)
  b.solta = TICKS_BOLA_SOLTA
  b.chutadaEm = null
}

function defender(estado: EstadoMundo, g: Goleiro) {
  const b = estado.bola
  devolver(b, g.lado, (b.vx < 0 ? 0 - b.vx : b.vx) * REBOTE_GOLEIRO)
  b.vz = 0 - b.vz * REBOTE_GOLEIRO
  if (b.vy > 0) b.vy = 0
  g.z = prender(b.z, Z_MIN, Z_MAX)
  g.defesas += 1
  g.ultimaDefesa = estado.tick
  g.modo = 'defesa'
}

function vazar(estado: EstadoMundo, g: Goleiro) {
  g.vazados += 1
  g.ultimoVazado = estado.tick
  g.modo = 'vazado'
  // Foi para o outro lado.
  g.mergulho = estado.bola.z < g.z ? 1 : -1
}

/**
 * Depois de a bola andar no tick (em `passoBola`, antes de contar o gol): a bola que passou a vir
 * para dentro do gol, pela frente do goleiro de pé, sorteia a defesa. Um sorteio por lance: enquanto
 * ela continua vindo (`ameaca`), não sorteia de novo.
 */
export function defesaDosGoleiros(estado: EstadoMundo): void {
  const b = estado.bola
  for (const g of estado.goleiros) {
    const ameaca = b.espera === 0 && g.tombo === 0 && naFrenteDoGol(g.lado, b.x, b.z) && vaiEntrar(b, g.lado)
    if (ameaca && !g.ameaca) {
      if (proximo(estado.rng) < CHANCE_DEFESA_GOLEIRO) {
        defender(estado, g)
        g.ameaca = false
        continue
      }
      vazar(estado, g)
    }
    g.ameaca = ameaca
  }
}

// Bola parada entre ele e a linha: tira para o campo. Não é defesa e não sorteia.
function repor(estado: EstadoMundo, g: Goleiro) {
  const b = estado.bola
  if (b.espera > 0 || b.vx !== 0 || b.vz !== 0 || b.y !== 0 || !naFrenteDoGol(g.lado, b.x, b.z)) return
  if (paraDentro(g.lado) * (b.x - linhaDoGol(g.lado)) > 0) return
  devolver(b, g.lado, VEL_MIN_REBOTE_GOLEIRO)
}

/** Um tick dos goleiros: roda antes da bola, como a Livia. */
export function passoGoleiros(estado: EstadoMundo): void {
  const b = estado.bola
  for (const g of estado.goleiros) {
    g.xAnterior = g.x
    g.zAnterior = g.z
    g.andando = false
    const plano = planoDoGoleiro(g.lado)
    const x0 = g.lado === 'esquerdo' ? CAMPO.x : plano - AREA
    const x1 = g.lado === 'esquerdo' ? plano + AREA : CAMPO.x + CAMPO.largura
    if (g.tombo > 0) {
      g.modo = 'caida'
      const v = arrastoDoTick(g)
      if (v > 0) {
        g.x = prender(g.x + g.tomboX * v, x0, x1)
        g.z = prender(g.z + g.tomboZ * v, BOCA_Z0 - AREA, BOCA_Z1 + AREA)
      }
      avancarTombo(g)
      continue
    }
    // Logo depois da defesa ou do gol sofrido, fica no chão do mergulho.
    if (deMergulho(estado, g)) continue
    g.modo = 'meta'
    g.dirX = 0 - paraDentro(g.lado)
    g.dirZ = 0
    repor(estado, g)
    // Com a bola vindo, vai para onde ela cruza a linha; senão, cobre o meio entre ela e o centro.
    // Bola esperando voltar ao centro: no centro do gol.
    const alvoZ = b.espera > 0 ? CENTRO_Z : b.vx * paraDentro(g.lado) > 0 ? zNaLinha(b, g.lado) : (b.z + CENTRO_Z) / 2
    const dx = plano - g.x
    const dz = prender(alvoZ, Z_MIN, Z_MAX) - g.z
    const n = norma(dx, dz)
    if (n === 0) continue
    const passo = n > VEL_GOLEIRO ? VEL_GOLEIRO / n : 1
    g.x += dx * passo
    g.z += dz * passo
    g.andando = true
    g.fasePasso += PASSO_ANDANDO
  }
}

/** Pode apanhar: na rua e de pé. */
export function goleiroDePe(estado: EstadoMundo, g: Goleiro): boolean {
  return estado.cena === 'rua' && g.tombo === 0
}

/** Soco: cai como um NPC; no chão não defende. Levanta e volta para a frente do gol. */
export function derrubarGoleiro(g: Goleiro, sentidoX: number, sentidoZ: number): void {
  derrubar(g, sentidoX, sentidoZ)
  g.modo = 'caida'
  g.ameaca = false
  g.dirX = 0 - sentidoX
  g.dirZ = 0 - sentidoZ
}
