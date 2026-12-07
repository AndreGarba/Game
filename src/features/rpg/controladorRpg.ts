import {
  abandonarCorrida,
  criarGravadorRpg,
  criarMundo,
  DT,
  passoMundo,
  placarNaTela,
  TICKS_CARGA_CHUTE,
  TICKS_POR_SEGUNDO,
  TICKS_RECARGA_TURBO,
  TICKS_TURBO,
  trocarPersonagem,
  type Entrada,
  type EstadoMundo,
} from '../../engine/rpg/index.ts'
import { mostraBotaoDeChute } from './botaoChute.ts'
import type { QuadroRpg } from './cena3d/renderizador.ts'

// Liga o mundo (passo fixo de 60 ticks/s) ao requestAnimationFrame, como o controlador do jogo de
// exemplo: tempo real acumulado vira ticks, e o desenho interpola entre o tick anterior e o atual.

export type AcaoBotao = 'interagir' | 'voltar' | 'socar' | 'chutar' | 'clicarLivia'

export interface OpcoesControladorRpg {
  desenhar(quadro: QuadroRpg, instante: number): void
  // Direção segurada agora, já em eixos do mundo.
  direcao(): { dx: number; dz: number }
  // Botão de correr (ou Shift) segurado agora.
  correndo(): boolean
  // Chute (R ou o botão da bola) segurado agora: enche a carga, e soltar chuta.
  segurandoChute(): boolean
  // Só quando muda o que o HUD mostra (alvo, diálogo, quadro, botão da bola, potência do chute, gol, defesa da Livia ou de um goleiro, placar, toques e roubada da roda de bobinho, fim de jogo, cena, cartões, corrida), um carro buzina ou o Michael grita: o React não renderiza a 60 fps.
  aoMudarHud(estado: EstadoMundo): void
  // Semente da partida (esconde os cartões e sorteia os figurantes). Sem ela, uma nova por carga.
  semente?: number
  // Personagem do elenco escolhido na seleção.
  personagem?: string
}

const MAX_TICKS_POR_QUADRO = 5

// Cada vez que o jogo carrega, os cartões vão para outros lugares. Math.random fica fora do jogo.
function sementeNova(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]!
}

// Potência do chute em carga, em passos de 1/20: a barra do HUD anda sem o React renderizar a cada tick.
export function potenciaDaCarga(e: EstadoMundo): number {
  return Math.ceil(Math.min(1, e.jogador.carga / TICKS_CARGA_CHUTE) * 20) / 20
}

// Carga do turbo da corrida, de 0 a 1 em passos de 1/20: ligado, esvazia; na recarga, enche; 1 é
// pronto para usar.
export function cargaDoTurbo(e: EstadoMundo): number {
  const p = e.corrida?.jogador
  if (!p) return 0
  const carga = p.turbo > 0 ? p.turbo / TICKS_TURBO : 1 - p.recargaTurbo / TICKS_RECARGA_TURBO
  return Math.ceil(carga * 20) / 20
}

// Segundos inteiros que faltam para a largada (3, 2, 1) e, depois dela, segundos de prova: o HUD
// muda uma vez por segundo, não a cada tick.
export function relogioDaCorrida(e: EstadoMundo): { contagem: number; segundos: number } {
  const c = e.corrida
  if (!c) return { contagem: 0, segundos: 0 }
  const fim = c.jogador.chegada ?? e.tick
  return {
    contagem: Math.max(0, Math.ceil((c.largada - e.tick) / TICKS_POR_SEGUNDO)),
    segundos: Math.max(0, Math.floor((fim - c.largada) / TICKS_POR_SEGUNDO)),
  }
}

function assinaturaDaCorrida(e: EstadoMundo): string {
  const c = e.corrida
  if (!c) return ''
  const { contagem, segundos } = relogioDaCorrida(e)
  return `${c.fase}:${c.jogador.voltas}:${c.posicao}:${cargaDoTurbo(e)}:${c.jogador.turbo > 0 ? 1 : 0}:${contagem}:${segundos}:${c.jogador.quedas}:${c.chegadas.length}`
}

