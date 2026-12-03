import { ELENCO, type PersonagemJogavel } from '../../engine/rpg/index.ts'

// Quem abre a grade da seleção, nessa ordem (o Roxa logo depois dos quatro primeiros); o resto segue a ordem do ELENCO. A ordem é só de
// exibição: mexer no ELENCO mudaria o sorteio de onde cada um anda (e o golden master do mundo).
export const PRIMEIROS_NA_SELECAO: readonly string[] = ['rici', 'garba', 'fernanda', 'fabio', 'roxa']

export const ELENCO_NA_SELECAO: readonly PersonagemJogavel[] = [
  ...PRIMEIROS_NA_SELECAO.map((id) => ELENCO.find((p) => p.id === id)!),
  ...ELENCO.filter((p) => !PRIMEIROS_NA_SELECAO.includes(p.id)),
]
