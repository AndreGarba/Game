import { caixasDosCarros } from './carros.ts'
import { ESCONDERIJOS, type Esconderijo } from './cartoes.ts'
import { CENAS, FAIXAS_CARROS, POSICAO_INICIAL } from './cenas.ts'
import { bloqueios, moverCaixa } from './colisao.ts'
import {
  DIST_PARADA_MICHAEL,
  CELULA_MICHAEL,
  CUSTO_FAIXA_MICHAEL,
  LARGURA_CARRO,
  MARGEM_FAIXA,
  PASSO_ANDANDO,
  PASSO_CORRENDO,
  RAIO_MICHAEL,
  RAIO_NPC,
  TICKS_DESVIO_MICHAEL,
  TICKS_PARADA_MICHAEL,
  TICKS_TRAVADO_MICHAEL,
  VEL_MICHAEL_ANDANDO,
  VEL_MICHAEL_CORRENDO,
} from './constantes.ts'
import { norma } from './figurantes.ts'
import { arrastoDoTick, avancarTombo, derrubar } from './tombo.ts'
import type { Cena, EstadoMundo, IdCena, Michael, ParadaMichael, Retangulo } from './tipos.ts'

// Michael, o NPC homenagem: a "dica secreta" dos cartões. Não é do elenco, não conversa e não
// esconde cartão. Na cena do jogador, vai de esconderijo com cartão em esconderijo com cartão (os
// da cena, na ordem de ESCONDERIJOS, inclusive os já achados), para ao alcance do A por
// TICKS_PARADA_MICHAEL e segue para o próximo, em volta para sempre. Na rua corre; dentro, anda.
// Cena sem cartão: ele não aparece.
//
// Mora no motor (anda a cada tick e o replay do ranking refaz tudo), não sorteia nada (não gasta o
// `estado.rng`) e é só `+ − × ÷`. O caminho sai de uma grade fixa por cena (CELULA_MICHAEL de
// lado), calculada uma vez a partir do mapa: as mesmas contas na mesma ordem em qualquer aparelho.
// Atravessa o jogador e os figurantes; bate nos sólidos e nos carros, que param para ele.

export const ID_MICHAEL = 'michael'
// Aparência por cena (paleta da tela): jaqueta vermelha na rua, roupa preta nos interiores.
export const VISUAL_MICHAEL_RUA = 'michael_rua'
export const VISUAL_MICHAEL_DENTRO = 'michael'

// Folga além do raio para a célula contar como livre: o centro de uma célula livre nunca encosta
// num móvel, e o passo de uma célula livre à vizinha não raspa a quina.
const FOLGA_GRADE = 0.02
const INFINITO = 0x3fffffff

interface Grade {
  cena: Cena
  colunas: number
  linhas: number
  // Célula onde ele cabe e que se alcança a pé de onde o jogador entra na cena.
  alcancavel: Uint8Array
  // Custo de passar pela célula: 1, ou CUSTO_FAIXA_MICHAEL na faixa dos carros.
  custo: Uint8Array
}

const GRADES = new Map<IdCena, Grade>()
const PARADAS = new Map<string, ParadaMichael | null>()
const CAMPOS = new Map<string, Int32Array>()

function centro(i: number): number {
  return (i + 0.5) * CELULA_MICHAEL
}

// Onde o jogador entra na cena: o começo da partida (rua) e o destino de cada porta para ela.
function entradas(id: IdCena): { x: number; z: number }[] {
  const saida: { x: number; z: number }[] = id === 'rua' ? [{ x: POSICAO_INICIAL.x, z: POSICAO_INICIAL.z }] : []
  for (const c of Object.values(CENAS)) for (const p of c.portas) if (p.destino.cena === id) saida.push({ x: p.destino.x, z: p.destino.z })
  return saida
}

function naFaixaDeCarro(z: number): boolean {
  for (const f of FAIXAS_CARROS) if (z + RAIO_MICHAEL > f.z - MARGEM_FAIXA && z - RAIO_MICHAEL < f.z + LARGURA_CARRO + MARGEM_FAIXA) return true
  return false
}

