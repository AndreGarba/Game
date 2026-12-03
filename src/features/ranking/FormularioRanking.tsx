import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { idDoJogador, lerNome, salvarNome } from '../../data/jogador.ts'
import {
  FalhaRanking,
  rankingDisponivel,
  registrarNoRanking,
  type ErroRanking,
  type RespostaRegistro,
} from '../../data/ranking.ts'
import { NOME_MAX, nomeValido, normalizarNome } from '../../engine/index.ts'
import { TICKS_MAX_RPG, type ComandoRpg } from '../../engine/rpg/index.ts'
import { localeAtual } from '../../i18n/index.ts'
import { formatarTempo } from '../rpg/tempo.ts'
import './formulario-ranking.css'

interface Props {
  semente: number
  personagem: string
  log: readonly ComandoRpg[]
  // Tempo que o aparelho mediu; o que vale no ranking é o que o servidor refizer.
  ticks: number
}

type Envio =
  | { fase: 'editando' }
  | { fase: 'enviando'; progresso: number | null }
  | { fase: 'enviado'; resposta: RespostaRegistro }
  | { fase: 'erro'; codigo: ErroRanking }

// Fim do RPG (os 26 cartões): o jogador digita o nome e a partida vai para o servidor, que refaz
// tudo a partir de semente + personagem + log. Só a mais rápida de cada jogador fica no ranking.
export function FormularioRanking({ semente, personagem, log, ticks }: Props) {
  const { t } = useTranslation()
  const [nomeSalvo] = useState(lerNome)
  const [nome, setNome] = useState(nomeSalvo)
  const [envio, setEnvio] = useState<Envio>({ fase: 'editando' })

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

  const limpo = normalizarNome(nome)
  const enviando = envio.fase === 'enviando'

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (!nomeValido(limpo) || enviando) return
    salvarNome(limpo)
    setEnvio({ fase: 'enviando', progresso: null })
    try {
      const resposta = await registrarNoRanking(
        { jogadorId: await idDoJogador(), nome: limpo, semente, personagem, log },
        (progresso) => setEnvio({ fase: 'enviando', progresso }),
      )
      setEnvio({ fase: 'enviado', resposta })
    } catch (erro) {
      setEnvio({ fase: 'erro', codigo: erro instanceof FalhaRanking ? erro.codigo : 'interno' })
    }
  }

  return (
    <form className="formulario-ranking" onSubmit={enviar}>
      <label className="formulario-ranking__rotulo" htmlFor="formulario-ranking-nome">
        {t('ranking.seuNome')}
      </label>
      <div className="formulario-ranking__linha">
        <input
          id="formulario-ranking-nome"
          className="formulario-ranking__campo"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={NOME_MAX * 2}
          placeholder={t('ranking.placeholderNome')}
          autoComplete="nickname"
          enterKeyHint="send"
          // Primeira vez: o nome é o que falta. Depois, o campo já vem preenchido.
          autoFocus={!nomeSalvo}
          disabled={enviando}
        />
        <button className="formulario-ranking__enviar" type="submit" disabled={!nomeValido(limpo) || enviando}>
          {enviando ? t('ranking.enviando') : t('ranking.enviar')}
        </button>
      </div>
      {envio.fase === 'enviando' && envio.progresso !== null && (
        <p className="formulario-ranking__andamento" role="status">
          {t('ranking.conferindo', { porcento: Math.round(envio.progresso * 100) })}
        </p>
      )}
      {[...limpo].length > NOME_MAX && <p className="formulario-ranking__erro">{t('ranking.nomeLongo', { max: NOME_MAX })}</p>}
      {envio.fase === 'erro' && (
        <p className="formulario-ranking__erro" role="alert">
          {t(`ranking.erro.${envio.codigo}`)}
        </p>
      )}
    </form>
  )
}
