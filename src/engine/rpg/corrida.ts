import { caixasDosCarros } from './carros.ts'
import { CENAS, GRID, LUGAR_DO_JOGADOR_NO_GRID, PISTA } from './cenas.ts'
import { bloqueios, livre, moverCaixa } from './colisao.ts'
import {
  ACEL_PATINETE,
  COMPRIMENTO_CARRO,
  FATOR_DIAGONAL,
  DIST_FREIO_PERTO,
  FATOR_FREIO_DESVIO,
  FATOR_FREIO_PERTO,
  FATOR_TURBO,
  FREIO_PATINETE,
  LIMITE_LATERAL,
  MARGEM_DESVIO,
  RAIO_FIGURANTE,
  RAIO_JOGADOR,
  RASPAO_CORRIDA,
  RETA_PARA_TURBO,
  RIVAIS_CORRIDA,
  TICKS_INVULNERAVEL,
  TICKS_LARGADA,
  TICKS_RECARGA_TURBO,
  TICKS_TOMBO,
  TICKS_TURBO,
  VEL_DESVIO,
  VEL_PATINETE_CORRIDA,
  VEL_RIVAIS,
  VEL_VOLTA_LINHA,
  VISAO_RIVAL,
  VOLTAS_CORRIDA,
} from './constantes.ts'
import { ELENCO } from './elenco.ts'
import { norma } from './figurantes.ts'
import { arrastoDoTick, avancarTombo, derrubar } from './tombo.ts'
import type { Checkpoint, Corrida, Entrada, EstadoMundo, Figurante, Progresso, Retangulo, Rival, Tombo } from './tipos.ts'

// Corrida de patinetes em volta do quarteirão: o jogador e 10 pessoas do time, três voltas pelos
// checkpoints da PISTA, em ordem. Mora no motor, como os carros e a Livia: os rivais desviam do
// trânsito a cada tick e o resultado precisa repetir igual com o mesmo log. Não gasta o estado.rng
// (quem corre sai da ordem do ELENCO e do tick da largada) e é só `+ − × ÷`.
//
// Bater num carro ou num pedestre de pé derruba do patinete (a mesma linha do tempo do tombo) e,
// ao levantar, renasce no centro do último checkpoint, virado para a pista, com a invulnerabilidade
// de depois do tombo. O pedestre atropelado cai também. Corredores se atravessam, como figurantes.

export const ID_JOGADOR_CORRIDA = 'jogador'

const N = PISTA.length

function sinal(n: number): number {
  return n > 0 ? 1 : n < 0 ? -1 : 0
}

function novoProgresso(): Progresso {
  // A largada fica depois da linha (checkpoint 0): o primeiro a passar é o 1.
  return { voltas: 0, proximo: 1, turbo: 0, recargaTurbo: 0, chegada: null, quedas: 0 }
}

// Quem corre: os 10 primeiros do elenco depois do escolhido, a partir de uma posição que muda com
// o tick da largada. Cada corrida traz outro pelotão, sem sortear.
function escolherRivais(personagem: string, tick: number): { id: string; visual: string }[] {
  const outros = ELENCO.filter((p) => p.id !== personagem)
  const inicio = tick % outros.length
  const saida = []
  for (let i = 0; i < Math.min(RIVAIS_CORRIDA, outros.length); i++) saida.push(outros[(inicio + i) % outros.length]!)
  return saida
}

// Carro parado em cima do grid sai da frente: o da mão da corrida vai para trás da última fila,
// o da contramão, para a frente da primeira. Os dois param pelos corredores até a pista abrir.
function liberarGrid(estado: EstadoMundo) {
  const xs = GRID.map((g) => g.x)
  const de = Math.min(...xs) - RAIO_JOGADOR - 0.5
  const ate = Math.max(...xs) + RAIO_JOGADOR + 0.5
  for (const c of estado.carros) {
    if (c.faixa > 1 || c.x + COMPRIMENTO_CARRO <= de || c.x >= ate) continue
    c.x = c.faixa === 1 ? de - COMPRIMENTO_CARRO - 1 : ate + 1
    c.xAnterior = c.x
    c.vel = 0
  }
}

