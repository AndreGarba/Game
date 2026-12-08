import * as THREE from 'three'
import {
  CENAS,
  COMPRIMENTO_CARRO,
  FAIXAS_CARROS,
  LARGURA_CARRO,
  MESA_DA_CANETA,
  PISTA,
  TICKS_CAINDO,
  TICKS_LEVANTANDO,
  TICKS_NO_CHAO,
  TICKS_SOCO,
  TICKS_SOCO_IMPACTO,
  TICKS_BOTE,
  TICKS_BOTE_ESTICA,
  TICKS_CHUTE,
  TICKS_CHUTE_IMPACTO,
  TICKS_SUSTO_PATINETE,
  TICKS_MERGULHO_GOLEIRO,
  ID_LIVIA,
  ID_MICHAEL,
  type EstadoMundo,
  type IdCena,
  type Tombo,
} from '../../../engine/rpg/index.ts'
import { APARENCIAS, COR_ANEL_JOGADOR, COR_CARTAZ, COR_CEU, COR_OBJETO, LUZ } from '../visual/paleta.ts'
import { criarBola3d } from './bola3d.ts'
import { criarCaneta3d } from './caneta.ts'
import { criarCartao3d } from './cartao.ts'
import { BRACO_NO_GUIDAO, ELEVACAO_PATINETE, criarCorrida3d } from './corrida3d.ts'
import { Fabrica } from './fabrica.ts'
import { criarFesta3d } from './festa.ts'
import { escalaDoFino } from './fino.ts'
import { modeloDoSolido, xDaPlantaNaBancada, Z_ROSQUINHA } from './modelos.ts'
import { montarCena, type CenaMontada, type TextosDaCena } from './montarCena.ts'
import { criarTeleporte3d } from './teleporte.ts'
import { cartazProcedural } from './texturas.ts'
import {
  anguloDaDirecao,
  animarPersonagem,
  animarBote,
  animarChute,
  animarSoco,
  animarTombo,
  criarPatinete,
  criarPersonagem,
  zerarPoses,
  type Personagem,
} from './personagem.ts'

// Desenho 3D do mundo: câmera ortográfica isométrica seguindo o jogador, luz do sol com sombra
// e a cena montada a partir do mapa. Lê o estado do motor e nunca o altera.

export interface QuadroRpg {
  estado: EstadoMundo
  // Posição do jogador no tick anterior, para interpolar o desenho entre ticks.
  xAnterior: number
  zAnterior: number
  alfa: number
}

// Metros visíveis na vertical da tela; a largura sai da proporção real do canvas (16:9 na moldura),
// então nada estica. Na rua, 11 m de altura dão ~19,5 m de largura.
const ALTURA_VISIVEL: Record<IdCena, number> = {
  rua: 11,
  agencia: 10.5,
  escritorio: 11.5,
  agencia_pan: 10.5,
  escritorio_pan: 12,
  concessionaria: 11,
}
// Direção (1, 1, 1): isométrico de verdade, 35,26° de elevação e 45° de azimute.
const DESLOCAMENTO_CAMERA = new THREE.Vector3(30, 30, 30)
// Passo do jogador: um ciclo de perna a cada 26 ticks a 3,6 m/s.
const RADIANOS_POR_TICK = (2 * Math.PI) / 26
const SOMBRAS = true
const DESCIDA_NO_DIALOGO = 1.4
const ALTURA_VISIVEL_CORRIDA = 15
const FRENTE_NA_CORRIDA = 2.5
const LINHA_NO_RESULTADO = 3.2
// Manifestante: braços para cima, segurando o cabo do cartaz acima da cabeça.
const BRACO_NO_CARTAZ = -2.75
// Balanço do cartaz (rad) e velocidade (rad/s); cada um num ritmo, pela fase do id.
const BALANCO_CARTAZ = 0.26
const RITMO_CARTAZ = 3.4
// Cabo do cartaz: das mãos (ALTURA_MAOS) até o cartaz, que fica de frente para a câmera.
const ALTURA_MAOS = 1.75
const CABO_CARTAZ = 0.8
const LARGURA_CARTAZ = 1.45
const ALTURA_CARTAZ = 0.9
// Piloto assustado: balança de lado, amortecendo até parar.
const BALANCO_SUSTO = 0.14
// Invulnerável depois do tombo: o anel pisca, 8 vezes por segundo.
const PISCADAS_POR_SEGUNDO = 8
// Patinete deitado no chão quando o piloto leva soco (quase 90°, apoiado no guidão).
const TOMBO_PATINETE = 1.45
// Cartão achado: sai de dentro do esconderijo girando, sobe e some em TICKS_CARTAO (~1,7 s).
const TICKS_CARTAO = 100
const SUBIDA_CARTAO = 1.1
const GIRO_CARTAO_POR_TICK = 0.16
// A caneta sobe deitada de lado, para não parecer um poste saindo da mesa.
const INCLINACAO_CANETA = 0.5
// Topo de uma pessoa, de onde o cartão sai quando o esconderijo é NPC.
const ALTURA_PESSOA = 1.8
// Livia defendendo: braços abertos esperando o chute e, na defesa, um pulo com os braços no alto.
const BRACOS_ABERTOS = 0.75
const BRACOS_NO_ALTO = -2.9
const TICKS_PULO_DEFESA = 24
const ALTURA_PULO_DEFESA = 0.35
// Goleiro: na defesa, o pulo com os braços no alto; no gol sofrido, o mergulho de lado (inclinação
// em radianos, deitando no chão, e o deslize em metros).
const INCLINACAO_MERGULHO = 1.35
const DESLIZE_MERGULHO = 0.6
// Toque na Livia: a caixa dela na tela, dos pés ao alto da cabeça, com folga para o dedo.
const ALTURA_LIVIA = 2
const FOLGA_TOQUE = 14
// Balão do grito do Michael (a etiqueta, com o texto do grito): quanto tempo fica aceso, em ticks.
const TICKS_BALAO_MICHAEL = 75
const ALTURA_CARRO = 1.5
// Etiqueta com o nome de quem é do elenco: acende a menos de DIST_ETIQUETA do jogador e só apaga
// passada a folga, senão piscava com o figurante andando bem na borda.
export const DIST_ETIQUETA = 2.5
const FOLGA_ETIQUETA = 0.4
// Ponto de onde a etiqueta sai: um pouco acima da cabeça.
const ALTURA_ETIQUETA = 2.05

