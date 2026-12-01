import * as THREE from 'three'
import { PISTA, TICKS_CAINDO, type EstadoMundo, type Rival, type Tombo } from '../../../engine/rpg/index.ts'
import { APARENCIAS, COR_CORRIDA } from '../visual/paleta.ts'
import { Fabrica } from './fabrica.ts'
import { anguloDaDirecao, animarPersonagem, animarTombo, criarPatinete, criarPersonagem, zerarPoses, type Personagem } from './personagem.ts'

// Desenho da corrida de patinetes: os rivais (boneco inteiro, para reconhecer quem é do time), o
// patinete embaixo do jogador, a chama do turbo e o marcador do próximo checkpoint. Só lê o
// estado; tudo dos rivais nasce numa fábrica própria e é liberado quando a corrida acaba.

export const ELEVACAO_PATINETE = 0.16
export const BRACO_NO_GUIDAO = -1.05
// Patinete deitado de lado quando quem pilota cai.
const TOMBO_PATINETE = 1.45
// Marcador: flutua acima do checkpoint, sobe e desce e gira.
const ALTURA_MARCADOR = 2.6
const FLUTUAR = 0.18
const GIRO_MARCADOR = 2.2

export interface PoseDoTombo {
  fase: 'caindo' | 'no-chao' | 'levantando'
  queda: number
}

interface Corredor3d {
  p: Personagem
  patinete: THREE.Group
  chama: THREE.Object3D
}

function chamaDoTurbo(f: Fabrica): THREE.Object3D {
  const chama = f.caixa(0.14, 0.1, 0.4, f.material(COR_CORRIDA.turbo, { emissivo: true }), { y: 0.1, z: -0.62 })
  chama.visible = false
  return chama
}

function patineteDeCorrida(f: Fabrica): { patinete: THREE.Group; chama: THREE.Object3D } {
  const patinete = criarPatinete(f, COR_CORRIDA.patinete, COR_CORRIDA.patineteDetalhe)
  const chama = chamaDoTurbo(f)
  patinete.add(chama)
  return { patinete, chama }
}

// Pose de quem está em cima do patinete: pernas paradas na prancha e os dois braços no guidão. Na
// queda, cai da prancha e o patinete tomba de lado.
function poseNoPatinete(p: Personagem, patinete: THREE.Group, tombo: PoseDoTombo | null, progressoQueda: number, tempo: number) {
  if (tombo) {
    animarTombo(p, tombo.fase, tombo.queda, tempo, ELEVACAO_PATINETE)
    patinete.rotation.z = TOMBO_PATINETE * Math.min(1, progressoQueda)
    return
  }
  p.bracos[0]!.rotation.x = BRACO_NO_GUIDAO
  p.bracos[1]!.rotation.x = BRACO_NO_GUIDAO
  patinete.rotation.z = 0
}

export function criarCorrida3d(fabricaFixa: Fabrica, cena: THREE.Scene) {
  let fabrica = new Fabrica()
  const grupo = new THREE.Group()
  cena.add(grupo)
  let inicio: number | null = null
  let rivais = new Map<string, Corredor3d>()

  const doJogador = patineteDeCorrida(fabricaFixa)

  const marcador = new THREE.Group()
  // Pirâmide de ponta para baixo, apontando o lugar por onde passar.
  const seta = new THREE.Mesh(fabricaFixa.guardar(new THREE.ConeGeometry(0.4, 0.8, 4)), fabricaFixa.material(COR_CORRIDA.marcador, { emissivo: true }))
  seta.rotation.x = Math.PI
  const topo = fabricaFixa.caixa(0.6, 0.12, 0.6, fabricaFixa.material(COR_CORRIDA.marcadorBorda, { emissivo: true }), { y: 0.4 })
  topo.rotation.y = Math.PI / 4
  marcador.add(seta, topo)
  marcador.visible = false
  cena.add(marcador)

  function limpar() {
    grupo.clear()
    fabrica.descartar()
    fabrica = new Fabrica()
    rivais = new Map()
    inicio = null
  }

  function criarRival(r: Rival): Corredor3d {
    const p = criarPersonagem(fabrica, APARENCIAS[r.visual] ?? APARENCIAS.pedestre!, { elevacao: ELEVACAO_PATINETE })
    const { patinete, chama } = patineteDeCorrida(fabrica)
    p.raiz.add(patinete)
    p.angulo = anguloDaDirecao(r.dirX, r.dirZ)
    grupo.add(p.raiz)
    return { p, patinete, chama }
  }

  /**
   * Põe o patinete embaixo do jogador (ou tira) e desenha os rivais e o marcador. `poseDoTombo`
   * vem do renderizador, para a queda ter a mesma curva da de todo mundo.
   */
  function desenhar(
    estado: EstadoMundo,
    alfa: number,
    tempo: number,
    dt: number,
    jogador: Personagem,
    poseDoTombo: (t: Tombo, alfa: number) => PoseDoTombo,
  ) {
    const c = estado.cena === 'rua' ? estado.corrida : null
    const suporte = jogador.corpo.parent
    if (!c) {
      if (inicio !== null) limpar()
      if (doJogador.patinete.parent) doJogador.patinete.parent.remove(doJogador.patinete)
      if (suporte) suporte.position.y = 0
      marcador.visible = false
      return
    }
    if (inicio !== c.inicio) {
      limpar()
      inicio = c.inicio
    }

    // Jogador: o renderizador já animou o andar; aqui vira pose de patinete.
    if (doJogador.patinete.parent !== jogador.raiz) jogador.raiz.add(doJogador.patinete)
    if (suporte) suporte.position.y = ELEVACAO_PATINETE
    const j = estado.jogador
    zerarPoses(jogador)
    poseNoPatinete(jogador, doJogador.patinete, j.tombo > 0 ? poseDoTombo(j, alfa) : null, (j.tombo - 1 + alfa) / TICKS_CAINDO, tempo)
    doJogador.chama.visible = c.jogador.turbo > 0 && j.tombo === 0
    doJogador.chama.scale.z = 0.8 + Math.sin(tempo * 40) * 0.3

    for (const r of c.rivais) {
      let corredor = rivais.get(r.id)
      if (!corredor) {
        corredor = criarRival(r)
        rivais.set(r.id, corredor)
      }
      const { p, patinete, chama } = corredor
      p.raiz.position.set(r.xAnterior + (r.x - r.xAnterior) * alfa, 0, r.zAnterior + (r.z - r.zAnterior) * alfa)
      animarPersonagem(p, 0, false, tempo + r.x, anguloDaDirecao(r.dirX, r.dirZ), dt)
      zerarPoses(p)
      poseNoPatinete(p, patinete, r.tombo > 0 ? poseDoTombo(r, alfa) : null, (r.tombo - 1 + alfa) / TICKS_CAINDO, tempo + r.x)
      chama.visible = r.turbo > 0 && r.tombo === 0
      chama.scale.z = 0.8 + Math.sin(tempo * 40 + r.x) * 0.3
      p.raiz.visible = !(r.invulneravel > 0 && Math.floor(tempo * 16) % 2 === 0)
    }

    const cp = c.fase === 'resultado' ? null : PISTA[c.jogador.proximo]
    marcador.visible = cp !== null && cp !== undefined
    if (cp) {
      marcador.position.set(cp.cx, ALTURA_MARCADOR + Math.sin(tempo * 3) * FLUTUAR, cp.cz)
      marcador.rotation.y = tempo * GIRO_MARCADOR
    }
  }

  function destruir() {
    limpar()
    cena.remove(grupo, marcador)
  }

  return { desenhar, destruir }
}
