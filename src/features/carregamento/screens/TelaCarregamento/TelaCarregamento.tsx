import { useEffect, useRef, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useCargaDaArte } from '../../../jogo/useCargaDaArte.ts'
import logo from '../../arte/logo-btg-pactual.webp'
import './tela-carregamento.css'

// A barra cheia fica um instante na tela: com a arte já no cache, ir direto para a home seria um
// piscar sem dar para ler nada.
const ESPERA_BARRA_CHEIA_MS = 400

/**
 * Primeira tela: segura o jogo até a arte do canvas estar decodificada (ou a espera máxima da
 * carga passar), mostrando o progresso real dela.
 */
export function TelaCarregamento({ aoTerminar }: { aoTerminar: () => void }) {
  const { t } = useTranslation()
  const carga = useCargaDaArte()
  const aoTerminarRef = useRef(aoTerminar)
  aoTerminarRef.current = aoTerminar
  const progresso = carga.liberada ? 1 : carga.progresso
  const porcento = Math.round(progresso * 100)

  useEffect(() => {
    if (!carga.liberada) return
    const espera = setTimeout(() => aoTerminarRef.current(), ESPERA_BARRA_CHEIA_MS)
    return () => clearTimeout(espera)
  }, [carga.liberada])

  return (
    <div className="tela-carregamento">
      <div className="tela-carregamento__centro">
        <h1 className="tela-carregamento__marca">
          <img className="tela-carregamento__logo" src={logo} alt={t('carregamento.logo')} width={1232} height={481} />
        </h1>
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