function grade(id: IdCena): Grade {
  const pronta = GRADES.get(id)
  if (pronta) return pronta
  const cena = CENAS[id]
  const colunas = Math.floor(cena.largura / CELULA_MICHAEL)
  const linhas = Math.floor(cena.profundidade / CELULA_MICHAEL)
  const livre = new Uint8Array(colunas * linhas)
  const custo = new Uint8Array(colunas * linhas)
  const obstaculos = bloqueios(cena)
  const r = RAIO_MICHAEL + FOLGA_GRADE
  const naLinha: Retangulo[] = []
  for (let k = 0; k < linhas; k++) {
    const z = centro(k)
    naLinha.length = 0
    for (const o of obstaculos) if (z + r > o.z && z - r < o.z + o.profundidade) naLinha.push(o)
    const custoDaLinha = id === 'rua' && naFaixaDeCarro(z) ? CUSTO_FAIXA_MICHAEL : 1
    for (let i = 0; i < colunas; i++) {
      const x = centro(i)
      custo[k * colunas + i] = custoDaLinha
      if (x < r || x > cena.largura - r || z < r || z > cena.profundidade - r) continue
      let ok = true
      for (const o of naLinha) {
        if (x + r > o.x && x - r < o.x + o.largura) {
          ok = false
          break
        }
      }
      if (ok) livre[k * colunas + i] = 1
    }
  }
  // Só o que se alcança das entradas: um vão fechado entre móveis não vira caminho nem parada.
  const alcancavel = new Uint8Array(colunas * linhas)
  const fila: number[] = []
  for (const e of entradas(id)) {
    const c = celulaLivreMaisPerto(livre, colunas, linhas, e.x, e.z)
    if (c >= 0 && !alcancavel[c]) {
      alcancavel[c] = 1
      fila.push(c)
    }
  }
  while (fila.length > 0) {
    const c = fila.pop()!
    const i = c % colunas
    const k = (c - i) / colunas
    if (i > 0) visitar(c - 1)
    if (i < colunas - 1) visitar(c + 1)
    if (k > 0) visitar(c - colunas)
    if (k < linhas - 1) visitar(c + colunas)
  }
  function visitar(v: number) {
    if (livre[v] && !alcancavel[v]) {
      alcancavel[v] = 1
      fila.push(v)
    }
  }
  const g = { cena, colunas, linhas, alcancavel, custo }
  GRADES.set(id, g)
  return g
}

function celulaLivreMaisPerto(livre: Uint8Array, colunas: number, linhas: number, x: number, z: number): number {
  const i0 = Math.floor(x / CELULA_MICHAEL)
  const k0 = Math.floor(z / CELULA_MICHAEL)
  for (let raio = 0; raio <= 4; raio++) {
    for (let dk = -raio; dk <= raio; dk++) {
      for (let di = -raio; di <= raio; di++) {
        const i = i0 + di
        const k = k0 + dk
        if (i < 0 || k < 0 || i >= colunas || k >= linhas) continue
        if (livre[k * colunas + i]) return k * colunas + i
      }
    }
  }
  return -1
}

function retanguloDo(esc: Esconderijo): Retangulo {
  const cena = CENAS[esc.cena]
  const npc = cena.npcs.find((n) => n.id === esc.id)
  if (npc) return { x: npc.x - RAIO_NPC, z: npc.z - RAIO_NPC, largura: 2 * RAIO_NPC, profundidade: 2 * RAIO_NPC }
  const s = cena.solidos.find((s) => s.id === esc.id)!
  return { x: s.x, z: s.z, largura: s.largura, profundidade: s.profundidade }
}

/**
 * Onde ele para diante do esconderijo: a célula alcançável e fora do asfalto mais perto de
 * DIST_PARADA_MICHAEL (da borda dele à borda do objeto) sem ficar mais perto que isso; num
 * interior onde não cabe, a mais longe. Null se não houver nenhuma.
 */
