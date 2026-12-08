import { caixaDoCarro } from './carros.ts'
import { BOCA_GOL, CAMPO, CENAS, FUNDO_GOL } from './cenas.ts'
import { sobrepoe } from './colisao.ts'
import {
  ALCANCE_CHUTE,
  ALCANCE_DOMINIO,
  ALCANCE_IMPACTO_CHUTE,
  ALTURA_DOMINIO,
  ALTURA_PE,
  ALTURA_TRAVESSAO,
  ATRITO_AR,
  ATRITO_BOLA,
  ATRITO_QUIQUE,
  DIST_PE,
  FATOR_DIAGONAL,
  FREIO_BOLA,
  GOLS_PARA_VENCER,
  GRAVIDADE_BOLA,
  POTENCIA_SUBIDA,
  PUXAO_MAX,
  PUXAO_PE,
  QUIQUE_BOLA,
  QUIQUE_CHAO,
  QUIQUE_REDE,
  RAIO_BOLA,
  RAIO_NPC,
  TICKS_FIM_DE_JOGO,
  TICKS_VOLTA_FORA,
  TICKS_VOLTA_GOL,
  TICKS_VOLTA_POR_CIMA,
  VEL_ANDAR,
  VEL_CHUTE_MAX,
  VEL_CHUTE_MIN,
  VEL_CORRER,
  VEL_MAX_DOMINIO,
  VEL_MIN_BOLA,
  VY_CHUTE_MAX,
  VY_MIN_QUIQUE,
} from './constantes.ts'
import { defesaDosGoleiros, GOL_QUE_O_JOGADOR_ATACA } from './goleiros.ts'
import type { Bola, EstadoMundo, LadoDoGol, Retangulo } from './tipos.ts'

// Bola do campo de futebol. Mora no motor, como os balões: o chute e a condução dependem do
// jogador a cada tick, e o gol precisa sair igual com as mesmas entradas. Rola com atrito e tem
// altura (`y`, como a do balão): no ar cai com a gravidade e quica no chão perdendo energia; quica
// também nos sólidos mais altos que ela (traves e redes inclusive) e nas bordas do mapa. A bola
// não sorteia nada; quem gasta o `estado.rng` no lance é o goleiro (goleiros.ts), antes do gol.

export const CENTRO_X = CAMPO.x + CAMPO.largura / 2
export const CENTRO_Z = CAMPO.z + CAMPO.profundidade / 2
export const BOCA_Z0 = CENTRO_Z - BOCA_GOL / 2
export const BOCA_Z1 = CENTRO_Z + BOCA_GOL / 2

// Obstáculo com a altura do topo: a bola no ar passa por cima do que for mais baixo que ela.
interface Obstaculo {
  caixa: Retangulo
  altura: number
}
// O desenho não chega ao motor: a carroceria e a pessoa têm altura fixa aqui.
const ALTURA_CARRO = 1.5
const ALTURA_NPC = 1.8

let obstaculos: Obstaculo[] | null = null
function obstaculosDaRua(): Obstaculo[] {
  if (!obstaculos) {
    obstaculos = CENAS.rua.solidos.map((s) => ({ caixa: s, altura: s.altura }))
    for (const n of CENAS.rua.npcs) {
      obstaculos.push({ caixa: { x: n.x - RAIO_NPC, z: n.z - RAIO_NPC, largura: 2 * RAIO_NPC, profundidade: 2 * RAIO_NPC }, altura: ALTURA_NPC })
    }
  }
  return obstaculos
}

function bate(x: number, z: number, y: number, lista: Obstaculo[]): boolean {
  for (const o of lista) if (y < o.altura && sobrepoe(x, z, RAIO_BOLA, o.caixa)) return true
  return false
}

export function criarBola(): Bola {
  return { x: CENTRO_X, z: CENTRO_Z, vx: 0, vz: 0, y: 0, vy: 0, solta: 0, espera: 0, aoAlcance: false, gols: 0, ultimoGol: null, autor: null, chutadaEm: null }
}

function aoCentro(b: Bola) {
  b.x = CENTRO_X
  b.z = CENTRO_Z
  b.vx = 0
  b.vz = 0
  b.y = 0
  b.vy = 0
  b.solta = 0
  b.autor = null
  b.chutadaEm = null
}

/** Velocidade da bola no maior eixo (m/tick), sem raiz. */
export function rapidezDaBola(b: Bola): number {
  return Math.max(b.vx < 0 ? -b.vx : b.vx, b.vz < 0 ? -b.vz : b.vz)
}

