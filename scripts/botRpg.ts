// Jogador automático do RPG: acha os 26 cartões olhando onde eles estão (trapaça de propósito) e
// devolve o log de comandos, como o aparelho gravaria. Não faz parte do jogo: serve ao golden
// master do replay do ranking e para medir quanto custa refazer uma partida inteira no servidor.
// Anda por uma grade com os sólidos da cena (busca em largura), entra pelas portas e aperta o A
// só quando o alvo do motor é o que ele quer.
import { ESCONDERIJOS } from '../src/engine/rpg/cartoes.ts'
import { CENAS } from '../src/engine/rpg/cenas.ts'
import { bloqueios, livre } from '../src/engine/rpg/colisao.ts'
import { RAIO_JOGADOR } from '../src/engine/rpg/constantes.ts'
import { abandonarCorrida } from '../src/engine/rpg/corrida.ts'
import { criarMundo, ENTRADA_PARADA, passoMundo, trocarPersonagem } from '../src/engine/rpg/mundo.ts'
import { criarGravadorRpg, type ComandoRpg } from '../src/engine/rpg/replay.ts'
import type { Entrada, EstadoMundo, IdCena } from '../src/engine/rpg/tipos.ts'

const CELULA = 0.2
const FOLGA = 0.05
const LIMITE_TICKS = 60 * 60 * 60

interface Grade {
  colunas: number
  linhas: number
  livre: Uint8Array
}

const GRADES = new Map<IdCena, Grade>()
function gradeDe(id: IdCena): Grade {
  let g = GRADES.get(id)
  if (g) return g
  const cena = CENAS[id]
  const obstaculos = bloqueios(cena)
  const colunas = Math.floor(cena.largura / CELULA)
  const linhas = Math.floor(cena.profundidade / CELULA)
  const raio = RAIO_JOGADOR + FOLGA
  const celulas = new Uint8Array(colunas * linhas)
  for (let k = 0; k < linhas; k++) {
    for (let i = 0; i < colunas; i++) {
      const x = (i + 0.5) * CELULA
      const z = (k + 0.5) * CELULA
      const dentro = x >= raio && x <= cena.largura - raio && z >= raio && z <= cena.profundidade - raio
      celulas[k * colunas + i] = dentro && livre(x, z, raio, obstaculos) ? 1 : 0
    }
  }
  g = { colunas, linhas, livre: celulas }
  GRADES.set(id, g)
  return g
}

const centroDa = (i: number, k: number): [number, number] => [(i + 0.5) * CELULA, (k + 0.5) * CELULA]

// Caminho em 8 direções (sem cortar quina) até a primeira célula de `metas`.
function caminho(g: Grade, x: number, z: number, metas: Set<number>): [number, number][] | null {
  let inicio = Math.floor(z / CELULA) * g.colunas + Math.floor(x / CELULA)
  if (!g.livre[inicio]) {
    // Encostado num móvel: parte da célula livre mais perto.
    let melhor = -1
    let melhorD = Infinity
    const i0 = Math.floor(x / CELULA)
    const k0 = Math.floor(z / CELULA)
    for (let dk = -3; dk <= 3; dk++) {
      for (let di = -3; di <= 3; di++) {
        const i = i0 + di
        const k = k0 + dk
        if (i < 0 || k < 0 || i >= g.colunas || k >= g.linhas || !g.livre[k * g.colunas + i]) continue
        const d = di * di + dk * dk
        if (d < melhorD) {
          melhorD = d
          melhor = k * g.colunas + i
        }
      }
    }
    if (melhor < 0) return null
    inicio = melhor
  }
  const de = new Int32Array(g.colunas * g.linhas).fill(-1)
  de[inicio] = inicio
  const fila = [inicio]
  for (let q = 0; q < fila.length; q++) {
    const c = fila[q]!
    if (metas.has(c)) {
      const saida: [number, number][] = []
      for (let p = c; p !== inicio; p = de[p]!) saida.push(centroDa(p % g.colunas, Math.floor(p / g.colunas)))
      saida.push(centroDa(inicio % g.colunas, Math.floor(inicio / g.colunas)))
      return saida.reverse()
    }
    const i = c % g.colunas
    const k = Math.floor(c / g.colunas)
    for (let dk = -1; dk <= 1; dk++) {
      for (let di = -1; di <= 1; di++) {
        if (!di && !dk) continue
        const ni = i + di
        const nk = k + dk
        if (ni < 0 || nk < 0 || ni >= g.colunas || nk >= g.linhas) continue
        const n = nk * g.colunas + ni
        if (de[n] !== -1 || !g.livre[n]) continue
        if (di && dk && (!g.livre[k * g.colunas + ni] || !g.livre[nk * g.colunas + i])) continue
        de[n] = c
        fila.push(n)
      }
    }
  }
  return null
}

