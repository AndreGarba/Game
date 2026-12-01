import { useTranslation } from 'react-i18next'
import { ID_JOGADOR_CORRIDA, RIVAIS_CORRIDA } from '../../../engine/rpg/index.ts'
import { localeAtual } from '../../../i18n/index.ts'
import { formatarTempo } from '../tempo.ts'
import './resultado-corrida.css'

const LUGARES_NO_PODIO = 3

interface Props {
  // Ids do primeiro ao último, congelados quando o jogador cruzou a linha.
  classificacao: string[]
  // Ticks de prova de quem já chegou, por id.
  chegadas: Record<string, number>
  aoContinuar(): void
}

/**
 * Fim da corrida: quem venceu, o pódio e a posição e o tempo do jogador. Fica no alto da tela, sem
 * véu, para o confete na linha de chegada continuar à vista. Fechar é `history.back()` (a camada
 * do voltar nativo), por isso o botão chama `aoContinuar` e não fecha nada sozinho.
 */
export function ResultadoCorrida({ classificacao, chegadas, aoContinuar }: Props) {
  const { t } = useTranslation()
  const locale = localeAtual()
  const elenco = t('rpg.elenco', { returnObjects: true }) as unknown as Record<string, { nome: string }>
  const nome = (id: string) => (id === ID_JOGADOR_CORRIDA ? t('rpg.corrida.voce') : (elenco[id]?.nome ?? id))
  const tempo = (id: string) => (chegadas[id] !== undefined ? formatarTempo(chegadas[id], locale) : t('rpg.corrida.semTempo'))
  const vencedor = classificacao[0]!
  const posicao = classificacao.indexOf(ID_JOGADOR_CORRIDA) + 1
  const total = RIVAIS_CORRIDA + 1
  const numero = (n: number) => n.toLocaleString(locale)
  const linhas = classificacao.slice(0, LUGARES_NO_PODIO)

  return (
    <div className="resultado-corrida" role="dialog" aria-modal="true" aria-labelledby="resultado-corrida-titulo">
      <h2 id="resultado-corrida-titulo" className="resultado-corrida__titulo">
        {t('rpg.corrida.resultadoTitulo')}
      </h2>
      <p className="resultado-corrida__vencedor">{vencedor === ID_JOGADOR_CORRIDA ? t('rpg.corrida.voceVenceu') : t('rpg.corrida.vencedor', { nome: nome(vencedor) })}</p>
      <ol className="resultado-corrida__podio" aria-label={t('rpg.corrida.podio')}>
        {linhas.map((id, i) => (
          <li key={id} className={`resultado-corrida__lugar resultado-corrida__lugar--${i + 1}${id === ID_JOGADOR_CORRIDA ? ' resultado-corrida__lugar--voce' : ''}`}>
            <span className="resultado-corrida__numero">{numero(i + 1)}</span>
            <span className="resultado-corrida__nome">{nome(id)}</span>
            <span className="resultado-corrida__tempo">{tempo(id)}</span>
          </li>
        ))}
        {posicao > LUGARES_NO_PODIO && (
          <li className="resultado-corrida__lugar resultado-corrida__lugar--voce">
            <span className="resultado-corrida__numero">{numero(posicao)}</span>
            <span className="resultado-corrida__nome">{nome(ID_JOGADOR_CORRIDA)}</span>
            <span className="resultado-corrida__tempo">{tempo(ID_JOGADOR_CORRIDA)}</span>
          </li>
        )}
      </ol>
      <p className="resultado-corrida__seu">
        {t('rpg.corrida.suaPosicao', { posicao: numero(posicao), total: numero(total) })} · {t('rpg.corrida.seuTempo', { tempo: tempo(ID_JOGADOR_CORRIDA) })}
      </p>
      <button className="botao botao--primario" onClick={aoContinuar} autoFocus>
        {t('rpg.corrida.continuar')}
      </button>
    </div>
  )
}