function assinaturaDoHud(e: EstadoMundo): string {
  const dialogo = e.dialogo ? `${e.dialogo.id}:${e.dialogo.linha}` : ''
  return `${assinaturaDaCorrida(e)}|${e.personagem}|${e.cena}|${e.alvo?.id ?? ''}|${dialogo}|${e.quadro ?? ''}|${mostraBotaoDeChute(e) ? 1 : 0}|${e.bola.gols}|${e.livia.gols}|${e.livia.defesas}|${e.goleiros.map((g) => g.defesas).join(',')}|${e.cartoes.achados}|${e.cartoes.ultimaRevista?.tick ?? ''}|${e.buzina ?? ''}|${e.caneta ?? ''}|${e.michael.gritoEm ?? ''}|${potenciaDaCarga(e)}|${placarNaTela(e) ? `${e.placar.livia}x${e.placar.jogador}` : ''}|${e.roda.ativa ? e.roda.toques : ''}|${e.roda.ultimaRoubada ?? ''}|${e.placar.fim?.tick ?? ''}`
}

export function criarControladorRpg(opcoes: OpcoesControladorRpg) {
  const semente = opcoes.semente ?? sementeNova()
  const estado = criarMundo(semente, opcoes.personagem)
  // O ranking manda semente + personagem do começo + este log, e o servidor refaz a partida.
  const personagemInicial = estado.personagem
  const gravador = criarGravadorRpg()
  let fila: AcaoBotao[] = []
  let xAnterior = estado.jogador.x
  let zAnterior = estado.jogador.z
  let acumulado = 0
  let ultimoInstante: number | null = null
  let quadroPedido: number | null = null
  let rodando = true
  let ultimaAssinatura = ''

  function quadro(instante: number) {
    quadroPedido = requestAnimationFrame(quadro)
    if (ultimoInstante !== null && rodando) {
      acumulado = Math.min(acumulado + (instante - ultimoInstante) / 1000, MAX_TICKS_POR_QUADRO * DT)
      while (acumulado >= DT) {
        const { dx, dz } = opcoes.direcao()
        // Um botão por tick: dois toques no mesmo quadro viram ticks seguidos.
        const botao = fila.shift()
        const entrada: Entrada = {
          dx,
          dz,
          correr: opcoes.correndo(),
          interagir: botao === 'interagir',
          voltar: botao === 'voltar',
          socar: botao === 'socar',
          chutar: botao === 'chutar',
          clicarLivia: botao === 'clicarLivia',
          segurarChute: opcoes.segurandoChute(),
        }
        xAnterior = estado.jogador.x
        zAnterior = estado.jogador.z
        gravador.passo(estado.tick, entrada)
        passoMundo(estado, entrada)
        acumulado -= DT
      }
      const assinatura = assinaturaDoHud(estado)
      if (assinatura !== ultimaAssinatura) {
        ultimaAssinatura = assinatura
        opcoes.aoMudarHud(estado)
      }
    }
    ultimoInstante = instante
    opcoes.desenhar({ estado, xAnterior, zAnterior, alfa: rodando ? acumulado / DT : 1 }, instante)
  }

  return {
    estado,
    semente,
    personagemInicial,
    log: gravador.log,
    pausar() {
      rodando = false
      fila = []
    },
    continuar() {
      rodando = true
    },
    // Fora do passo (o jogo está pausado com a escolha aberta): o desenho e o HUD pegam no próximo quadro.
    trocarPersonagem(id: string) {
      const trocou = trocarPersonagem(estado, id)
      if (trocou) gravador.trocou(estado.tick, id)
      return trocou
    },
    // Sair da corrida pela pausa, também fora do passo.
    abandonarCorrida() {
      const saiu = abandonarCorrida(estado)
      if (saiu) gravador.abandonou(estado.tick)
      return saiu
    },
    enviar(acao: AcaoBotao) {
      if (rodando) fila.push(acao)
    },
    ligar() {
      opcoes.aoMudarHud(estado)
      if (quadroPedido === null) quadroPedido = requestAnimationFrame(quadro)
    },
    desligar() {
      if (quadroPedido !== null) cancelAnimationFrame(quadroPedido)
      quadroPedido = null
      ultimoInstante = null
    },
  }
}

export type ControladorRpg = ReturnType<typeof criarControladorRpg>