interface Meta {
  id: string
  cena: IdCena
  cx: number
  cz: number
}

function centroDoAlvo(cena: IdCena, id: string): [number, number] {
  const c = CENAS[cena]
  const npc = c.npcs.find((n) => n.id === id)
  if (npc) return [npc.x, npc.z]
  const r = c.solidos.find((s) => s.id === id) ?? c.portas.find((p) => p.id === id)!
  return [r.x + r.largura / 2, r.z + r.profundidade / 2]
}

// Células de onde o A pega `meta` agora: testa num mundo de ensaio, sem figurantes, com o que o
// jogador já revistou.
function lugaresPara(estado: EstadoMundo, meta: Meta, descartados: Set<number>): Set<number> {
  const g = gradeDe(meta.cena)
  const ensaio = criarMundo()
  ensaio.cena = meta.cena
  ensaio.figurantes = []
  ensaio.cartoes.revistados = { ...estado.cartoes.revistados }
  ensaio.jogador.fino = estado.jogador.fino
  const candidatas: [number, number][] = []
  for (let k = 0; k < g.linhas; k++) {
    for (let i = 0; i < g.colunas; i++) {
      const c = k * g.colunas + i
      if (!g.livre[c] || descartados.has(c)) continue
      const [x, z] = centroDa(i, k)
      const d = (x - meta.cx) ** 2 + (z - meta.cz) ** 2
      if (d < 9) candidatas.push([c, d])
    }
  }
  candidatas.sort((a, b) => a[1] - b[1])
  const saida = new Set<number>()
  for (const [c] of candidatas) {
    const [x, z] = centroDa(c % g.colunas, Math.floor(c / g.colunas))
    ensaio.jogador.x = x
    ensaio.jogador.z = z
    ensaio.dialogo = null
    ensaio.quadro = null
    passoMundo(ensaio, ENTRADA_PARADA)
    if (ensaio.alvo?.id === meta.id) saida.add(c)
    if (saida.size >= 6) break
  }
  return saida
}

// Próxima cena no caminho mais curto (em portas) até uma cena com cartão.
function proximaPorta(estado: EstadoMundo, faltam: Set<IdCena>): Meta | null {
  const de = new Map<IdCena, { cena: IdCena; porta: string } | null>([[estado.cena, null]])
  const fila: IdCena[] = [estado.cena]
  for (let q = 0; q < fila.length; q++) {
    const c = fila[q]!
    if (c !== estado.cena && faltam.has(c)) {
      let atual = c
      while (de.get(atual)!.cena !== estado.cena) atual = de.get(atual)!.cena
      const porta = de.get(atual)!.porta
      const [cx, cz] = centroDoAlvo(estado.cena, porta)
      return { id: porta, cena: estado.cena, cx, cz }
    }
    for (const p of CENAS[c].portas) {
      if (de.has(p.destino.cena)) continue
      de.set(p.destino.cena, { cena: c, porta: p.id })
      fila.push(p.destino.cena)
    }
  }
  return null
}

const sinal = (n: number, zona: number) => (n > zona ? 1 : n < -zona ? -1 : 0)

export interface OpcoesBotRpg {
  // Toca na Livia neste tick (abre a conversa de longe, se ela estiver de pé na rua).
  clicarLiviaEm?: number
  // Troca de personagem neste tick, fora do passo, como a tela faz.
  trocarEm?: { tick: number; personagem: string }
}

export interface PartidaDoBot {
  log: readonly ComandoRpg[]
  estado: EstadoMundo
}

