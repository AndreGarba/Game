import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { TelaCarregamento } from './features/carregamento/screens/TelaCarregamento/TelaCarregamento.tsx'
import { TelaHome } from './features/home/screens/TelaHome/TelaHome.tsx'
import { TelaNome } from './features/jogador/screens/TelaNome/TelaNome.tsx'
import { carregarArteDoJogo } from './features/jogo/arte/index.ts'
import { iniciarTocador, tocarTrilha, type NomeTrilha } from './features/musica/tocadorMusica.ts'
import { useVoltarNativoEmCamadas } from './features/navegacao/useVoltarNativoEmCamadas.ts'
import { retratoNoToque } from './features/orientacao/AnimacaoGirarCelular.tsx'
import { TelaGirarCelular } from './features/orientacao/screens/TelaGirarCelular/TelaGirarCelular.tsx'

type Tela = 'carregamento' | 'girarCelular' | 'nome' | 'home' | 'selecao' | 'jogo'

// O carregamento e o pedido de girar vêm antes de qualquer toque. A trilha do menu é pedida no nome e
// toca assim que a primeira tecla ou toque destravar o áudio.
const TRILHA_DA_TELA: Record<Tela, NomeTrilha | null> = {
  carregamento: null,
  girarCelular: null,
  nome: 'menu',
  home: 'menu',
  selecao: 'menu',
  jogo: 'jogo',
}

// Tudo que vem depois do carregamento baixa enquanto ele está na tela (arte do canvas, o pedaço do
// jogo com o motor e o three.js). O carregamento espera a arte decodificada (ou a espera máxima da
// carga): imagem decodificada no meio da partida trava o quadro.
// O Jogar abre o RPG isométrico. O jogo de exemplo (`TelaJogo`) fica no repositório como base do
// template; o ranking é do RPG.
const importarJogo = () => import('./features/rpg/screens/TelaRpg/TelaRpg.tsx')
const TelaRpg = lazy(() => importarJogo().then((m) => ({ default: m.TelaRpg })))
const importarSelecao = () => import('./features/rpg/screens/TelaSelecao/TelaSelecao.tsx')
const TelaSelecao = lazy(() => importarSelecao().then((m) => ({ default: m.TelaSelecao })))

export function App() {
  return (
    <div className="moldura-tela">
      <TelaAtual />
    </div>
  )
}

function TelaAtual() {
  const [tela, setTela] = useState<Tela>('carregamento')
  const [personagem, setPersonagem] = useState<string | null>(null)
  // Quem está jogando (vai para o ranking). Começa vazio a cada carga: no evento, o aparelho passa
  // de mão em mão.
  const [nomeJogador, setNomeJogador] = useState<string | null>(null)

  useEffect(() => {
    void carregarArteDoJogo()
    void importarJogo()
    void importarSelecao()
  }, [])

  useEffect(() => {
    iniciarTocador()
  }, [])

  useEffect(() => {
    tocarTrilha(TRILHA_DA_TELA[tela])
  }, [tela])

  // Sem router, a tela nova herdaria o scroll da anterior.
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [tela])

  // A seleção e o jogo são uma camada só por cima da home: confirmar o personagem troca a tela sem
  // empurrar outra entrada, e o voltar do celular (ou o Voltar, ou o botão Menu) volta para a home.
  useVoltarNativoEmCamadas(tela === 'selecao' || tela === 'jogo', () => setTela('home'))
  // Trocar de jogador pela home abre o nome por cima dela; o voltar desiste e fica o nome de antes.
  useVoltarNativoEmCamadas(tela === 'nome' && nomeJogador !== null, () => setTela('home'))

  if (tela === 'carregamento') {
    // Já deitado (ou sem toque), o pedido de girar não tem o que pedir.
    // O nome vem depois do pedido de girar: em pé, a moldura 16:9 é uma faixa fina e o campo
    // ficaria minúsculo.
    return <TelaCarregamento aoTerminar={() => setTela(retratoNoToque() ? 'girarCelular' : 'nome')} />
  }
  if (tela === 'girarCelular') return <TelaGirarCelular aoTerminar={() => setTela('nome')} />
  if (tela === 'nome' || nomeJogador === null) {
    return (
      <TelaNome
        aoConfirmar={(nome) => {
          setNomeJogador(nome)
          setTela('home')
        }}
      />
    )
  }
  if (tela === 'home') {
    return <TelaHome nomeJogador={nomeJogador} aoJogar={() => setTela('selecao')} aoTrocarJogador={() => setTela('nome')} />
  }
  if (tela === 'selecao' || personagem === null) {
    return (
      <Suspense fallback={null}>
        <TelaSelecao
          aoEscolher={(id) => {
            setPersonagem(id)
            setTela('jogo')
          }}
        />
      </Suspense>
    )
  }
  return (
    <Suspense fallback={null}>
      <TelaRpg personagem={personagem} nomeJogador={nomeJogador} />
    </Suspense>
  )
}
