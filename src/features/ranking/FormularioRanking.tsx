import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { idDoJogador } from '../../data/jogador.ts'
import {
  FalhaRanking,
  rankingDisponivel,
  registrarNoRanking,
  type ErroRanking,
  type RespostaRegistro,
} from '../../data/ranking.ts'
import { TICKS_MAX_RPG, type ComandoRpg } from '../../engine/rpg/index.ts'
import { localeAtual } from '../../i18n/index.ts'
import { formatarTempo } from '../rpg/tempo.ts'
import './formulario-ranking.css'

interface Props {
  // Já normalizado e válido: veio da tela do nome.
  nome: string
  semente: number
  personagem: string
  log: readonly ComandoRpg[]
  // Tempo que o aparelho mediu; o que vale no ranking é o que o servidor refizer.
  ticks: number
}

type Envio =
  | { fase: 'enviando'; progresso: number | null }
  | { fase: 'enviado'; resposta: RespostaRegistro }
  | { fase: 'erro'; codigo: ErroRanking }

// Fim do RPG (os 26 cartões): a partida vai sozinha para o servidor com o nome da tela do nome,
// sem pedir de novo. O servidor refaz tudo a partir de semente + personagem + log, e só a mais
// rápida de cada aparelho + nome fica no ranking.
export function FormularioRanking({ nome, semente, personagem, log, ticks }: Props) {
  const { t } = useTranslation()
  const [envio, setEnvio] = useState<Envio>({ fase: 'enviando', progresso: null })
  const pode = rankingDisponivel() && ticks < TICKS_MAX_RPG
  const dados = useRef({ nome, semente, personagem, log })
  dados.current = { nome, semente, personagem, log }

  const enviar = useCallback(async () => {
    setEnvio({ fase: 'enviando', progresso: null })
    try {
      const resposta = await registrarNoRanking({ jogadorId: await idDoJogador(), ...dados.current }, (progresso) =>
        setEnvio({ fase: 'enviando', progresso }),
      )
      setEnvio({ fase: 'enviado', resposta })
    } catch (erro) {
      setEnvio({ fase: 'erro', codigo: erro instanceof FalhaRanking ? erro.codigo : 'interno' })
    }
  }, [])

  // Uma vez por montagem: o StrictMode do dev roda o efeito duas vezes e mandaria duas partidas.
  const enviou = useRef(false)
  useEffect(() => {
    if (!pode || enviou.current) return
    enviou.current = true
    void enviar()
  }, [pode, enviar])

  if (!rankingDisponivel()) {
    return (
      <p className="formulario-ranking formulario-ranking--feito formulario-ranking__mensagem" role="status">
        {t('ranking.indisponivel')}
      </p>
    )
  }
  if (ticks >= TICKS_MAX_RPG) {
    return (
      <p className="formulario-ranking formulario-ranking--feito formulario-ranking__mensagem" role="status">
        {t('ranking.longaDemais')}
      </p>
    )
  }
  const numero = (n: number) => n.toLocaleString(localeAtual())

  if (envio.fase === 'enviado') {
    const { resposta } = envio
    return (
      <div className="formulario-ranking formulario-ranking--feito" role="status">
        <p className="formulario-ranking__posicao">{t('ranking.posicao', { posicao: numero(resposta.posicao) })}</p>
        <p className="formulario-ranking__mensagem">
          {resposta.melhor
            ? t('ranking.melhorPartida', { nome: resposta.nome })
            : t('ranking.melhorContinua', { tempo: formatarTempo(resposta.melhorTicks, localeAtual()) })}
        </p>
      </div>
    )
  }

  return (
    <div className="formulario-ranking formulario-ranking--feito">
      <p className="formulario-ranking__mensagem" role="status">
        {t('ranking.salvandoComo', { nome })}
      </p>
      {envio.fase === 'enviando' && envio.progresso !== null && (
        <p className="formulario-ranking__andamento" role="status">
          {t('ranking.conferindo', { porcento: Math.round(envio.progresso * 100) })}
        </p>
      )}
      {envio.fase === 'erro' && (
        <>
          <p className="formulario-ranking__erro" role="alert">
            {t(`ranking.erro.${envio.codigo}`)}
          </p>
          <button className="botao botao--hud formulario-ranking__tentar" onClick={() => void enviar()}>
            {t('ranking.tentarDeNovo')}
          </button>
        </>
      )}
    </div>
  )
}