export function paradaDoEsconderijo(esc: Esconderijo): ParadaMichael | null {
  if (PARADAS.has(esc.chave)) return PARADAS.get(esc.chave)!
  const g = grade(esc.cena)
  const r = retanguloDo(esc)
  const alcance = DIST_PARADA_MICHAEL + RAIO_MICHAEL + CELULA_MICHAEL
  const alvo2 = DIST_PARADA_MICHAEL * DIST_PARADA_MICHAEL
  const asfalto = CENAS[esc.cena].decoracoes.filter((d) => d.visual === 'asfalto')
  const i0 = Math.max(0, Math.floor((r.x - alcance) / CELULA_MICHAEL))
  const i1 = Math.min(g.colunas - 1, Math.floor((r.x + r.largura + alcance) / CELULA_MICHAEL))
  const k0 = Math.max(0, Math.floor((r.z - alcance) / CELULA_MICHAEL))
  const k1 = Math.min(g.linhas - 1, Math.floor((r.z + r.profundidade + alcance) / CELULA_MICHAEL))
  let melhor: ParadaMichael | null = null
  let melhorD2 = -1
  for (let k = k0; k <= k1; k++) {
    for (let i = i0; i <= i1; i++) {
      if (!g.alcancavel[k * g.colunas + i]) continue
      const x = centro(i)
      const z = centro(k)
      if (asfalto.some((a) => x + RAIO_MICHAEL > a.x && x - RAIO_MICHAEL < a.x + a.largura && z + RAIO_MICHAEL > a.z && z - RAIO_MICHAEL < a.z + a.profundidade)) continue
      const fx = Math.max(r.x - (x + RAIO_MICHAEL), 0, x - RAIO_MICHAEL - (r.x + r.largura))
      const fz = Math.max(r.z - (z + RAIO_MICHAEL), 0, z - RAIO_MICHAEL - (r.z + r.profundidade))
      const d2 = fx * fx + fz * fz
      // Sem raiz: entre as que chegam na distância, a mais perto dela; senão, a mais longe.
      const melhora = melhorD2 < alvo2 ? d2 > melhorD2 : d2 >= alvo2 && d2 < melhorD2
      if (melhora) {
        melhorD2 = d2
        melhor = { chave: esc.chave, x, z, olharX: r.x + r.largura / 2, olharZ: r.z + r.profundidade / 2 }
      }
    }
  }
  PARADAS.set(esc.chave, melhor)
  return melhor
}

// Custo de cada célula até a parada (Dijkstra com baldes: custos inteiros pequenos). Fora do
// alcançável, INFINITO.
function campoAte(parada: ParadaMichael, cena: IdCena): Int32Array {
  const pronto = CAMPOS.get(parada.chave)
  if (pronto) return pronto
  const g = grade(cena)
  const n = g.colunas * g.linhas
  const dist = new Int32Array(n).fill(INFINITO)
  const nBaldes = CUSTO_FAIXA_MICHAEL + 1
  const baldes: number[][] = []
  for (let b = 0; b < nBaldes; b++) baldes.push([])
  const alvo = Math.floor(parada.z / CELULA_MICHAEL) * g.colunas + Math.floor(parada.x / CELULA_MICHAEL)
  dist[alvo] = 0
  baldes[0]!.push(alvo)
  let pendentes = 1
  for (let d = 0; pendentes > 0; d++) {
    const balde = baldes[d % nBaldes]!
    while (balde.length > 0) {
      const c = balde.pop()!
      pendentes--
      if (dist[c] !== d) continue
      const i = c % g.colunas
      const k = (c - i) / g.colunas
      if (i > 0) relaxar(c - 1, d)
      if (i < g.colunas - 1) relaxar(c + 1, d)
      if (k > 0) relaxar(c - g.colunas, d)
      if (k < g.linhas - 1) relaxar(c + g.colunas, d)
    }
  }
  function relaxar(v: number, d: number) {
    if (!g.alcancavel[v]) return
    const nd = d + g.custo[v]!
    if (nd >= dist[v]!) return
    dist[v] = nd
    baldes[nd % nBaldes]!.push(v)
    pendentes++
  }
  CAMPOS.set(parada.chave, dist)
  return dist
}

/** Os pontos da volta nesta cena: esconderijos com cartão, na ordem de ESCONDERIJOS. */
export function rotaDoMichael(estado: EstadoMundo, cena: IdCena): ParadaMichael[] {
  const rota: ParadaMichael[] = []
  for (const esc of ESCONDERIJOS) {
    if (esc.cena !== cena || !estado.cartoes.escondidos[esc.chave]) continue
    const p = paradaDoEsconderijo(esc)
    if (p) rota.push(p)
  }
  return rota
}

export function criarMichael(): Michael {
  return {
    cena: null,
    visual: VISUAL_MICHAEL_RUA,
    rota: [],
    ponto: 0,
    espera: 0,
    x: 0,
    z: 0,
    xAnterior: 0,
    zAnterior: 0,
    dirX: 0,
    dirZ: 1,
    andando: false,
    correndo: false,
    fasePasso: 0,
    desvio: 0,
    ladoDesvio: 1,
    travado: 0,
    tombo: 0,
    tomboX: 0,
    tomboZ: 0,
    gritoEm: null,
  }
}

