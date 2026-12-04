import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ELENCO } from '../../../engine/rpg/index.ts'
import { APARENCIAS, LUZ } from '../visual/paleta.ts'
import { Fabrica } from './fabrica.ts'
import { animarPersonagem, anguloDaDirecao, criarPersonagem, type Personagem } from './personagem.ts'
import { ruido } from './ruido.ts'

// Fundo da home: o elenco inteiro andando à toa, sem chão nem cenário, na câmera isométrica do
// jogo. Só desenho: o sorteio é o hash `ruido` com uma semente por carga, sem estado no motor.

// Metros visíveis na vertical: cada boneco fica com ~1/6 da altura da tela.
const ALTURA_VISIVEL = 9.5
const DESLOCAMENTO_CAMERA = new THREE.Vector3(30, 30, 30)
// Seno da elevação de 35,26°: quanto um metro de chão "para o fundo" sobe na tela.
const SUBIDA_POR_METRO = 0.577
// Altura do boneco na tela (1,9 m de pé, encurtados pela câmera), para a cabeça não sair por cima.
const ALTURA_NA_TELA = 1.6
const MARGEM = 0.4
// Um ciclo de perna a cada 26 ticks a 3,6 m/s, como no jogo: radianos de passo por metro andado.
const RADIANOS_POR_METRO = (2 * Math.PI * 60) / (26 * 3.6)
const VEL_MIN = 0.9
const VEL_MAX = 1.5
const ESPERA_MIN = 0.4
const ESPERA_MAX = 3.2
const DIST_AFASTAR = 0.75
// Montar os 31 bonecos de uma vez trava um quadro do celular: monta aos poucos, por tempo.
const ORCAMENTO_MONTAGEM_MS = 4
const INV_RAIZ2 = 1 / Math.SQRT2

interface Andante {
  p: Personagem
  // Posição no chão em eixos da tela: u para a direita, v para o fundo, em metros.
  u: number
  v: number
  alvoU: number
  alvoV: number
  vel: number
  espera: number
  fase: number
  dirU: number
  dirV: number
}

/**
 * Junta as caixas de cor lisa de cada parte que se mexe (corpo, cada perna, cada braço) numa malha
 * só, com a cor no vértice. O boneco completo tem ~30 malhas; com o elenco inteiro na tela eram
 * ~940 draw calls por quadro, e assim ficam ~6 por boneco. Estampa com textura, peça transparente
 * ou que brilha continua separada.
 */
function mesclarPecas(p: Personagem, fabrica: Fabrica, material: THREE.Material) {
  const partes: THREE.Object3D[] = [p.corpo, ...p.pernas, ...p.bracos]
  p.raiz.updateMatrixWorld(true)
  const cor = new THREE.Color()
  for (const parte of partes) {
    const inversa = parte.matrixWorld.clone().invert()
    const geometrias: THREE.BufferGeometry[] = []
    const lisas: THREE.Mesh[] = []
    parte.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o === parte) return
      let dono = o.parent
      while (dono && !partes.includes(dono)) dono = dono.parent
      if (dono !== parte) return
      const m = o.material
      if (!(m instanceof THREE.MeshLambertMaterial) || m.map || m.transparent || m.emissive.getHex() !== 0) return
      const g = o.geometry.clone().applyMatrix4(inversa.clone().multiply(o.matrixWorld))
      const solta = g.index ? g.toNonIndexed() : g
      if (solta !== g) g.dispose()
      cor.copy(m.color)
      const cores = new Float32Array(solta.getAttribute('position').count * 3)
      for (let i = 0; i < cores.length; i += 3) cores.set([cor.r, cor.g, cor.b], i)
      solta.setAttribute('color', new THREE.BufferAttribute(cores, 3))
      solta.deleteAttribute('uv')
      geometrias.push(solta)
      lisas.push(o)
    })
    if (geometrias.length === 0) continue
    const unica = mergeGeometries(geometrias)
    for (const g of geometrias) g.dispose()
    if (!unica) continue
    for (const o of lisas) {
      o.removeFromParent()
      o.geometry.dispose()
    }
    parte.add(new THREE.Mesh(fabrica.guardar(unica), material))
  }
  p.raiz.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = false
  })
}