/** Começa a corrida (o A numa estação de patinetes): todo mundo no grid e a contagem de 3 s. */
export function comecarCorrida(estado: EstadoMundo): void {
  const j = estado.jogador
  const lugar = GRID[LUGAR_DO_JOGADOR_NO_GRID]!
  Object.assign(j, { x: lugar.x, z: lugar.z, dirX: 1, dirZ: 0, andando: false, correndo: false, tombo: 0, tomboX: 0, tomboZ: 0, invulneravel: 0, soco: 0, chute: 0, carga: 0 })
  const vagas = GRID.filter((_, i) => i !== LUGAR_DO_JOGADOR_NO_GRID)
  const rivais: Rival[] = escolherRivais(estado.personagem, estado.tick).map((p, i) => {
    const g = vagas[i]!
    const linha = g.z - PISTA[0]!.cz
    return {
      id: p.id,
      visual: p.visual,
      x: g.x,
      z: g.z,
      xAnterior: g.x,
      zAnterior: g.z,
      dirX: 1,
      dirZ: 0,
      vel: 0,
      velMax: VEL_RIVAIS[i % VEL_RIVAIS.length]!,
      lateral: linha,
      linha,
      invulneravel: 0,
      tombo: 0,
      tomboX: 0,
      tomboZ: 0,
      ...novoProgresso(),
    }
  })
  estado.dialogo = null
  estado.alvo = null
  estado.trocasDeCena += 1
  liberarGrid(estado)
  estado.corrida = {
    fase: 'largada',
    inicio: estado.tick,
    largada: estado.tick + TICKS_LARGADA,
    jogador: novoProgresso(),
    vel: 0,
    rivais,
    chegadas: [],
    posicao: LUGAR_DO_JOGADOR_NO_GRID + 1,
    classificacaoFinal: null,
  }
}

/** Sai da corrida no meio (pela pausa): fora do passo, como a troca de personagem. */
export function abandonarCorrida(estado: EstadoMundo): boolean {
  if (!estado.corrida) return false
  estado.corrida = null
  estado.jogador.andando = false
  estado.jogador.correndo = false
  return true
}

function dentro(x: number, z: number, r: Retangulo): boolean {
  return x >= r.x && x <= r.x + r.largura && z >= r.z && z <= r.z + r.profundidade
}

// Passou pelo próximo checkpoint? Na linha de chegada, fecha a volta; na última, a chegada.
function passarCheckpoint(c: Corrida, p: Progresso, id: string, x: number, z: number, tick: number) {
  if (!dentro(x, z, PISTA[p.proximo]!)) return
  if (p.proximo === 0 && p.chegada === null) {
    p.voltas += 1
    if (p.voltas >= VOLTAS_CORRIDA) {
      p.chegada = tick
      c.chegadas.push(id)
    }
  }
  p.proximo = (p.proximo + 1) % N
}

// Turbo: liga com o pedido e a recarga zerada; acabou, a recarga começa.
function avancarTurbo(p: Progresso, pedido: boolean) {
  if (p.turbo > 0) {
    p.turbo -= 1
    if (p.turbo === 0) p.recargaTurbo = TICKS_RECARGA_TURBO
  } else if (p.recargaTurbo > 0) p.recargaTurbo -= 1
  else if (pedido) p.turbo = TICKS_TURBO
}

function caiu(p: Progresso, t: Tombo, ux: number, uz: number) {
  derrubar(t, ux, uz)
  p.quedas += 1
  if (p.turbo > 0) {
    p.turbo = 0
    p.recargaTurbo = TICKS_RECARGA_TURBO
  }
}

