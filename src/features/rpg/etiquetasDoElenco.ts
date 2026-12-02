import type { EtiquetaDoElenco } from './cena3d/renderizador.ts'

// Etiquetas com o nome de quem é do elenco, por cima do canvas. Mexem direto no DOM a cada quadro
// (posição por custom property) para o React não renderizar 60 vezes por segundo; o fade é a
// transição do CSS ao ligar e desligar `--perto`.
export function criarEtiquetasDoElenco(nomeDe: (elenco: string) => string) {
  let camada: HTMLElement | null = null
  // `largura`/`altura`: medidas na troca do nome, para não forçar layout a cada quadro.
  const porId = new Map<string, { el: HTMLElement; elenco: string; largura: number; altura: number }>()

  function atualizar(novaCamada: HTMLElement | null, lista: readonly EtiquetaDoElenco[]) {
    // O HUD monta de novo (quadro, troca de cena): as etiquetas recomeçam na camada nova.
    if (novaCamada !== camada) {
      porId.clear()
      camada?.replaceChildren()
      camada = novaCamada
    }
    if (!camada) return
    const presentes = new Set<string>()
    // Dois do elenco lado a lado: a etiqueta de trás sobe até não cobrir a da frente (a mais
    // baixa na tela). As apagadas não empurram ninguém.
    const ocupadas: { x: number; y: number; largura: number; altura: number }[] = []
    for (const e of [...lista].sort((a, b) => b.y - a.y)) {
      presentes.add(e.id)
      let item = porId.get(e.id)
      const nova = !item
      if (!item) {
        const el = document.createElement('span')
        el.className = 'tela-rpg__etiqueta'
        const nome = document.createElement('span')
        nome.className = 'tela-rpg__etiqueta-nome'
        el.append(nome)
        camada.append(el)
        item = { el, elenco: '', largura: 0, altura: 0 }
        porId.set(e.id, item)
      }
      // Na troca de personagem o figurante passa a ser quem saiu: o nome troca junto.
      if (item.elenco !== e.elenco) {
        item.elenco = e.elenco
        item.el.firstElementChild!.textContent = nomeDe(e.elenco)
        item.largura = item.el.offsetWidth
        item.altura = item.el.offsetHeight
      }
      let y = e.y
      if (e.perto) {
        let subiu = true
        while (subiu) {
          subiu = false
          for (const o of ocupadas) {
            // Folga de um quarto da altura: a ponta da etiqueta de cima não encosta na de baixo.
            if (Math.abs(o.x - e.x) < (o.largura + item.largura) / 2 && y > o.y - o.altura * 1.25 && y - item.altura < o.y) {
              y = o.y - o.altura * 1.25
              subiu = true
            }
          }
        }
        ocupadas.push({ x: e.x, y, largura: item.largura, altura: item.altura })
      }
      item.el.style.setProperty('--x', `${e.x}px`)
      item.el.style.setProperty('--y', `${y}px`)
      // Nasceu já perto: o navegador precisa ver o estado apagado antes, senão não há fade.
      if (nova && e.perto) void item.el.offsetWidth
      item.el.classList.toggle('tela-rpg__etiqueta--perto', e.perto)
    }
    for (const [id, item] of porId) {
      if (presentes.has(id)) continue
      item.el.remove()
      porId.delete(id)
    }
  }

  return { atualizar }
}
