import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RANKING_NA_HOME } from '../../../../configuracao.ts'
import { JanelaCompartilhar } from '../../../compartilhar/JanelaCompartilhar/JanelaCompartilhar.tsx'
import { JanelaConfiguracoes } from '../../../configuracoes/JanelaConfiguracoes/JanelaConfiguracoes.tsx'
import { useCargaDaArte } from '../../../jogo/useCargaDaArte.ts'
import { useVoltarNativoEmCamadas } from '../../../navegacao/useVoltarNativoEmCamadas.ts'
import { PainelRanking } from '../../../ranking/PainelRanking.tsx'
import { FundoElenco } from '../../FundoElenco/FundoElenco.tsx'
import logo from '../../arte/logo-distrito-ux.webp'
import './tela-home.css'

interface Props {
  nomeJogador: string
  aoJogar: () => void
  aoTrocarJogador: () => void
}

export function TelaHome({ nomeJogador, aoJogar, aoTrocarJogador }: Props) {
  const { t } = useTranslation()
  const carga = useCargaDaArte()
  const podeJogar = carga.liberada
  const aoJogarRef = useRef(aoJogar)
  aoJogarRef.current = aoJogar
  const podeJogarRef = useRef(podeJogar)
  podeJogarRef.current = podeJogar
  const [rankingAberto, setRankingAberto] = useState(false)
  const [configuracoesAbertas, setConfiguracoesAbertas] = useState(false)
  const configuracoesAbertasRef = useRef(false)
  configuracoesAbertasRef.current = configuracoesAbertas
  const botaoConfiguracoesRef = useRef<HTMLButtonElement>(null)
  const [compartilharAberto, setCompartilharAberto] = useState(false)
  const compartilharAbertoRef = useRef(false)
  compartilharAbertoRef.current = compartilharAberto
  const botaoCompartilharRef = useRef<HTMLButtonElement>(null)

  useVoltarNativoEmCamadas(configuracoesAbertas, () => {
    setConfiguracoesAbertas(false)
    botaoConfiguracoesRef.current?.focus({ preventScroll: true })
  })
  useVoltarNativoEmCamadas(compartilharAberto, () => {
    setCompartilharAberto(false)
    botaoCompartilharRef.current?.focus({ preventScroll: true })
  })
  useVoltarNativoEmCamadas(rankingAberto, () => setRankingAberto(false))

  // Espaço/Enter jogam sem precisar de foco no botão: autoFocus desenharia o anel de foco até no toque.
  // Com uma janela aberta (configurações ou compartilhar), as teclas são dela.
  useEffect(() => {
    function aoTeclar(evento: KeyboardEvent) {
      if (configuracoesAbertasRef.current || compartilharAbertoRef.current || !podeJogarRef.current) return
      if (evento.code !== 'Space' && evento.code !== 'Enter') return
      // Com foco num botão, a tecla é dele: sem isto, abrir o ranking pelo teclado começaria a partida.
      if (evento.target instanceof Element && evento.target.closest('button')) return
      evento.preventDefault()
      aoJogarRef.current()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [])

  return (
    <div className="tela-home">
      <FundoElenco />
      <div className="tela-home__centro">
        <h1 className="tela-home__titulo">
          <img className="tela-home__logo" src={logo} alt={t('titulo')} width={898} height={800} decoding="async" />
        </h1>
        <button className="botao botao--hud botao--primario botao--grande tela-home__jogar" onClick={aoJogar} disabled={!podeJogar}>
          {podeJogar ? t('home.jogar') : t('home.carregando', { porcento: Math.round(carga.progresso * 100) })}
        </button>
        <p className="texto-hud tela-home__jogador">
          {t('nomeJogador.jogandoComo', { nome: nomeJogador })}{' '}
          <button className="tela-home__trocar" onClick={aoTrocarJogador}>
            {t('nomeJogador.trocar')}
          </button>
        </p>
      </div>
      <div className="tela-home__icones">
        <button
          ref={botaoConfiguracoesRef}
          className="botao botao--hud botao--icone"
          onClick={() => setConfiguracoesAbertas(true)}
          aria-label={t('home.configuracoes')}
          aria-haspopup="dialog"
        >
          <span aria-hidden="true">⚙</span>
        </button>
        <button
          ref={botaoCompartilharRef}
          className="botao botao--hud botao--icone"
          onClick={() => setCompartilharAberto(true)}
          aria-label={t('home.compartilhar')}
          aria-haspopup="dialog"
        >
          <svg className="tela-home__icone-compartilhar" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" />
          </svg>
        </button>
        {RANKING_NA_HOME && (
          <button
            className="botao botao--hud botao--icone"
            onClick={() => (rankingAberto ? history.back() : setRankingAberto(true))}
            aria-label={t('ranking.titulo')}
            aria-expanded={rankingAberto}
          >
            <span aria-hidden="true">🏆</span>
          </button>
        )}
      </div>
      {rankingAberto && <PainelRanking />}
      {configuracoesAbertas && <JanelaConfiguracoes />}
      {compartilharAberto && <JanelaCompartilhar />}
    </div>
  )
}