// Atrito proporcional mais um freio constante (no chão); o freio nunca inverte o sentido.
function frear(v: number): number {
  const novo = v > 0 ? v * ATRITO_BOLA - FREIO_BOLA : v * ATRITO_BOLA + FREIO_BOLA
  if (v > 0 ? novo < VEL_MIN_BOLA : novo > 0 - VEL_MIN_BOLA) return 0
  return novo
}

/** Distância "quadrada" (maior eixo) do centro do jogador ao da bola: barata e sem raiz. */
function distanciaAoJogador(estado: EstadoMundo): number {
  const j = estado.jogador
  const dx = estado.bola.x - j.x
  const dz = estado.bola.z - j.z
  return Math.max(dx < 0 ? -dx : dx, dz < 0 ? -dz : dz)
}

// No pé: baixa e perto. A bola alta passa por cima.
export function bolaAoAlcance(estado: EstadoMundo, alcance = ALCANCE_CHUTE): boolean {
  return estado.cena === 'rua' && estado.bola.espera === 0 && estado.bola.y <= ALTURA_PE && distanciaAoJogador(estado) <= alcance
}

// Sentido de -1, 0 ou 1 para virar o jogador para a bola: o eixo menor só conta se for ao menos
// metade do maior (senão, chutar de lado viraria diagonal).
function sentido(d: number, maior: number): number {
  const abs = d < 0 ? -d : d
  if (abs * 2 < maior) return 0
  return d < 0 ? -1 : 1
}

/** Sentido de -1, 0 ou 1 em cada eixo do jogador para a bola, como o direcional (bote e perseguir). */
export function sentidoDaBola(estado: EstadoMundo): { dx: number; dz: number } {
  const j = estado.jogador
  const dx = estado.bola.x - j.x
  const dz = estado.bola.z - j.z
  const maior = Math.max(dx < 0 ? -dx : dx, dz < 0 ? -dz : dz)
  if (maior === 0) return { dx: 0, dz: 0 }
  return { dx: sentido(dx, maior), dz: sentido(dz, maior) }
}

/**
 * Começo do chute (o R): se a bola está atrás ou do lado, o jogador vira para ela antes. A bola só
 * sai no impacto (`chutarBola`), alguns ticks depois.
 */
export function mirarNaBola(estado: EstadoMundo): void {
  const j = estado.jogador
  const dx = estado.bola.x - j.x
  const dz = estado.bola.z - j.z
  if (dx * j.dirX + dz * j.dirZ > 0) return
  const maior = Math.max(dx < 0 ? -dx : dx, dz < 0 ? -dz : dz)
  if (maior === 0) return
  j.dirX = sentido(dx, maior)
  j.dirZ = sentido(dz, maior)
}

/** Velocidade (m/tick) e subida de um chute com a potência `p` (0 a 1). */
export function forcaDoChute(p: number): { vel: number; vy: number } {
  const vel = VEL_CHUTE_MIN + (VEL_CHUTE_MAX - VEL_CHUTE_MIN) * p
  const vy = p > POTENCIA_SUBIDA ? ((p - POTENCIA_SUBIDA) / (1 - POTENCIA_SUBIDA)) * VY_CHUTE_MAX : 0
  return { vel, vy }
}

/** Impacto do chute: a bola sai no sentido do jogador, com a potência da carga, se ainda estiver por perto. */
export function chutarBola(estado: EstadoMundo): void {
  if (!bolaAoAlcance(estado, ALCANCE_IMPACTO_CHUTE)) return
  const j = estado.jogador
  const b = estado.bola
  const fator = j.dirX !== 0 && j.dirZ !== 0 ? FATOR_DIAGONAL : 1
  const { vel, vy } = forcaDoChute(j.potencia)
  b.vx = j.dirX * fator * vel
  b.vz = j.dirZ * fator * vel
  b.vy = vy
  b.autor = 'jogador'
  b.chutadaEm = estado.tick
}

function puxao(d: number): number {
  const p = d * PUXAO_PE
  return p > PUXAO_MAX ? PUXAO_MAX : p < 0 - PUXAO_MAX ? 0 - PUXAO_MAX : p
}

