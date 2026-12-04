import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { enderecoDoJogo } from '../enderecoDoJogo.ts'
import { caminhoDoQr, matrizDoQr } from '../qrCode.ts'
import './janela-compartilhar.css'

/**
 * Janela do compartilhar: QR Code do jogo de um lado, convite do outro. Quem abre cuida do voltar
 * nativo (`useVoltarNativoEmCamadas`); daqui, fechar é sempre `history.back()`.
 */
export function JanelaCompartilhar() {
  const { t } = useTranslation()
  const endereco = useMemo(() => enderecoDoJogo(), [])
  const qr = useMemo(() => {
    const matriz = matrizDoQr(endereco)
    return { lado: matriz.lado, caminho: caminhoDoQr(matriz) }
  }, [endereco])

  useEffect(() => {
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key !== 'Escape') return
      evento.preventDefault()
      history.back()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [])

  return (
    <div className="janela-compartilhar__veu" onClick={(e) => e.target === e.currentTarget && history.back()}>
      <div className="painel-hud janela-compartilhar" role="dialog" aria-modal="true" aria-labelledby="janela-compartilhar-mensagem">
        <button
          className="botao botao--hud botao--icone janela-compartilhar__fechar"
          onClick={() => history.back()}
          aria-label={t('compartilhar.fechar')}
          autoFocus
        >
          <span aria-hidden="true">✕</span>
        </button>

        <svg
          className="janela-compartilhar__qr"
          viewBox={`0 0 ${qr.lado} ${qr.lado}`}
          shapeRendering="crispEdges"
          role="img"
          aria-label={t('compartilhar.qrDescricao', { endereco })}
        >
          <rect className="janela-compartilhar__qr-fundo" width={qr.lado} height={qr.lado} />
          <path className="janela-compartilhar__qr-modulos" d={qr.caminho} />
        </svg>

        <div className="janela-compartilhar__convite">
          <h2 id="janela-compartilhar-mensagem" className="texto-hud janela-compartilhar__mensagem">
            {t('compartilhar.mensagem')}
          </h2>
          <p className="texto-hud janela-compartilhar__endereco">{endereco.replace(/^https?:\/\//, '').replace(/\/$/, '')}</p>
        </div>
      </div>
    </div>
  )
}