/** Entrou numa cena (ou começou a partida): ele aparece parado no primeiro ponto, ou some. */
export function entrarMichael(estado: EstadoMundo): void {
  const m = estado.michael
  const rota = rotaDoMichael(estado, estado.cena)
  m.rota = rota
  m.ponto = 0
  m.tombo = 0
  m.desvio = 0
  m.travado = 0
  m.andando = false
  m.correndo = false
  m.visual = estado.cena === 'rua' ? VISUAL_MICHAEL_RUA : VISUAL_MICHAEL_DENTRO
  const p = rota[0]
  if (!p) {
    m.cena = null
    return
  }
  m.cena = estado.cena
  m.x = m.xAnterior = p.x
  m.z = m.zAnterior = p.z
  m.espera = TICKS_PARADA_MICHAEL
  m.dirX = p.olharX - p.x
  m.dirZ = p.olharZ - p.z
}

/** Na cena do jogador e de pé: pode apanhar. */
export function michaelDePe(estado: EstadoMundo): boolean {
  return estado.michael.cena === estado.cena && estado.michael.tombo === 0
}

/** O A nele: o grito (a tela toca o som e mostra o balão quando `gritoEm` muda). */
export function gritarMichael(estado: EstadoMundo): void {
  if (estado.michael.cena === estado.cena) estado.michael.gritoEm = estado.tick
}



/** Soco: cai pela linha do tempo do tombo e, de pé, retoma a volta de onde estava. */
export function derrubarMichael(estado: EstadoMundo, sentidoX: number, sentidoZ: number): void {
  const m = estado.michael
  derrubar(m, sentidoX, sentidoZ)
  m.andando = false
  m.correndo = false
  m.dirX = 0 - sentidoX
  m.dirZ = 0 - sentidoZ
}

// Próximo ponto a mirar: a melhor vizinha (8 direções; diagonal só com as duas laterais livres) da
// melhor vizinha, para o passo não parar no centro de cada célula. Na célula da parada, a parada.
function mira(g: Grade, dist: Int32Array, m: { x: number; z: number }, p: ParadaMichael): { x: number; z: number } {
  const i = Math.floor(m.x / CELULA_MICHAEL)
  const k = Math.floor(m.z / CELULA_MICHAEL)
  let c = i >= 0 && k >= 0 && i < g.colunas && k < g.linhas ? k * g.colunas + i : -1
  if (c < 0 || dist[c]! >= INFINITO) {
    // Empurrado para fora do caminho (tombo, quina): volta para a célula boa mais perto.
    c = melhorPorPerto(g, dist, i, k)
    if (c < 0) return { x: p.x, z: p.z }
    return { x: centro(c % g.colunas), z: centro((c - (c % g.colunas)) / g.colunas) }
  }
  if (dist[c] === 0) return { x: p.x, z: p.z }
  const v1 = melhorVizinha(g, dist, c)
  if (dist[v1] === 0) return { x: p.x, z: p.z }
  const v2 = melhorVizinha(g, dist, v1)
  const alvo = dist[v2]! < dist[v1]! ? v2 : v1
  const ai = alvo % g.colunas
  return { x: centro(ai), z: centro((alvo - ai) / g.colunas) }
}

function melhorVizinha(g: Grade, dist: Int32Array, c: number): number {
  const i = c % g.colunas
  const k = (c - i) / g.colunas
  let melhor = c
  const ok = (ni: number, nk: number) => ni >= 0 && nk >= 0 && ni < g.colunas && nk < g.linhas && dist[nk * g.colunas + ni]! < INFINITO
  for (let dk = -1; dk <= 1; dk++) {
    for (let di = -1; di <= 1; di++) {
      if (di === 0 && dk === 0) continue
      const ni = i + di
      const nk = k + dk
      if (!ok(ni, nk)) continue
      if (di !== 0 && dk !== 0 && (!ok(i + di, k) || !ok(i, k + dk))) continue
      const v = nk * g.colunas + ni
      if (dist[v]! < dist[melhor]!) melhor = v
    }
  }
  return melhor
}