// Quem do elenco está na corrida não anda a pé ao mesmo tempo: o figurante dele some do desenho e
// não derruba ninguém até a corrida acabar.
function correndo(estado: EstadoMundo, f: Figurante): boolean {
  return f.elenco !== null && estado.corrida !== null && estado.corrida.rivais.some((r) => r.id === f.elenco)
}

// Em (x, z), indo no sentido (ux, uz), encosta num carro ou num pedestre de pé? Devolve o pedestre
// (para derrubá-lo junto), true para carro, null para nada. Raspão de lado não derruba: andando reto,
// a caixa do patinete é RASPAO_CORRIDA mais estreita na largura (a colisão normal segura o
// encostado); de frente, conta a caixa inteira.
function batida(estado: EstadoMundo, caixas: Retangulo[], x: number, z: number, ux: number, uz: number): Figurante | true | null {
  const reto = ux === 0 || uz === 0
  const hx = reto && ux === 0 ? RAIO_JOGADOR - RASPAO_CORRIDA : RAIO_JOGADOR
  const hz = reto && uz === 0 ? RAIO_JOGADOR - RASPAO_CORRIDA : RAIO_JOGADOR
  for (const r of caixas) if (x + hx > r.x && x - hx < r.x + r.largura && z + hz > r.z && z - hz < r.z + r.profundidade) return true
  for (const f of estado.figurantes) {
    if (f.tombo > 0 || correndo(estado, f)) continue
    const dx = f.x - x
    const dz = f.z - z
    const ax = hx + RAIO_FIGURANTE
    const az = hz + RAIO_FIGURANTE
    if (dx < ax && -dx < ax && dz < az && -dz < az) return f
  }
  return null
}

function atropelarPedestre(f: Figurante | true, ux: number, uz: number) {
  if (f === true) return
  derrubar(f, ux, uz)
  f.andando = false
  f.espera = 0
  f.susto = 0
}

// Onde renasce quem caiu: o centro do último checkpoint passado, deslocado para a linha (rival).
function pontoDeRenascer(p: Progresso, linha: number): { cp: Checkpoint; x: number; z: number } {
  const cp = PISTA[(p.proximo - 1 + N) % N]!
  return { cp, x: cp.cx + cp.normalX * linha, z: cp.cz + cp.normalZ * linha }
}

// Caído: arrasto e linha do tempo do tombo. No fim, renasce no último checkpoint, se o lugar não
// estiver embaixo de um carro (senão espera no chão o carro passar). Devolve true se renasceu.
function passoCaido(estado: EstadoMundo, t: Tombo & { x: number; z: number; dirX: number; dirZ: number; invulneravel: number }, p: Progresso, linha: number, caixas: Retangulo[]): boolean {
  const v = arrastoDoTick(t)
  if (v > 0) {
    const novo = moverCaixa(CENAS.rua, [...bloqueios(CENAS.rua), ...caixas], RAIO_JOGADOR, t.x, t.z, t.tomboX * v, t.tomboZ * v)
    t.x = novo.x
    t.z = novo.z
  }
  if (t.tombo < TICKS_TOMBO) {
    avancarTombo(t)
    return false
  }
  // Carro parado em cima do lugar (parou pelo jogador, que ficou na faixa depois da chegada) não sai
  // dali: tenta a linha do outro lado e o centro do checkpoint antes de esperar.
  let r = pontoDeRenascer(p, linha)
  if (!livre(r.x, r.z, RAIO_JOGADOR, caixas)) r = pontoDeRenascer(p, 0 - linha)
  if (!livre(r.x, r.z, RAIO_JOGADOR, caixas)) r = pontoDeRenascer(p, 0)
  if (!livre(r.x, r.z, RAIO_JOGADOR, caixas)) return false
  t.tombo = 0
  t.x = r.x
  t.z = r.z
  t.dirX = r.cp.dirX
  t.dirZ = r.cp.dirZ
  t.invulneravel = TICKS_INVULNERAVEL
  return true
}