export function criarElencoNaHome(canvas: HTMLCanvasElement, aoMontar: () => void) {
  const renderizador = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderizador.outputColorSpace = THREE.SRGBColorSpace
  renderizador.setClearColor(0x000000, 0)
  const cena = new THREE.Scene()
  cena.add(new THREE.HemisphereLight(LUZ.ceu, LUZ.chao, LUZ.intensidadeAmbiente))
  const sol = new THREE.DirectionalLight(LUZ.sol, LUZ.intensidadeSol)
  sol.position.set(10, 22, 6)
  cena.add(sol)
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200)
  camera.position.copy(DESLOCAMENTO_CAMERA)
  camera.lookAt(0, 0, 0)

  const semente = crypto.getRandomValues(new Uint32Array(1))[0]!
  let sorteios = 0
  const sortear = (min: number, max: number) => min + (max - min) * ruido(semente + sorteios++ * 0x9e3779b9)

  const fabrica = new Fabrica()
  const materialMesclado = fabrica.guardar(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
  const andantes: Andante[] = []
  const limites = { u: 8, vMin: -6, vMax: 6 }
  let tempo = 0
  let ultimoInstante: number | null = null
  let quadroPedido: number | null = null
  let estagio: 'montando' | 'compilando' | 'pronto' | 'destruido' = 'montando'

  function sortearAlvo(a: Andante) {
    a.alvoU = sortear(-limites.u, limites.u)
    a.alvoV = sortear(limites.vMin, limites.vMax)
    a.vel = sortear(VEL_MIN, VEL_MAX)
  }

  function montarUm(indice: number) {
    const visual = ELENCO[indice]!.visual
    const p = criarPersonagem(fabrica, APARENCIAS[visual] ?? APARENCIAS.rici!)
    mesclarPecas(p, fabrica, materialMesclado)
    const a: Andante = { p, u: 0, v: 0, alvoU: 0, alvoV: 0, vel: 1, espera: 0, fase: sortear(0, 6.3), dirU: 0, dirV: -1 }
    sortearAlvo(a)
    a.u = a.alvoU
    a.v = a.alvoV
    a.espera = sortear(0, ESPERA_MAX)
    p.angulo = sortear(-Math.PI, Math.PI)
    andantes.push(a)
    cena.add(p.raiz)
  }

  function montarAosPoucos() {
    const inicio = performance.now()
    while (andantes.length < ELENCO.length && performance.now() - inicio < ORCAMENTO_MONTAGEM_MS) montarUm(andantes.length)
    if (andantes.length < ELENCO.length) return
    // Compilar os shaders no primeiro render travava ~75 ms: com KHR_parallel_shader_compile, o
    // compileAsync compila fora do quadro, e a home segue respondendo ao Jogar.
    estagio = 'compilando'
    renderizador
      .compileAsync(cena, camera)
      .catch(() => undefined)
      .then(() => {
        if (estagio === 'destruido') return
        estagio = 'pronto'
        aoMontar()
      })
  }

  function andar(dt: number) {
    for (const a of andantes) {
      if (a.espera > 0) {
        a.espera -= dt
        if (a.espera <= 0) sortearAlvo(a)
        continue
      }
      const du = a.alvoU - a.u
      const dv = a.alvoV - a.v
      const dist = Math.hypot(du, dv)
      const passo = a.vel * dt
      if (dist <= passo) {
        a.u = a.alvoU
        a.v = a.alvoV
        a.espera = sortear(ESPERA_MIN, ESPERA_MAX)
        continue
      }
      a.dirU = du / dist
      a.dirV = dv / dist
      a.u += a.dirU * passo
      a.v += a.dirV * passo
      a.fase += passo * RADIANOS_POR_METRO
    }
    // Quem encosta em outro se afasta um pouco: dois bonecos um dentro do outro não parecem gente.
    for (let i = 0; i < andantes.length; i++) {
      const a = andantes[i]!
      for (let j = i + 1; j < andantes.length; j++) {
        const b = andantes[j]!
        const du = a.u - b.u
        const dv = a.v - b.v
        const d2 = du * du + dv * dv
        if (d2 >= DIST_AFASTAR * DIST_AFASTAR || d2 === 0) continue
        const d = Math.sqrt(d2)
        const empurra = ((DIST_AFASTAR - d) / d) * 0.5 * Math.min(1, dt * 6)
        a.u += du * empurra
        a.v += dv * empurra
        b.u -= du * empurra
        b.v -= dv * empurra
      }
    }
  }

  function quadro(instante: number) {
    quadroPedido = requestAnimationFrame(quadro)
    const dt = ultimoInstante === null ? 0 : Math.min(0.1, (instante - ultimoInstante) / 1000)
    ultimoInstante = instante
    tempo += dt
    if (estagio === 'montando') montarAosPoucos()
    if (estagio !== 'pronto') return
    andar(dt)
    for (const [i, a] of andantes.entries()) {
      a.u = Math.min(limites.u, Math.max(-limites.u, a.u))
      a.v = Math.min(limites.vMax, Math.max(limites.vMin, a.v))
      // Eixos da tela no chão: direita = (1, 0, −1)/√2, fundo = (−1, 0, −1)/√2.
      a.p.raiz.position.set((a.u - a.v) * INV_RAIZ2, 0, (-a.u - a.v) * INV_RAIZ2)
      const dx = (a.dirU - a.dirV) * INV_RAIZ2
      const dz = (-a.dirU - a.dirV) * INV_RAIZ2
      animarPersonagem(a.p, a.fase, a.espera <= 0, tempo + i, anguloDaDirecao(dx, dz), dt)
    }
    renderizador.render(cena, camera)
  }

  function redimensionar(largura: number, altura: number, densidade: number) {
    const l = Math.max(1, largura)
    const h = Math.max(1, altura)
    renderizador.setPixelRatio(densidade)
    renderizador.setSize(l, h, false)
    const w = (ALTURA_VISIVEL * l) / h
    camera.left = -w / 2
    camera.right = w / 2
    camera.top = ALTURA_VISIVEL / 2
    camera.bottom = -ALTURA_VISIVEL / 2
    camera.updateProjectionMatrix()
    limites.u = w / 2 - MARGEM
    limites.vMin = (-ALTURA_VISIVEL / 2 + MARGEM) / SUBIDA_POR_METRO
    limites.vMax = (ALTURA_VISIVEL / 2 - ALTURA_NA_TELA) / SUBIDA_POR_METRO
  }

  function ligar() {
    if (quadroPedido === null) quadroPedido = requestAnimationFrame(quadro)
  }

  // Aba oculta ou home fora da tela: nada de quadro, e o próximo não conta o tempo parado.
  function desligar() {
    if (quadroPedido !== null) cancelAnimationFrame(quadroPedido)
    quadroPedido = null
    ultimoInstante = null
  }

  function destruir() {
    estagio = 'destruido'
    desligar()
    fabrica.descartar()
    renderizador.dispose()
    // O celular tem poucos contextos WebGL, e a seleção abre outro logo depois.
    renderizador.forceContextLoss()
  }

  return { redimensionar, ligar, desligar, destruir }
}