function melhorPorPerto(g: Grade, dist: Int32Array, i0: number, k0: number): number {
  let melhor = -1
  for (let dk = -4; dk <= 4; dk++) {
    for (let di = -4; di <= 4; di++) {
      const i = i0 + di
      const k = k0 + dk
      if (i < 0 || k < 0 || i >= g.colunas || k >= g.linhas) continue
      const v = k * g.colunas + i
      if (dist[v]! < INFINITO && (melhor < 0 || dist[v]! < dist[melhor]!)) melhor = v
    }
  }
  return melhor
}

/**
 * Próximo ponto para ir de (x, z) até (alvoX, alvoZ) pela grade do Michael, desviando dos móveis.
 * `chave` guarda o campo de custo do destino (calculado uma vez). Serve a quem volta ao posto.
 */
export function miraNaGrade(cena: IdCena, chave: string, alvoX: number, alvoZ: number, x: number, z: number): { x: number; z: number } {
  const p: ParadaMichael = { chave, x: alvoX, z: alvoZ, olharX: alvoX, olharZ: alvoZ }
  return mira(grade(cena), campoAte(p, cena), { x, z }, p)
}

/** Um tick do Michael, na cena do jogador. */
export function passoMichael(estado: EstadoMundo): void {
  const m = estado.michael
  m.xAnterior = m.x
  m.zAnterior = m.z
  m.andando = false
  m.correndo = false
  if (m.cena !== estado.cena) return
  const cena = CENAS[m.cena]
  const obstaculos = [...bloqueios(cena), ...caixasDosCarros(estado)]

  if (m.tombo > 0) {
    const v = arrastoDoTick(m)
    if (v > 0) {
      const novo = moverCaixa(cena, obstaculos, RAIO_MICHAEL, m.x, m.z, m.tomboX * v, m.tomboZ * v)
      m.x = novo.x
      m.z = novo.z
    }
    avancarTombo(m)
    return
  }

  const p = m.rota[m.ponto]!
  if (m.espera > 0) {
    m.espera -= 1
    m.dirX = p.olharX - m.x
    m.dirZ = p.olharZ - m.z
    if (m.espera === 0) m.ponto = (m.ponto + 1) % m.rota.length
    return
  }

  const vel = m.cena === 'rua' ? VEL_MICHAEL_CORRENDO : VEL_MICHAEL_ANDANDO
  const g = grade(m.cena)
  const alvo = mira(g, campoAte(p, m.cena), m, p)
  const a = alvo.x - m.x
  const b = alvo.z - m.z
  const n = norma(a, b)
  const chegando = alvo.x === p.x && alvo.z === p.z && n <= vel
  let passoX = chegando ? a : (vel * a) / n
  let passoZ = chegando ? b : (vel * b) / n
  if (n === 0) passoX = passoZ = 0
  if (m.desvio > 0) {
    // Travado (um carro parado na frente dele, de frente): anda de lado um pouco.
    m.desvio -= 1
    const px = passoX
    passoX = 0 - passoZ * m.ladoDesvio
    passoZ = px * m.ladoDesvio
  }
  const novo = moverCaixa(cena, obstaculos, RAIO_MICHAEL, m.x, m.z, passoX, passoZ)
  // `x + (p.x − x)` nem sempre dá `p.x` em ponto flutuante: chegou, fica exatamente na parada.
  if (chegando && m.desvio === 0 && novo.x - p.x < 1e-9 && p.x - novo.x < 1e-9 && novo.z - p.z < 1e-9 && p.z - novo.z < 1e-9) {
    novo.x = p.x
    novo.z = p.z
  }
  const andou = novo.x !== m.x || novo.z !== m.z
  m.x = novo.x
  m.z = novo.z
  if (andou) {
    m.travado = 0
    m.andando = true
    m.correndo = m.cena === 'rua'
    m.dirX = passoX
    m.dirZ = passoZ
    m.fasePasso += m.correndo ? PASSO_CORRENDO : PASSO_ANDANDO
  } else if (n > 0) {
    m.travado += 1
    if (m.travado >= TICKS_TRAVADO_MICHAEL) {
      m.travado = 0
      m.desvio = TICKS_DESVIO_MICHAEL
      m.ladoDesvio = 0 - m.ladoDesvio
    }
  }
  if (m.x === p.x && m.z === p.z) {
    m.espera = TICKS_PARADA_MICHAEL
    m.desvio = 0
    m.dirX = p.olharX - p.x
    m.dirZ = p.olharZ - p.z
  }
}