/** Figurante do elenco na tela: `x`/`y` em pixels do canvas (como o `clientWidth`), no alto da cabeça. */
export interface EtiquetaDoElenco {
  id: string
  elenco: string
  x: number
  y: number
  perto: boolean
}

interface Carro3d {
  raiz: THREE.Object3D
  freio: THREE.Object3D[]
}

// Altura do topo e centro do esconderijo onde o cartão foi achado.
function origemDoCartao(cena: IdCena, id: string): { x: number; y: number; z: number } | null {
  const npc = CENAS[cena].npcs.find((n) => n.id === id)
  if (npc) return { x: npc.x, y: ALTURA_PESSOA, z: npc.z }
  const s = CENAS[cena].solidos.find((s) => s.id === id)
  return s ? { x: s.x + s.largura / 2, y: s.altura, z: s.z + s.profundidade / 2 } : null
}

// Pose do tombo entre dois ticks: `alfa` deixa a queda contínua mesmo a 120 Hz.
function poseDoTombo(j: Tombo, alfa: number) {
  const t = j.tombo - 1 + alfa
  if (t < TICKS_CAINDO) {
    const u = t / TICKS_CAINDO
    return { fase: 'caindo' as const, queda: u * u }
  }
  if (t < TICKS_CAINDO + TICKS_NO_CHAO) return { fase: 'no-chao' as const, queda: 1 }
  const u = Math.min(1, (t - TICKS_CAINDO - TICKS_NO_CHAO) / TICKS_LEVANTANDO)
  return { fase: 'levantando' as const, queda: 1 - u * u * (3 - 2 * u) }
}