function passoJogador(estado: EstadoMundo, c: Corrida, entrada: Entrada, caixas: Retangulo[]) {
  const j = estado.jogador
  const p = c.jogador
  j.andando = false
  avancarTurbo(p, entrada.correr && j.tombo === 0)
  j.correndo = p.turbo > 0
  if (j.tombo > 0) {
    c.vel = 0
    passoCaido(estado, j, p, 0, caixas)
    return
  }
  const dx = sinal(entrada.dx)
  const dz = sinal(entrada.dz)
  const max = p.turbo > 0 ? VEL_PATINETE_CORRIDA * FATOR_TURBO : VEL_PATINETE_CORRIDA
  if (dx !== 0 || dz !== 0) {
    j.dirX = dx
    j.dirZ = dz
    c.vel = c.vel < max ? Math.min(max, c.vel + ACEL_PATINETE * (p.turbo > 0 ? 2 : 1)) : Math.max(max, c.vel - FREIO_PATINETE)
  } else c.vel = Math.max(0, c.vel - FREIO_PATINETE)
  if (c.vel <= 0) return
  const fator = j.dirX !== 0 && j.dirZ !== 0 ? FATOR_DIAGONAL : 1
  const ux = j.dirX * fator
  const uz = j.dirZ * fator
  const px = ux * c.vel
  const pz = uz * c.vel
  if (j.invulneravel === 0) {
    const bateu = batida(estado, caixas, j.x + px, j.z + pz, j.dirX, j.dirZ)
    if (bateu) {
      atropelarPedestre(bateu, ux, uz)
      caiu(p, j, ux, uz)
      c.vel = 0
      return
    }
  }
  const novo = moverCaixa(CENAS.rua, [...bloqueios(CENAS.rua), ...caixas], RAIO_JOGADOR, j.x, j.z, px, pz)
  j.x = novo.x
  j.z = novo.z
  passarCheckpoint(c, p, ID_JOGADOR_CORRIDA, j.x, j.z, estado.tick)
}

// Depois da chegada: o patinete freia sozinho até parar, sem cair (a tela mostra o pódio).
function passoJogadorChegou(estado: EstadoMundo, c: Corrida, caixas: Retangulo[]) {
  const j = estado.jogador
  j.andando = false
  j.correndo = false
  c.vel = Math.max(0, c.vel - FREIO_PATINETE / 2)
  if (c.vel <= 0 || j.tombo > 0) return
  const fator = j.dirX !== 0 && j.dirZ !== 0 ? FATOR_DIAGONAL : 1
  const novo = moverCaixa(CENAS.rua, [...bloqueios(CENAS.rua), ...caixas], RAIO_JOGADOR, j.x, j.z, j.dirX * fator * c.vel, j.dirZ * fator * c.vel)
  j.x = novo.x
  j.z = novo.z
}

interface Obstaculo {
  // Para que lado (à direita +1, à esquerda −1) há mais espaço para passar.
  lado: number
  // A menos de DIST_FREIO_PERTO: freia forte, senão bate antes de sair da frente.
  perto: boolean
}

// Carro ou pedestre de pé no caminho, até `visao` metros à frente, na largura do patinete com
// folga. O lado da fuga é o que deixa mais espaço até a borda da pista (LIMITE_LATERAL).
function obstaculoAFrente(
  estado: EstadoMundo,
  caixas: Retangulo[],
  r: Rival,
  ux: number,
  uz: number,
  lateral: number,
  visao: number,
): Obstaculo | null {
  const rx = 0 - uz
  const rz = ux
  let melhor: { along: number; lado: number } | null = null
  const considerar = (ox: number, oz: number, hx: number, hz: number) => {
    const dx = ox - r.x
    const dz = oz - r.z
    const along = dx * ux + dz * uz
    const cross = dx * rx + dz * rz
    const extAlong = (ux < 0 ? -ux : ux) * hx + (uz < 0 ? -uz : uz) * hz
    const extCross = (rx < 0 ? -rx : rx) * hx + (rz < 0 ? -rz : rz) * hz
    if (along + extAlong < 0 || along - extAlong > visao) return
    const folga = extCross + RAIO_JOGADOR + MARGEM_DESVIO
    if (cross >= folga || -cross >= folga) return
    if (melhor && along >= melhor.along) return
    const espacoDireita = LIMITE_LATERAL - (lateral + cross + extCross)
    const espacoEsquerda = lateral + cross - extCross + LIMITE_LATERAL
    melhor = { along, lado: espacoDireita >= espacoEsquerda ? 1 : -1 }
  }
  for (const c of caixas) considerar(c.x + c.largura / 2, c.z + c.profundidade / 2, c.largura / 2, c.profundidade / 2)
  for (const f of estado.figurantes) if (f.tombo === 0 && !correndo(estado, f)) considerar(f.x, f.z, RAIO_FIGURANTE, RAIO_FIGURANTE)
  const m = melhor as { along: number; lado: number } | null
  return m ? { lado: m.lado, perto: m.along < DIST_FREIO_PERTO } : null
}