export function jogarRpg(semente: number, personagem: string, opcoes: OpcoesBotRpg = {}): PartidaDoBot {
  const estado = criarMundo(semente, personagem)
  const gravador = criarGravadorRpg()
  let meta: Meta | null = null
  let rota: [number, number][] = []
  let passoDaRota = 0
  let descartados = new Set<number>()
  let paradoNoLugar = 0
  let ultimaPosicao = { x: estado.jogador.x, z: estado.jogador.z, tick: 0 }
  let empurrao = 0
  let empurraoDir = { dx: 1, dz: 0 }

  const planejar = () => {
    const faltam = Object.keys(estado.cartoes.escondidos).filter((k) => !estado.cartoes.revistados[k])
    const aqui = ESCONDERIJOS.filter((e) => e.cena === estado.cena && faltam.includes(e.chave))
    if (aqui.length > 0) {
      const { x, z } = estado.jogador
      const perto = aqui
        .map((e) => {
          const [cx, cz] = centroDoAlvo(e.cena, e.id)
          return { id: e.id, cena: e.cena, cx, cz, d: (cx - x) ** 2 + (cz - z) ** 2 }
        })
        .sort((a, b) => a.d - b.d)[0]!
      meta = perto
    } else {
      meta = proximaPorta(estado, new Set(ESCONDERIJOS.filter((e) => faltam.includes(e.chave)).map((e) => e.cena)))
    }
    if (!meta) return
    const lugares = lugaresPara(estado, meta, descartados)
    rota = caminho(gradeDe(estado.cena), estado.jogador.x, estado.jogador.z, lugares) ?? []
    passoDaRota = 0
    paradoNoLugar = 0
  }

  const decidir = (): Entrada => {
    const j = estado.jogador
    if (estado.dialogo || estado.quadro) return { ...ENTRADA_PARADA, voltar: true }
    if (j.tombo > 0) return ENTRADA_PARADA
    if (empurrao > 0) {
      empurrao -= 1
      if (empurrao === 0) meta = null
      return { ...ENTRADA_PARADA, ...empurraoDir }
    }
    if (estado.tick - ultimaPosicao.tick >= 90) {
      const andou = Math.abs(j.x - ultimaPosicao.x) + Math.abs(j.z - ultimaPosicao.z)
      // Preso (carro parado na frente, quina): sai de lado e planeja de novo.
      if (andou < 0.05 && rota.length > 0 && passoDaRota < rota.length - 1) {
        const lados = [
          { dx: 1, dz: 0 },
          { dx: 0, dz: 1 },
          { dx: -1, dz: 0 },
          { dx: 0, dz: -1 },
        ]
        empurraoDir = lados[Math.floor(estado.tick / 90) % 4]!
        empurrao = 30
      }
      ultimaPosicao = { x: j.x, z: j.z, tick: estado.tick }
    }
    if (!meta || meta.cena !== estado.cena) planejar()
    if (!meta) return ENTRADA_PARADA
    if (rota.length === 0) {
      descartados = new Set()
      meta = null
      return ENTRADA_PARADA
    }
    while (passoDaRota < rota.length - 1) {
      const [wx, wz] = rota[passoDaRota]!
      if (Math.max(Math.abs(wx - j.x), Math.abs(wz - j.z)) > 0.16) break
      passoDaRota += 1
    }
    const [wx, wz] = rota[passoDaRota]!
    const [fx, fz] = rota[rota.length - 1]!
    const ultimo = passoDaRota === rota.length - 1
    const chegou = ultimo && Math.max(Math.abs(wx - j.x), Math.abs(wz - j.z)) < 0.07
    if (chegou || (ultimo && estado.alvo?.id === meta.id)) {
      if (estado.alvo?.id === meta.id) {
        meta = null
        descartados = new Set()
        return { ...ENTRADA_PARADA, interagir: true }
      }
      paradoNoLugar += 1
      if (paradoNoLugar > 20) {
        descartados.add(Math.floor(fz / CELULA) * gradeDe(estado.cena).colunas + Math.floor(fx / CELULA))
        meta = null
      }
      return ENTRADA_PARADA
    }
    const longe = Math.abs(fx - j.x) + Math.abs(fz - j.z) > 1.2
    return { ...ENTRADA_PARADA, dx: sinal(wx - j.x, 0.03), dz: sinal(wz - j.z, 0.03), correr: longe }
  }

  while (estado.cartoes.concluidoEm === null && estado.tick < LIMITE_TICKS) {
    if (opcoes.trocarEm && estado.tick === opcoes.trocarEm.tick && trocarPersonagem(estado, opcoes.trocarEm.personagem)) {
      gravador.trocou(estado.tick, opcoes.trocarEm.personagem)
    }
    if (estado.corrida && abandonarCorrida(estado)) gravador.abandonou(estado.tick)
    let entrada = decidir()
    if (opcoes.clicarLiviaEm === estado.tick) entrada = { ...ENTRADA_PARADA, clicarLivia: true }
    gravador.passo(estado.tick, entrada)
    passoMundo(estado, entrada)
  }
  return { log: gravador.log, estado }
}