// Bola presa no pé: andando com ela perto e baixa, ela vai com o jogador e é puxada para o ponto
// DIST_PE à frente dele, no sentido do passo. Virou, o ponto vira junto e a bola passa para a
// frente do pé (atravessa o jogador, como os figurantes). Parou de andar, ela rola um pouco e para.
function conduzir(estado: EstadoMundo) {
  const j = estado.jogador
  const b = estado.bola
  // Carregando o chute parado, o pé segura a bola no lugar: senão ela rolava para fora do alcance
  // durante a carga e o chute saía no vazio.
  const carregando = j.carga > 0
  if (estado.cena !== 'rua' || (!j.andando && !carregando) || j.tombo > 0 || b.solta > 0 || b.y > ALTURA_DOMINIO) return
  if (distanciaAoJogador(estado) > ALCANCE_DOMINIO || rapidezDaBola(b) > VEL_MAX_DOMINIO) return
  const diagonal = j.dirX !== 0 && j.dirZ !== 0 ? FATOR_DIAGONAL : 1
  const passo = j.andando ? diagonal * (j.correndo ? VEL_CORRER : VEL_ANDAR) : 0
  const alvoX = j.x + j.dirX * diagonal * DIST_PE
  const alvoZ = j.z + j.dirZ * diagonal * DIST_PE
  b.vx = j.dirX * passo + puxao(alvoX - b.x)
  b.vz = j.dirZ * passo + puxao(alvoZ - b.z)
  b.autor = 'jogador'
}

// Move um eixo; bateu (sólido ou carro mais alto que a bola, ou a borda do mapa), fica onde estava
// e volta com QUIQUE_BOLA.
function moverEixo(b: Bola, eixo: 'x' | 'z', carros: Obstaculo[]) {
  const v = eixo === 'x' ? b.vx : b.vz
  if (v === 0) return
  const x = eixo === 'x' ? b.x + v : b.x
  const z = eixo === 'z' ? b.z + v : b.z
  const rua = CENAS.rua
  const dentro = x >= RAIO_BOLA && x <= rua.largura - RAIO_BOLA && z >= RAIO_BOLA && z <= rua.profundidade - RAIO_BOLA
  if (dentro && !bate(x, z, b.y, obstaculosDaRua()) && !bate(x, z, b.y, carros)) {
    b.x = x
    b.z = z
    return
  }
  const quique = naAreaDoGol(b) ? QUIQUE_REDE : QUIQUE_BOLA
  if (eixo === 'x') b.vx = 0 - b.vx * quique
  else b.vz = 0 - b.vz * quique
}

function naBoca(b: Bola): boolean {
  return b.z > BOCA_Z0 && b.z < BOCA_Z1
}

// A bola inteira por baixo do travessão.
function porBaixo(b: Bola): boolean {
  return b.y + 2 * RAIO_BOLA < ALTURA_TRAVESSAO
}

function alemDaLinha(b: Bola): boolean {
  return b.x < CAMPO.x || b.x > CAMPO.x + CAMPO.largura
}

// Altura: gravidade no ar e quique no chão, que também tira um pouco da velocidade horizontal.
// Sem força para quicar de novo, fica no chão e rola.
function cair(b: Bola) {
  if (b.y === 0 && b.vy === 0) return
  b.vy -= GRAVIDADE_BOLA
  b.y += b.vy
  if (b.y > 0) return
  b.y = 0
  if (0 - b.vy > VY_MIN_QUIQUE) {
    b.vy = 0 - b.vy * QUIQUE_CHAO
    b.vx *= ATRITO_QUIQUE
    b.vz *= ATRITO_QUIQUE
  } else b.vy = 0
}

// Entre as traves e atrás da linha (ou cruzando-a).
function naAreaDoGol(b: Bola): boolean {
  return naBoca(b) && alemDaLinha(b) && b.x > CAMPO.x - FUNDO_GOL && b.x < CAMPO.x + CAMPO.largura + FUNDO_GOL
}

// Inteira depois da linha, entre as traves: gol. Ainda na área do gol (cruzando a linha): nada.
function golDe(b: Bola): LadoDoGol | null {
  if (!naBoca(b)) return null
  if (b.x + RAIO_BOLA < CAMPO.x && b.x > CAMPO.x - FUNDO_GOL) return 'esquerdo'
  if (b.x - RAIO_BOLA > CAMPO.x + CAMPO.largura && b.x < CAMPO.x + CAMPO.largura + FUNDO_GOL) return 'direito'
  return null
}

function foraDoCampo(b: Bola): boolean {
  if (naAreaDoGol(b)) return false
  return b.x < CAMPO.x || b.x > CAMPO.x + CAMPO.largura || b.z < CAMPO.z || b.z > CAMPO.z + CAMPO.profundidade
}