function passoRival(estado: EstadoMundo, c: Corrida, r: Rival, caixas: Retangulo[]) {
  r.xAnterior = r.x
  r.zAnterior = r.z
  if (c.fase === 'largada') return
  if (r.tombo > 0) {
    r.vel = 0
    avancarTurbo(r, false)
    if (passoCaido(estado, r, r, r.linha, caixas)) {
      r.lateral = r.linha
      r.xAnterior = r.x
      r.zAnterior = r.z
    }
    return
  }
  if (r.invulneravel > 0) r.invulneravel -= 1
  const cp = PISTA[r.proximo]!
  // A linha é medida na normal do trecho (a do checkpoint de onde ele sai), não na do próximo: na
  // esquina, a normal do próximo já aponta para a rua seguinte e jogaria o rival na calçada.
  const trecho = PISTA[(r.proximo - 1 + N) % N]!
  const tx = cp.cx + trecho.normalX * r.lateral
  const tz = cp.cz + trecho.normalZ * r.lateral
  const n = norma(tx - r.x, tz - r.z)
  const ux = n > 0.001 ? (tx - r.x) / n : cp.dirX
  const uz = n > 0.001 ? (tz - r.z) / n : cp.dirZ
  const obstaculo = obstaculoAFrente(estado, caixas, r, ux, uz, r.lateral, VISAO_RIVAL)
  const pediuTurbo = !obstaculo && n > RETA_PARA_TURBO && !obstaculoAFrente(estado, caixas, r, ux, uz, r.lateral, RETA_PARA_TURBO)
  avancarTurbo(r, pediuTurbo)
  let alvo = r.turbo > 0 ? r.velMax * FATOR_TURBO : r.velMax
  if (obstaculo) alvo *= obstaculo.perto ? FATOR_FREIO_PERTO : FATOR_FREIO_DESVIO
  r.vel = r.vel < alvo ? Math.min(alvo, r.vel + ACEL_PATINETE * (r.turbo > 0 ? 2 : 1)) : Math.max(alvo, r.vel - FREIO_PATINETE)
  // Andar de lado só até a borda da pista.
  const lado = obstaculo ? obstaculo.lado : 0
  const desvio = (lado > 0 && r.lateral < LIMITE_LATERAL) || (lado < 0 && r.lateral > 0 - LIMITE_LATERAL) ? lado * VEL_DESVIO : 0
  const px = ux * r.vel - uz * desvio
  const pz = uz * r.vel + ux * desvio
  if (r.invulneravel === 0) {
    const bateu = batida(estado, caixas, r.x + px, r.z + pz, Math.abs(px) * 4 < Math.abs(pz) ? 0 : px, Math.abs(pz) * 4 < Math.abs(px) ? 0 : pz)
    if (bateu) {
      atropelarPedestre(bateu, ux, uz)
      caiu(r, r, ux, uz)
      r.vel = 0
      return
    }
  }
  const novo = moverCaixa(CENAS.rua, [...bloqueios(CENAS.rua), ...caixas], RAIO_JOGADOR, r.x, r.z, px, pz)
  // Preso num poste ou num móvel (andou menos da metade do pedido): volta para o meio da rua.
  const andou = (novo.x - r.x) * px + (novo.z - r.z) * pz
  const preso = andou < (px * px + pz * pz) / 2
  r.x = novo.x
  r.z = novo.z
  r.dirX = px
  r.dirZ = pz
  const medida = (r.x - trecho.cx) * trecho.normalX + (r.z - trecho.cz) * trecho.normalZ
  if (preso) r.lateral = medida > 0 ? Math.max(0, medida - VEL_DESVIO * 4) : Math.min(0, medida + VEL_DESVIO * 4)
  else if (desvio !== 0) r.lateral = Math.max(0 - LIMITE_LATERAL, Math.min(LIMITE_LATERAL, medida))
  else if (r.lateral < r.linha) r.lateral = Math.min(r.linha, r.lateral + VEL_VOLTA_LINHA)
  else if (r.lateral > r.linha) r.lateral = Math.max(r.linha, r.lateral - VEL_VOLTA_LINHA)
  passarCheckpoint(c, r, r.id, r.x, r.z, estado.tick)
}

