import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useCargaDaArte } from '../../../jogo/useCargaDaArte.ts'
import './tela-carregamento.css'

// Load fake: a barra enche por tempo, não pelo que baixou. A arte do canvas é pequena e decodifica
// quase na hora, então pelo progresso real a tela só piscaria.
const DURACAO_MS = 2000
// Sem a arte liberada, a barra para aqui e espera (a carga libera sozinha em 15 s, no pior caso).
const TETO_SEM_CARGA = 0.95
// A barra cheia fica um instante na tela antes de ir para a home.
const ESPERA_BARRA_CHEIA_MS = 400

/** Primeira tela: barra de carregamento que segura o jogo até a arte do canvas estar decodificada. */
export function TelaCarregamento({ aoTerminar }: { aoTerminar: () => void }) {
  const { t } = useTranslation()
  const carga = useCargaDaArte()
  const aoTerminarRef = useRef(aoTerminar)
  aoTerminarRef.current = aoTerminar
  const [tempo, setTempo] = useState(0)

  useEffect(() => {
    const inicio = performance.now()
    let quadro = requestAnimationFrame(function avancar(agora) {
      const fracao = Math.min(1, (agora - inicio) / DURACAO_MS)
      setTempo(fracao)
      if (fracao < 1) quadro = requestAnimationFrame(avancar)
    })
    return () => cancelAnimationFrame(quadro)
  }, [])

  const progresso = carga.liberada ? tempo : Math.min(tempo, TETO_SEM_CARGA)
  const porcento = Math.round(progresso * 100)
  const terminou = progresso >= 1

  useEffect(() => {
    if (!terminou) return
    const espera = setTimeout(() => aoTerminarRef.current(), ESPERA_BARRA_CHEIA_MS)
    return () => clearTimeout(espera)
  }, [terminou])

  return (
    <div className="tela-carregamento">
      <div className="tela-carregamento__centro">
        <div
          className="tela-carregamento__barra"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={porcento}
          aria-label={t('carregamento.carregando', { porcento })}
          style={{ '--progresso': progresso } as CSSProperties}
        >
          <div className="tela-carregamento__preenchimento" />
        </div>
        <p className="tela-carregamento__texto" aria-hidden="true">
          {t('carregamento.carregando', { porcento })}
        </p>
      </div>
    </div>
  )
}
