import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { lerNome, salvarNome } from '../../../../data/jogador.ts'
import { NOME_MAX, nomeValido, normalizarNome } from '../../../../engine/index.ts'
import './tela-nome.css'

/**
 * Quem vai jogar: o nome que vai para o ranking, não o do personagem. No evento, várias pessoas
 * jogam no mesmo aparelho, então o campo começa vazio a cada carga; o último nome aparece só como
 * sugestão, para não entrar no ranking com o nome de outra pessoa sem perceber.
 */
export function TelaNome({ aoConfirmar }: { aoConfirmar: (nome: string) => void }) {
  const { t } = useTranslation()
  const [sugestao] = useState(() => normalizarNome(lerNome()))
  const [nome, setNome] = useState('')
  const limpo = normalizarNome(nome)
  const valido = nomeValido(limpo)

  function confirmar(evento: FormEvent) {
    evento.preventDefault()
    if (!valido) return
    salvarNome(limpo)
    aoConfirmar(limpo)
  }

  return (
    <div className="tela-nome">
      <form className="painel-hud tela-nome__painel" onSubmit={confirmar}>
        <h1 className="texto-hud tela-nome__titulo">{t('nomeJogador.titulo')}</h1>
        <label className="tela-nome__rotulo" htmlFor="tela-nome-campo">
          {t('nomeJogador.rotulo')}
        </label>
        <input
          id="tela-nome-campo"
          className="tela-nome__campo"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={NOME_MAX * 2}
          placeholder={t('nomeJogador.placeholder')}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="go"
          spellCheck={false}
          autoFocus
        />
        {[...limpo].length > NOME_MAX && (
          <p className="tela-nome__erro" role="alert">
            {t('ranking.nomeLongo', { max: NOME_MAX })}
          </p>
        )}
        {nomeValido(sugestao) && limpo !== sugestao && (
          <button type="button" className="tela-nome__sugestao" onClick={() => setNome(sugestao)}>
            {t('nomeJogador.sugestao', { nome: sugestao })}
          </button>
        )}
        <button className="botao botao--hud botao--primario botao--grande" type="submit" disabled={!valido}>
          {t('nomeJogador.confirmar')}
        </button>
      </form>
    </div>
  )
}