interface Colocado {
  id: string
  p: Progresso
  x: number
  z: number
}

/**
 * Classificação agora (ids, do primeiro ao último): quem chegou, pela ordem de chegada; depois quem
 * corre, pelo quanto andou (checkpoints passados e a distância até o próximo).
 */
export function classificacao(estado: EstadoMundo): string[] {
  const c = estado.corrida
  if (!c) return []
  const todos: Colocado[] = [
    { id: ID_JOGADOR_CORRIDA, p: c.jogador, x: estado.jogador.x, z: estado.jogador.z },
    ...c.rivais.map((r) => ({ id: r.id, p: r as Progresso, x: r.x, z: r.z })),
  ]
  const andou = (k: Colocado) => k.p.voltas * N + ((k.p.proximo - 1 + N) % N)
  const falta = (k: Colocado) => {
    const cp = PISTA[k.p.proximo]!
    return norma(cp.cx - k.x, cp.cz - k.z)
  }
  return todos
    .slice()
    .sort((a, b) => {
      const ca = a.p.chegada === null ? -1 : c.chegadas.indexOf(a.id)
      const cb = b.p.chegada === null ? -1 : c.chegadas.indexOf(b.id)
      if (ca >= 0 || cb >= 0) return ca < 0 ? 1 : cb < 0 ? -1 : ca - cb
      return andou(b) - andou(a) || falta(a) - falta(b)
    })
    .map((k) => k.id)
}

/** Um tick da corrida, no lugar do andar do jogador (o resto do mundo segue em `passoMundo`). */
export function passoCorrida(estado: EstadoMundo, entrada: Entrada): void {
  const c = estado.corrida
  if (!c) return
  const caixas = caixasDosCarros(estado)
  const j = estado.jogador
  if (c.fase === 'largada') {
    j.andando = false
    j.correndo = false
    if (estado.tick >= c.largada) c.fase = 'correndo'
  } else if (c.fase === 'correndo') {
    passoJogador(estado, c, entrada, caixas)
  } else {
    passoJogadorChegou(estado, c, caixas)
    if (entrada.interagir || entrada.voltar) {
      estado.corrida = null
      return
    }
  }
  for (const r of c.rivais) passoRival(estado, c, r, caixas)
  if (c.fase === 'resultado') {
    c.classificacaoFinal = classificacao(estado)
    return
  }
  const ordem = classificacao(estado)
  c.posicao = ordem.indexOf(ID_JOGADOR_CORRIDA) + 1
  if (c.jogador.chegada !== null) {
    c.fase = 'resultado'
    c.classificacaoFinal = ordem
    estado.festa = { cena: 'rua', x: PISTA[0]!.cx, z: PISTA[0]!.cz, tick: estado.tick }
  }
}