// `visualJogador`: aparência do personagem escolhido (o `visual` do elenco).
export function criarRenderizador(canvas: HTMLCanvasElement, textos: TextosDaCena, visualJogador: string) {
  const renderizador = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderizador.outputColorSpace = THREE.SRGBColorSpace
  renderizador.shadowMap.enabled = SOMBRAS
  renderizador.shadowMap.type = THREE.PCFSoftShadowMap

  const cena = new THREE.Scene()
  cena.background = new THREE.Color(COR_CEU)

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200)
  const alvoCamera = new THREE.Vector3()

  cena.add(new THREE.HemisphereLight(LUZ.ceu, LUZ.chao, LUZ.intensidadeAmbiente))
  const sol = new THREE.DirectionalLight(LUZ.sol, LUZ.intensidadeSol)
  sol.castShadow = SOMBRAS
  sol.shadow.mapSize.set(1024, 1024)
  sol.shadow.camera.left = -16
  sol.shadow.camera.right = 16
  sol.shadow.camera.top = 16
  sol.shadow.camera.bottom = -16
  sol.shadow.camera.far = 80
  sol.shadow.bias = -0.0008
  sol.shadow.normalBias = 0.03
  cena.add(sol, sol.target)

  // O jogador vive a sessão inteira; a cena e os NPCs são refeitos a cada troca. O boneco dele tem
  // fábrica própria: trocar de personagem refaz só ele.
  const fabricaJogador = new Fabrica()
  let fabricaBoneco = new Fabrica()
  let visualAtual = visualJogador
  let jogador = criarJogador(visualJogador)
  cena.add(jogador.raiz)

  function criarJogador(visual: string): Personagem {
    return criarPersonagem(fabricaBoneco, APARENCIAS[visual] ?? APARENCIAS.rici!, { anel: COR_ANEL_JOGADOR })
  }

  function trocarBoneco(visual: string) {
    const angulo = jogador.angulo
    cena.remove(jogador.raiz)
    fabricaBoneco.descartar()
    fabricaBoneco = new Fabrica()
    jogador = criarJogador(visual)
    jogador.angulo = angulo
    cena.add(jogador.raiz)
    visualAtual = visual
  }
  const cartao = criarCartao3d(fabricaJogador)
  cena.add(cartao)
  const caneta = criarCaneta3d(fabricaJogador)
  cena.add(caneta)
  const festa = criarFesta3d(fabricaJogador, cena)
  const bola = criarBola3d(fabricaJogador, cena)
  const teleporte = criarTeleporte3d(fabricaJogador, cena)
  const corrida = criarCorrida3d(fabricaJogador, cena)

  let fabricaCena = new Fabrica()
  let montada: CenaMontada | null = null
  let idMontada: IdCena | null = null
  // Figurantes da cena montada, por id. Nascem com a cena e morrem com a fábrica dela.
  let figurantes = new Map<string, Personagem>()
  let patinetes = new Map<string, THREE.Group>()
  // Carros da avenida, por id: só existem com a rua montada.
  let carros = new Map<number, Carro3d>()
  // Manifestantes do MASP, por id, com o cartaz (pivô no pé do cabo): só com a rua montada.
  let manifestantes = new Map<number, { p: Personagem; cartaz: THREE.Group; pivo: THREE.Group }>()
  // A Livia, só com a rua montada; `posLivia` é onde ela foi desenhada, para o toque.
  let livia: Personagem | null = null
  // Os dois goleiros, por lado do gol: só com a rua montada.
  let goleiros = new Map<string, Personagem>()
  // Os três companheiros da Livia, por id: só com a rua montada.
  let companheiros = new Map<number, Personagem>()
  const posLivia = new THREE.Vector3()
  let liviaNaTela = false
  // O Michael, refeito a cada cena (a roupa muda por cena).
  let michael: Personagem | null = null
  let etiquetas: EtiquetaDoElenco[] = []
  const etiquetasAcesas = new Set<string>()
  let largura = 1
  let altura = 1
  let tempo = 0
  let ultimoInstante: number | null = null

  function trocarCena(id: IdCena) {
    if (montada) cena.remove(montada.grupo)
    fabricaCena.descartar()
    fabricaCena = new Fabrica()
    montada = montarCena(fabricaCena, CENAS[id], textos)
    cena.add(montada.grupo)
    figurantes = new Map()
    patinetes = new Map()
    carros = new Map()
    manifestantes = new Map()
    livia = null
    liviaNaTela = false
    goleiros = new Map()
    companheiros = new Map()
    michael = null
    etiquetasAcesas.clear()
    idMontada = id
    alturaVisivel = ALTURA_VISIVEL[id]
    ajustarCamera()
  }

  // Na corrida a câmera abre (vê mais rua à frente do patinete) e volta ao normal no fim.
  let alturaVisivel = ALTURA_VISIVEL.rua
  function ajustarCamera() {
    const h = alturaVisivel
    const w = (h * largura) / altura
    camera.left = -w / 2
    camera.right = w / 2
    camera.top = h / 2
    camera.bottom = -h / 2
    camera.updateProjectionMatrix()
  }

  function redimensionar(novaLargura: number, novaAltura: number, densidade: number) {
    largura = Math.max(1, novaLargura)
    altura = Math.max(1, novaAltura)
    renderizador.setPixelRatio(densidade)
    renderizador.setSize(largura, altura, false)
    ajustarCamera()
  }

  function desenhar(quadro: QuadroRpg, instante: number) {
    const dt = ultimoInstante === null ? 0 : Math.min(0.1, (instante - ultimoInstante) / 1000)
    ultimoInstante = instante
    tempo += dt
    const { estado, alfa } = quadro
    const trocou = idMontada !== estado.cena
    if (trocou) trocarCena(estado.cena)

    const j = estado.jogador
    if (j.visual !== visualAtual) {
      trocarBoneco(j.visual)
      teleporte.disparar(tempo, estado.tick)
    }
    // Logo depois da troca, a posição anterior é da outra cena: sem interpolar.
    const x = trocou ? j.x : quadro.xAnterior + (j.x - quadro.xAnterior) * alfa
    const z = trocou ? j.z : quadro.zAnterior + (j.z - quadro.zAnterior) * alfa
    jogador.raiz.position.set(x, 0, z)
    if (trocou) jogador.angulo = anguloDaDirecao(j.dirX, j.dirZ)
    animarPersonagem(jogador, j.fasePasso * RADIANOS_POR_TICK, j.andando, tempo, anguloDaDirecao(j.dirX, j.dirZ), dt, j.correndo)
    zerarPoses(jogador)
    if (j.tombo > 0) {
      const { fase, queda } = poseDoTombo(j, alfa)
      animarTombo(jogador, fase, queda, tempo)
    } else if (j.soco > 0) {
      const t = j.soco - 1 + alfa
      const impacto = TICKS_SOCO_IMPACTO - 1
      animarSoco(jogador, Math.min(1, t / impacto), t <= impacto ? 0 : Math.min(1, (t - impacto) / (TICKS_SOCO - 1 - impacto)))
    } else if (j.chute > 0) {
      animarChute(jogador, Math.min(1, (j.chute - 1 + alfa) / (TICKS_CHUTE - 1)), (TICKS_CHUTE_IMPACTO - 1) / (TICKS_CHUTE - 1))    } else if (j.bote > 0) {
      animarBote(jogador, Math.min(1, (j.bote - 1 + alfa) / (TICKS_BOTE - 1)), TICKS_BOTE_ESTICA / (TICKS_BOTE - 1))
    }
    corrida.desenhar(estado, alfa, tempo, dt, jogador, poseDoTombo)
    if (jogador.anel) jogador.anel.visible = j.invulneravel === 0 || Math.floor(tempo * PISCADAS_POR_SEGUNDO * 2) % 2 === 0
    jogador.corpo.scale.setScalar(1)
    teleporte.desenhar(tempo, x, z, jogador)
    // Por cima do teleporte (que também mexe na escala): trocar de personagem fino continua fino.
    if (estado.caneta !== null) {
      const fino = escalaDoFino(estado.tick - estado.caneta - 1 + alfa)
      jogador.corpo.scale.multiply(new THREE.Vector3(fino.largura, fino.altura, fino.profundidade))
    }

    for (const { npc, personagem } of montada?.npcs.values() ?? []) {
      // Quem está falando vira para o jogador; depois volta para a pose do mapa.
      const falando = estado.dialogo?.origem === npc.id
      const caido = estado.npcsDerrubados[npc.id]
      // Derrubado, cai de costas: virado para quem bateu (contra o sentido do tranco).
      const angulo = caido
        ? anguloDaDirecao(-caido.tomboX, -caido.tomboZ)
        : falando
          ? Math.atan2(x - npc.x, z - npc.z)
          : anguloDaDirecao(npc.dirX, npc.dirZ)
      animarPersonagem(personagem, 0, false, tempo + npc.x, angulo, dt)
      zerarPoses(personagem)
      if (caido) {
        const { fase, queda } = poseDoTombo(caido, alfa)
        animarTombo(personagem, fase, queda, tempo + npc.x)
      }
    }

    const doElenco: { id: string; elenco: string; x: number; z: number }[] = []
    for (const fig of estado.figurantes) {
      let p = figurantes.get(fig.id)
      if (!p) {
        const patinete = fig.veiculo === 'patinete'
        // Quem é do elenco ganha o boneco inteiro (barba, óculos, tatuagem): são poucos por cena.
        p = criarPersonagem(fabricaCena, APARENCIAS[fig.visual] ?? APARENCIAS.pedestre!, {
          leve: fig.elenco === null,
          elevacao: patinete ? ELEVACAO_PATINETE : 0,
        })
        if (patinete) {
          const veiculo = criarPatinete(fabricaCena, COR_OBJETO.patinete, COR_OBJETO.patineteDetalhe)
          p.raiz.add(veiculo)
          patinetes.set(fig.id, veiculo)
        }
        p.angulo = anguloDaDirecao(fig.dirX, fig.dirZ)
        montada?.grupo.add(p.raiz)
        figurantes.set(fig.id, p)
      }
      p.raiz.visible = !(fig.elenco !== null && estado.corrida?.rivais.some((r) => r.id === fig.elenco))
      const fx = trocou ? fig.x : fig.xAnterior + (fig.x - fig.xAnterior) * alfa
      const fz = trocou ? fig.z : fig.zAnterior + (fig.z - fig.zAnterior) * alfa
      p.raiz.position.set(fx, 0, fz)
      if (fig.elenco !== null && p.raiz.visible) doElenco.push({ id: fig.id, elenco: fig.elenco, x: fx, z: fz })
      const angulo = anguloDaDirecao(fig.dirX, fig.dirZ)
      const veiculo = patinetes.get(fig.id)
      zerarPoses(p)
      if (fig.tombo > 0) {
        // O piloto cai da prancha para trás e o patinete tomba de lado.
        const { fase, queda } = poseDoTombo(fig, alfa)
        animarPersonagem(p, 0, false, tempo + fig.x, angulo, dt)
        animarTombo(p, fase, queda, tempo + fig.x, fig.veiculo ? ELEVACAO_PATINETE : 0)
        p.raiz.rotation.z = 0
        if (veiculo) veiculo.rotation.z = TOMBO_PATINETE * Math.min(1, (fig.tombo - 1 + alfa) / TICKS_CAINDO)
      } else if (fig.veiculo) {
        animarPersonagem(p, 0, false, tempo + fig.x, angulo, dt)
        p.bracos[0].rotation.x = BRACO_NO_GUIDAO
        p.bracos[1].rotation.x = BRACO_NO_GUIDAO
        p.raiz.rotation.z = Math.sin(tempo * 28) * BALANCO_SUSTO * (fig.susto / TICKS_SUSTO_PATINETE)
        if (veiculo) veiculo.rotation.z = 0
      } else {
        animarPersonagem(p, fig.fasePasso * RADIANOS_POR_TICK, fig.andando, tempo + fig.z, angulo, dt)
      }
    }

    // Troca de personagem: o figurante muda de id (vira quem saiu); o boneco antigo sai da cena.
    if (figurantes.size > estado.figurantes.length) {
      const presentes = new Set(estado.figurantes.map((f) => f.id))
      for (const [id, p] of figurantes) {
        if (presentes.has(id)) continue
        montada?.grupo.remove(p.raiz)
        figurantes.delete(id)
        patinetes.delete(id)
      }
    }

    if (estado.cena === 'rua') {
      desenharCarros(estado, alfa)
      desenharManifestantes(estado, alfa, dt)
      desenharLivia(estado, alfa, dt, x, z)
      desenharGoleiros(estado, alfa, dt)
      desenharCompanheiros(estado, alfa, dt)
    }

    const balaoMichael = desenharMichael(estado, alfa, dt, trocou)

    desenharCartao(estado, alfa)
    desenharCaneta(estado, alfa)
    festa.desenhar(estado, dt, tempo, trocou)
    bola.desenhar(estado, dt, trocou)

    const naCorrida = estado.cena === 'rua' && estado.corrida !== null
    const alturaAlvo = naCorrida ? ALTURA_VISIVEL_CORRIDA : ALTURA_VISIVEL[estado.cena]
    if (Math.abs(alturaAlvo - alturaVisivel) > 0.01) {
      alturaVisivel += (alturaAlvo - alturaVisivel) * Math.min(1, dt * 3)
      ajustarCamera()
    }
    // Com diálogo aberto, a câmera desce (+x, +z) e o jogador sobe na tela, acima da caixa de fala.
    // Na corrida, olha um pouco à frente do patinete, no sentido em que ele vai.
    const folga = estado.dialogo ? DESCIDA_NO_DIALOGO : 0
    const frente = naCorrida && estado.corrida!.fase === 'correndo' ? FRENTE_NA_CORRIDA : 0
    const destino = new THREE.Vector3(x + folga + j.dirX * frente, 0, z + folga + j.dirZ * frente)
    // No resultado, a câmera vai para a linha de chegada e a deixa na metade esquerda da tela
    // (+x −z é a direita da tela): o pódio fica à direita e o confete à vista.
    if (naCorrida && estado.corrida!.fase === 'resultado') destino.set(PISTA[0]!.cx + LINHA_NO_RESULTADO, 0, PISTA[0]!.cz - LINHA_NO_RESULTADO)
    if (trocou) alvoCamera.copy(destino)
    else alvoCamera.lerp(destino, Math.min(1, dt * 6))
    camera.position.copy(alvoCamera).add(DESLOCAMENTO_CAMERA)
    camera.lookAt(alvoCamera)
    sol.position.set(alvoCamera.x + 10, alvoCamera.y + 22, alvoCamera.z + 6)
    sol.target.position.copy(alvoCamera)
    camera.updateMatrixWorld()
    etiquetas = posicionarEtiquetas(doElenco, x, z, naCorrida)
    if (balaoMichael) etiquetas.push(balaoMichael)

    renderizador.render(cena, camera)
  }

  // Na corrida ninguém ganha etiqueta: o jogador passa voando e o nome só piscaria.
  function posicionarEtiquetas(doElenco: { id: string; elenco: string; x: number; z: number }[], jx: number, jz: number, naCorrida: boolean) {
    const lista: EtiquetaDoElenco[] = []
    const ponto = new THREE.Vector3()
    for (const f of doElenco) {
      const distancia = Math.hypot(f.x - jx, f.z - jz)
      const acesa = etiquetasAcesas.has(f.id)
      const perto = !naCorrida && distancia < (acesa ? DIST_ETIQUETA + FOLGA_ETIQUETA : DIST_ETIQUETA)
      if (perto) etiquetasAcesas.add(f.id)
      else etiquetasAcesas.delete(f.id)
      ponto.set(f.x, ALTURA_ETIQUETA, f.z).project(camera)
      lista.push({ id: f.id, elenco: f.elenco, x: ((ponto.x + 1) / 2) * largura, y: ((1 - ponto.y) / 2) * altura, perto })
    }
    return lista
  }

  // O modelo é o mesmo dos carros parados do mapa, virado para o sentido da faixa, com as
  // lanternas de trás acendendo quando o motor diz que o carro está freando.
  function criarCarro3d(c: EstadoMundo['carros'][number]): Carro3d {
    const sentido = FAIXAS_CARROS[c.faixa]!.sentido
    const raiz = modeloDoSolido(fabricaCena, {
      id: `carro_${c.id}`,
      visual: 'carro',
      variante: c.variante,
      x: 0,
      z: 0,
      largura: COMPRIMENTO_CARRO,
      profundidade: LARGURA_CARRO,
      altura: ALTURA_CARRO,
      giro: sentido > 0 ? 0 : 2,
    })
    const apagada = fabricaCena.material(COR_OBJETO.lanterna)
    const acesa = fabricaCena.material(COR_OBJETO.luzFreio, { emissivo: true })
    const freio: THREE.Object3D[] = []
    for (const z of [-LARGURA_CARRO * 0.32, LARGURA_CARRO * 0.32]) {
      raiz.add(fabricaCena.caixa(0.06, 0.14, 0.3, apagada, { x: -COMPRIMENTO_CARRO / 2 - 0.02, y: ALTURA_CARRO * 0.36, z }))
      const luz = fabricaCena.caixa(0.06, 0.14, 0.3, acesa, { x: -COMPRIMENTO_CARRO / 2 - 0.04, y: ALTURA_CARRO * 0.36, z })
      raiz.add(luz)
      freio.push(luz)
    }
    montada?.grupo.add(raiz)
    return { raiz, freio }
  }

  function desenharCarros(estado: EstadoMundo, alfa: number) {
    for (const c of estado.carros) {
      let carro = carros.get(c.id)
      if (!carro) {
        carro = criarCarro3d(c)
        carros.set(c.id, carro)
      }
      const x = c.xAnterior + (c.x - c.xAnterior) * alfa
      carro.raiz.position.set(x + COMPRIMENTO_CARRO / 2, 0, FAIXAS_CARROS[c.faixa]!.z + LARGURA_CARRO / 2)
      for (const luz of carro.freio) luz.visible = c.freando
    }
  }

  // O cartaz não gira com o corpo: fica sempre de frente para a câmera, para a frase ser lida, e
  // balança de um lado para o outro pelo pé do cabo. Só desenho: o motor não sabe do cartaz.
  function criarManifestante3d(m: EstadoMundo['manifestantes'][number]) {
    const p = criarPersonagem(fabricaCena, APARENCIAS[m.visual] ?? APARENCIAS.pedestre!, { leve: true })
    p.angulo = anguloDaDirecao(m.dirX, m.dirZ)
    const cores = COR_CARTAZ.cartazes[m.placa % COR_CARTAZ.cartazes.length]!
    const frase = textos.cartazes[m.placa % Math.max(1, textos.cartazes.length)] ?? ''
    const cartaz = new THREE.Group()
    cartaz.rotation.y = Math.PI / 4
    const pivo = new THREE.Group()
    pivo.position.y = ALTURA_MAOS
    cartaz.add(pivo)
    pivo.add(fabricaCena.caixa(0.05, CABO_CARTAZ, 0.05, fabricaCena.material(COR_CARTAZ.cabo)))
    const base = CABO_CARTAZ - 0.1
    pivo.add(fabricaCena.caixa(LARGURA_CARTAZ, ALTURA_CARTAZ, 0.04, fabricaCena.material(cores.fundo), { y: base }))
    const frente = fabricaCena.plano(LARGURA_CARTAZ * 0.98, ALTURA_CARTAZ * 0.96, fabricaCena.materialComTextura(cartazProcedural(frase, cores.fundo, cores.texto)))
    frente.position.set(0, base + ALTURA_CARTAZ / 2, 0.025)
    pivo.add(frente)
    montada?.grupo.add(p.raiz, cartaz)
    return { p, cartaz, pivo }
  }

  function desenharManifestantes(estado: EstadoMundo, alfa: number, dt: number) {
    for (const m of estado.manifestantes) {
      let d = manifestantes.get(m.id)
      if (!d) {
        d = criarManifestante3d(m)
        manifestantes.set(m.id, d)
      }
      const mx = m.xAnterior + (m.x - m.xAnterior) * alfa
      const mz = m.zAnterior + (m.z - m.zAnterior) * alfa
      d.p.raiz.position.set(mx, 0, mz)
      d.cartaz.position.set(mx, 0, mz)
      zerarPoses(d.p)
      animarPersonagem(d.p, m.fasePasso * RADIANOS_POR_TICK, m.andando, tempo + m.id, anguloDaDirecao(m.dirX, m.dirZ), dt)
      d.p.bracos[0].rotation.x = BRACO_NO_CARTAZ
      d.p.bracos[1].rotation.x = BRACO_NO_CARTAZ
      // Mais animado quando cerca o jogador.
      const forca = estado.protesto ? 1.4 : 1
      d.pivo.rotation.z = Math.sin(tempo * RITMO_CARTAZ * forca + m.id * 1.7) * BALANCO_CARTAZ * forca
    }
  }

  // Boneco completo, como o elenco no mapa: é uma só e precisa ser reconhecível.
  function desenharLivia(estado: EstadoMundo, alfa: number, dt: number, jx: number, jz: number) {
    const l = estado.livia
    if (!livia) {
      livia = criarPersonagem(fabricaCena, APARENCIAS.livia!)
      livia.angulo = anguloDaDirecao(l.dirX, l.dirZ)
      montada?.grupo.add(livia.raiz)
    }
    const lx = l.xAnterior + (l.x - l.xAnterior) * alfa
    const lz = l.zAnterior + (l.z - l.zAnterior) * alfa
    livia.raiz.position.set(lx, 0, lz)
    posLivia.set(lx, 0, lz)
    liviaNaTela = true
    const conversa = estado.dialogo?.origem === ID_LIVIA
    const angulo = l.tombo > 0 ? anguloDaDirecao(-l.tomboX, -l.tomboZ) : conversa ? Math.atan2(jx - lx, jz - lz) : anguloDaDirecao(l.dirX, l.dirZ)
    animarPersonagem(livia, l.fasePasso * RADIANOS_POR_TICK, l.andando, tempo + 7, angulo, dt, l.correndo)
    zerarPoses(livia)
    const desdeDefesa = l.ultimaDefesa === null ? TICKS_PULO_DEFESA : estado.tick - l.ultimaDefesa + alfa
    if (l.tombo > 0) {
      const { fase, queda } = poseDoTombo(l, alfa)
      animarTombo(livia, fase, queda, tempo + 7)
    } else if (l.chute > 0) {
      animarChute(livia, Math.min(1, (l.chute - 1 + alfa) / (TICKS_CHUTE - 1)), (TICKS_CHUTE_IMPACTO - 1) / (TICKS_CHUTE - 1))
    } else if (desdeDefesa < TICKS_PULO_DEFESA) {
      const u = desdeDefesa / TICKS_PULO_DEFESA
      livia.raiz.position.y = 4 * u * (1 - u) * ALTURA_PULO_DEFESA
      for (const braco of livia.bracos) braco.rotation.x = BRACOS_NO_ALTO
      livia.bracos[0]!.rotation.z = -BRACOS_ABERTOS * 0.4
      livia.bracos[1]!.rotation.z = BRACOS_ABERTOS * 0.4
    } else if (l.modo === 'defesa') {
      livia.bracos[0]!.rotation.z = -BRACOS_ABERTOS
      livia.bracos[1]!.rotation.z = BRACOS_ABERTOS
    }
  }

  // Boneco completo, como a Livia. Andam de lado, sempre de frente para o campo.
  function desenharGoleiros(estado: EstadoMundo, alfa: number, dt: number) {
    for (const g of estado.goleiros) {
      let p = goleiros.get(g.lado)
      if (!p) {
        p = criarPersonagem(fabricaCena, APARENCIAS[g.visual] ?? APARENCIAS.pedestre!)
        p.angulo = anguloDaDirecao(g.dirX, g.dirZ)
        montada?.grupo.add(p.raiz)
        goleiros.set(g.lado, p)
      }
      const gx = g.xAnterior + (g.x - g.xAnterior) * alfa
      const gz = g.zAnterior + (g.z - g.zAnterior) * alfa
      p.raiz.position.set(gx, 0, gz)
      p.raiz.rotation.x = 0
      const semente = g.lado === 'esquerdo' ? 3 : 11
      const angulo = g.tombo > 0 ? anguloDaDirecao(-g.tomboX, -g.tomboZ) : anguloDaDirecao(g.dirX, g.dirZ)
      animarPersonagem(p, g.fasePasso * RADIANOS_POR_TICK, g.andando, tempo + semente, angulo, dt)
      zerarPoses(p)
      const desdeDefesa = g.ultimaDefesa === null ? TICKS_PULO_DEFESA : estado.tick - g.ultimaDefesa + alfa
      const desdeVazado = g.ultimoVazado === null ? TICKS_MERGULHO_GOLEIRO : estado.tick - g.ultimoVazado + alfa
      if (g.tombo > 0) {
        const { fase, queda } = poseDoTombo(g, alfa)
        animarTombo(p, fase, queda, tempo + semente)
      } else if (desdeDefesa < TICKS_PULO_DEFESA) {
        const u = desdeDefesa / TICKS_PULO_DEFESA
        p.raiz.position.y = 4 * u * (1 - u) * ALTURA_PULO_DEFESA
        for (const braco of p.bracos) braco.rotation.x = BRACOS_NO_ALTO
        p.bracos[0]!.rotation.z = -BRACOS_ABERTOS * 0.4
        p.bracos[1]!.rotation.z = BRACOS_ABERTOS * 0.4
      } else if (desdeVazado < TICKS_MERGULHO_GOLEIRO) {
        // Mergulhou para o lado errado: deita no ar, desliza e fica no chão até levantar.
        const u = Math.min(1, desdeVazado / 8)
        p.raiz.rotation.x = g.mergulho * INCLINACAO_MERGULHO * u
        p.raiz.position.z = gz + g.mergulho * DESLIZE_MERGULHO * u
        for (const braco of p.bracos) braco.rotation.x = BRACOS_NO_ALTO
      } else {
        // Base de goleiro: braços abertos, esperando a bola.
        p.bracos[0]!.rotation.z = -BRACOS_ABERTOS * 0.6
        p.bracos[1]!.rotation.z = BRACOS_ABERTOS * 0.6
      }
    }
  }

  // Boneco completo, como a Livia: o uniforme dela, cada um com o seu rosto e cabelo.
  function desenharCompanheiros(estado: EstadoMundo, alfa: number, dt: number) {
    for (const c of estado.companheiros) {
      let p = companheiros.get(c.id)
      if (!p) {
        p = criarPersonagem(fabricaCena, APARENCIAS[c.visual] ?? APARENCIAS.pedestre!)
        p.angulo = anguloDaDirecao(c.dirX, c.dirZ)
        montada?.grupo.add(p.raiz)
        companheiros.set(c.id, p)
      }
      const cx = c.xAnterior + (c.x - c.xAnterior) * alfa
      const cz = c.zAnterior + (c.z - c.zAnterior) * alfa
      p.raiz.position.set(cx, 0, cz)
      const semente = 17 + c.id * 5
      const angulo = c.tombo > 0 ? anguloDaDirecao(-c.tomboX, -c.tomboZ) : anguloDaDirecao(c.dirX, c.dirZ)
      animarPersonagem(p, c.fasePasso * RADIANOS_POR_TICK, c.andando, tempo + semente, angulo, dt, c.correndo)
      zerarPoses(p)
      if (c.tombo > 0) {
        const { fase, queda } = poseDoTombo(c, alfa)
        animarTombo(p, fase, queda, tempo + semente)
      }
    }
  }

  // Boneco completo, como a Livia. A roupa é a da cena (o motor diz qual); corre na rua e anda
  // dentro, como o motor mandar. Devolve o balão do grito, se estiver aceso.
  function desenharMichael(estado: EstadoMundo, alfa: number, dt: number, trocou: boolean): EtiquetaDoElenco | null {
    const m = estado.michael
    if (m.cena !== estado.cena) {
      if (michael) michael.raiz.visible = false
      return null
    }
    if (!michael) {
      michael = criarPersonagem(fabricaCena, APARENCIAS[m.visual] ?? APARENCIAS.michael!)
      michael.angulo = anguloDaDirecao(m.dirX, m.dirZ)
      montada?.grupo.add(michael.raiz)
    }
    michael.raiz.visible = true
    const mx = trocou ? m.x : m.xAnterior + (m.x - m.xAnterior) * alfa
    const mz = trocou ? m.z : m.zAnterior + (m.z - m.zAnterior) * alfa
    michael.raiz.position.set(mx, 0, mz)
    const angulo = m.tombo > 0 ? anguloDaDirecao(-m.tomboX, -m.tomboZ) : anguloDaDirecao(m.dirX, m.dirZ)
    animarPersonagem(michael, m.fasePasso * RADIANOS_POR_TICK, m.andando, tempo + 3, angulo, dt, m.correndo)
    zerarPoses(michael)
    if (m.tombo > 0) {
      const { fase, queda } = poseDoTombo(m, alfa)
      animarTombo(michael, fase, queda, tempo + 3)
    }
    const desdeGrito = m.gritoEm === null ? TICKS_BALAO_MICHAEL : estado.tick - m.gritoEm + alfa
    if (desdeGrito < TICKS_BALAO_MICHAEL && m.tombo === 0) {
      // No grito, um pulinho na ponta dos pés com um braço para o alto.
      const u = Math.min(1, desdeGrito / 18)
      michael.raiz.position.y = 4 * u * (1 - u) * 0.18
      michael.bracos[1].rotation.x = BRACOS_NO_ALTO * Math.min(1, desdeGrito / 6)
    }
    const ponto = new THREE.Vector3(mx, ALTURA_ETIQUETA, mz).project(camera)
    return {
      id: ID_MICHAEL,
      elenco: ID_MICHAEL,
      x: ((ponto.x + 1) / 2) * largura,
      y: ((1 - ponto.y) / 2) * altura,
      perto: desdeGrito < TICKS_BALAO_MICHAEL,
    }
  }

  // O toque (em pixels do canvas, como o `clientWidth`) caiu na Livia? Projeta os pés e o alto
  // da cabeça e aceita um retângulo em volta dos dois, com folga para o dedo.
  function tocouNaLivia(px: number, py: number): boolean {
    if (!liviaNaTela || idMontada !== 'rua') return false
    const tela = (v: THREE.Vector3) => {
      const p = v.clone().project(camera)
      return { x: ((p.x + 1) / 2) * largura, y: ((1 - p.y) / 2) * altura }
    }
    const pes = tela(posLivia)
    const cabeca = tela(posLivia.clone().setY(ALTURA_LIVIA))
    const meiaLargura = (pes.y - cabeca.y) * 0.22 + FOLGA_TOQUE
    return Math.abs(px - pes.x) <= meiaLargura && py >= cabeca.y - FOLGA_TOQUE && py <= pes.y + FOLGA_TOQUE
  }

  function desenharCartao(estado: EstadoMundo, alfa: number) {
    const r = estado.cartoes.ultimaRevista
    const t = r ? estado.tick - r.tick + alfa : TICKS_CARTAO
    const origem = r && r.achou && r.cena === estado.cena && t < TICKS_CARTAO ? origemDoCartao(r.cena, r.id) : null
    cartao.visible = origem !== null
    if (!origem) return
    const u = t / TICKS_CARTAO
    const sobe = 1 - (1 - Math.min(1, u * 2.5)) ** 3
    // Cresce nos primeiros ticks e encolhe nos últimos, em vez de piscar.
    const escala = Math.min(1, t / 10, (TICKS_CARTAO - t) / 15)
    cartao.position.set(origem.x, origem.y + 0.35 + SUBIDA_CARTAO * sobe, origem.z)
    cartao.rotation.y = t * GIRO_CARTAO_POR_TICK
    cartao.scale.setScalar(Math.max(0.001, escala))
  }

  // A caneta sai da mesa como o cartão sai do esconderijo, inclinada e girando.
  function desenharCaneta(estado: EstadoMundo, alfa: number) {
    const t = estado.caneta === null ? TICKS_CARTAO : estado.tick - estado.caneta + alfa
    const mesa = CENAS[MESA_DA_CANETA.cena].solidos.find((s) => s.id === MESA_DA_CANETA.id)
    const origem = mesa && estado.cena === MESA_DA_CANETA.cena && t < TICKS_CARTAO ? origemDoCartao(MESA_DA_CANETA.cena, MESA_DA_CANETA.id) : null
    caneta.visible = origem !== null
    if (!origem || !mesa) return
    // Sai de cima da rosquinha (a bancada não gira).
    origem.x += xDaPlantaNaBancada(mesa.largura)
    origem.z += Z_ROSQUINHA
    const sobe = 1 - (1 - Math.min(1, (t / TICKS_CARTAO) * 2.5)) ** 3
    const escala = Math.min(1, t / 10, (TICKS_CARTAO - t) / 15)
    caneta.position.set(origem.x, origem.y + 0.6 + SUBIDA_CARTAO * sobe, origem.z)
    caneta.rotation.set(0, t * GIRO_CARTAO_POR_TICK, INCLINACAO_CANETA)
    caneta.scale.setScalar(Math.max(0.001, escala))
  }

  function destruir() {
    corrida.destruir()
    fabricaCena.descartar()
    fabricaJogador.descartar()
    fabricaBoneco.descartar()
    renderizador.dispose()
  }

  return { desenhar, redimensionar, destruir, tocouNaLivia, etiquetasDoElenco: () => etiquetas }
}

export type RenderizadorRpg = ReturnType<typeof criarRenderizador>
