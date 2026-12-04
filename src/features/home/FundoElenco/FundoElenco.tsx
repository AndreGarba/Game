import { useEffect, useRef, useState } from 'react'
import { densidadeDoJogo } from '../../jogo/densidade.ts'
import './fundo-elenco.css'

// O three.js vem no pedaço do RPG, que baixa durante o carregamento: importado aqui de forma
// estática, ele entraria no pacote da primeira tela e atrasaria o load.
const importarCena = () => import('../../rpg/cena3d/elencoNaHome.ts')

/** O elenco andando atrás do logo. Decoração: não recebe toque nem aparece para leitor de tela. */
export function FundoElenco() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [montado, setMontado] = useState(false)

  useEffect(() => {
    let cena: ReturnType<Awaited<ReturnType<typeof importarCena>>['criarElencoNaHome']> | null = null
    let observador: ResizeObserver | null = null
    let desistiu = false
    const aoMudarVisibilidade = () => (document.hidden ? cena?.desligar() : cena?.ligar())

    void importarCena().then(({ criarElencoNaHome }) => {
      const canvas = canvasRef.current
      if (desistiu || !canvas) return
      try {
        cena = criarElencoNaHome(canvas, () => setMontado(true))
      } catch {
        // Sem WebGL, a home fica só com o fundo escuro.
        return
      }
      const ajustar = () => cena?.redimensionar(canvas.clientWidth, canvas.clientHeight, densidadeDoJogo())
      ajustar()
      observador = new ResizeObserver(ajustar)
      observador.observe(canvas)
      document.addEventListener('visibilitychange', aoMudarVisibilidade)
      if (!document.hidden) cena.ligar()
    })

    return () => {
      desistiu = true
      observador?.disconnect()
      document.removeEventListener('visibilitychange', aoMudarVisibilidade)
      cena?.destruir()
    }
  }, [])

  return <canvas ref={canvasRef} className={`fundo-elenco${montado ? ' fundo-elenco--montado' : ''}`} aria-hidden="true" />
}
