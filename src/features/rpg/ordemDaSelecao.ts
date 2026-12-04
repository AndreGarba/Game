import { ELENCO, type PersonagemJogavel } from '../../engine/rpg/index.ts'

// Quem abre a grade da seleção, nessa ordem (o Roxa logo depois dos quatro primeiros); o resto segue a ordem do ELENCO. A ordem é só de
// exibição: mexer no ELENCO mudaria o sorteio de onde cada um anda (e o golden master do mundo).
export const PRIMEIROS_NA_SELECAO: readonly string[] = ['rici', 'garba', 'fernanda', 'fabio', 'roxa']

// Quem fecha a grade, nessa ordem, ao lado de quem ficou por último no ELENCO. Eram as duas últimas
// colunas da grade de 10; com 8 colunas, completam a última linha e o resto não sai do lugar.
export const ULTIMOS_NA_SELECAO: readonly string[] = ['nath', 'day', 'fernando', 'barranqueiro', 'marcos', 'leandro']

const porId = (id: string) => ELENCO.find((p) => p.id === id)!

export const ELENCO_NA_SELECAO: readonly PersonagemJogavel[] = [
  ...PRIMEIROS_NA_SELECAO.map(porId),
  ...ELENCO.filter((p) => !PRIMEIROS_NA_SELECAO.includes(p.id) && !ULTIMOS_NA_SELECAO.includes(p.id)),
  ...ULTIMOS_NA_SELECAO.map(porId),
]