// Placar do jogo "Lívia vs Você": o gol conta para quem ataca aquele gol (o gol contra, para o
// outro time). Quem chega a GOLS_PARA_VENCER vence: a bola espera TICKS_FIM_DE_JOGO (a tela mostra
// a vitória ou a derrota; na vitória, o confete cai no jogador) e o placar zera quando ela volta ao
// centro.
function marcarNoPlacar(estado: EstadoMundo, doJogador: boolean) {
  const p = estado.placar
  if (doJogador) p.jogador += 1
  else p.livia += 1
  if (p.jogador < GOLS_PARA_VENCER && p.livia < GOLS_PARA_VENCER) return
  const vencedor = p.jogador >= GOLS_PARA_VENCER ? 'jogador' : 'livia'
  p.fim = { tick: estado.tick, vencedor, jogador: p.jogador, livia: p.livia }
  if (vencedor === 'jogador') {
    p.vitorias += 1
    const j = estado.jogador
    const b = estado.bola
    estado.festa = estado.cena === 'rua' ? { cena: 'rua', x: j.x, z: j.z, tick: estado.tick } : { cena: 'rua', x: b.x, z: b.z, tick: estado.tick }
  } else p.derrotas += 1
  estado.bola.espera = TICKS_FIM_DE_JOGO
}

function zerarPlacarNoFim(estado: EstadoMundo) {
  const p = estado.placar
  if (p.jogador < GOLS_PARA_VENCER && p.livia < GOLS_PARA_VENCER) return
  p.jogador = 0
  p.livia = 0
}

/** Placar na tela: na rua, fora da corrida, com o jogador no campo ou o jogo rolando. */
export function placarNaTela(estado: EstadoMundo): boolean {
  if (estado.cena !== 'rua' || estado.corrida) return false
  const p = estado.placar
  if (p.jogador > 0 || p.livia > 0 || estado.roda.ativa || estado.livia.ataca) return true
  if (p.fim && estado.tick - p.fim.tick <= TICKS_FIM_DE_JOGO) return true
  const j = estado.jogador
  return j.x >= CAMPO.x - FUNDO_GOL && j.x <= CAMPO.x + CAMPO.largura + FUNDO_GOL && j.z >= CAMPO.z && j.z <= CAMPO.z + CAMPO.profundidade
}

/** Um tick da bola: condução, voo e quique, rolagem, gol ou saída, e a volta ao centro. */
export function passoBola(estado: EstadoMundo): void {
  const b = estado.bola
  if (b.solta > 0) b.solta -= 1
  if (b.espera > 0) {
    b.espera -= 1
    if (b.espera === 0) {
      aoCentro(b)
      zerarPlacarNoFim(estado)
    }
  } else conduzir(estado)
  // Ainda do lado de dentro antes de mover: cruzar a linha por cima do travessão não é gol.
  const dentroAntes = !alemDaLinha(b)
  cair(b)
  if (b.vx !== 0 || b.vz !== 0) {
    const carros = estado.carros.map((c) => ({ caixa: caixaDoCarro(c), altura: ALTURA_CARRO }))
    moverEixo(b, 'x', carros)
    moverEixo(b, 'z', carros)
    if (b.y > 0) {
      b.vx *= ATRITO_AR
      b.vz *= ATRITO_AR
    } else {
      b.vx = frear(b.vx)
      b.vz = frear(b.vz)
    }
  }
  defesaDosGoleiros(estado)
  if (b.espera === 0 && dentroAntes && alemDaLinha(b) && !porBaixo(b)) {
    b.espera = TICKS_VOLTA_POR_CIMA
  }
  if (b.espera === 0) {
    const lado = golDe(b)
    if (lado) {
      // O gol conta para quem ataca aquele gol: o direito é do jogador, o esquerdo é da Livia.
      // Autor é quem tocou por último de propósito (o chute que um goleiro ou a Livia desviou
      // continua de quem chutou); no gol do próprio time, é gol contra. Só o gol do jogador solta o
      // confete.
      const autor = b.autor ?? 'jogador'
      const doJogador = lado === GOL_QUE_O_JOGADOR_ATACA
      if (doJogador) {
        b.gols += 1
        estado.festa = { cena: 'rua', x: b.x, z: b.z, tick: estado.tick }
      } else estado.livia.gols += 1
      b.ultimoGol = { tick: estado.tick, lado, autor, contra: doJogador !== (autor === 'jogador') }
      b.espera = TICKS_VOLTA_GOL
      marcarNoPlacar(estado, doJogador)
    } else if (foraDoCampo(b)) b.espera = TICKS_VOLTA_FORA
  }
  b.aoAlcance = bolaAoAlcance(estado)
}
