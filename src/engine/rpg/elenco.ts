import { escolher, type EstadoRng } from '../rng.ts'
import { CENAS } from './cenas.ts'
import type { IdCena } from './tipos.ts'

// Personagens jogáveis. Personagem novo entra só com dados: uma linha aqui, a aparência em
// `APARENCIAS` (paleta.ts, mesma chave do `visual`), nome, título e descrição em `rpg.elenco.<id>` nos três idiomas
// e, se quiser, o retrato em `arte/retratos/<id>`. Quem não é escolhido anda pelo mapa como
// figurante de aparência fixa, numa cena sorteada a cada partida, ou parado no posto dele
// (`POSTOS_DO_ELENCO`).

export interface PersonagemJogavel {
  id: string
  visual: string
}

export const ELENCO: readonly PersonagemJogavel[] = [
  { id: 'rici', visual: 'rici' },
  { id: 'garba', visual: 'garba' },
  { id: 'rogerio', visual: 'rogerio' },
  { id: 'fernanda', visual: 'fernanda' },
  { id: 'dea', visual: 'dea' },
  { id: 'roman', visual: 'roman' },
  { id: 'nath', visual: 'nath' },
  { id: 'day', visual: 'day' },
  { id: 'bruno', visual: 'bruno' },
  { id: 'wesley', visual: 'wesley' },
  { id: 'bob', visual: 'bob' },
  { id: 'ju', visual: 'ju' },
  { id: 'fabio', visual: 'fabio' },
  { id: 'pedro', visual: 'pedro' },
  { id: 'allexis', visual: 'allexis' },
  { id: 'thamis', visual: 'thamis' },
  { id: 'renan', visual: 'renan' },
  { id: 'fernando', visual: 'fernando' },
  { id: 'barranqueiro', visual: 'barranqueiro' },
  { id: 'camille', visual: 'camille' },
  { id: 'igor', visual: 'igor' },
  { id: 'paraguay', visual: 'paraguay' },
  { id: 'denise', visual: 'denise' },
  { id: 'renan_martins', visual: 'renan_martins' },
  { id: 'filipe', visual: 'filipe' },
  { id: 'thais', visual: 'thais' },
  { id: 'elian', visual: 'elian' },
  { id: 'marcos', visual: 'marcos' },
  { id: 'leandro', visual: 'leandro' },
  { id: 'roxa', visual: 'roxa' },
  { id: 'thais_luz', visual: 'thais_luz' },
]

export const PERSONAGEM_PADRAO = ELENCO[0]!.id

export function personagemDoElenco(id: string): PersonagemJogavel {
  return ELENCO.find((p) => p.id === id) ?? ELENCO[0]!
}

// Cenas com gente andando a pé: é onde um personagem do elenco pode aparecer.
export const CENAS_DO_ELENCO: readonly IdCena[] = Object.values(CENAS)
  .filter((c) => (c.figurantes ?? []).some((g) => !g.veiculo))
  .map((c) => c.id)

export interface Posto {
  cena: IdCena
  x: number
  z: number
  dirX: number
  dirZ: number
}

// Quem não anda: fora do jogador, fica parado ao lado do quadro "Entregas 2026" do ambiente dele,
// sem sorteio. O lugar fica do lado do quadro em que a câmera (1, 1, 1) não põe o boneco na
// frente dele (x − z menor que o da ponta do quadro), longe da porta.
export const POSTOS_DO_ELENCO: Readonly<Record<string, Posto>> = {
  garba: { cena: 'concessionaria', x: 7.8, z: 0.75, dirX: 0, dirZ: 1 },
  fabio: { cena: 'escritorio', x: 3.85, z: 0.6, dirX: 0, dirZ: 1 },
  fernanda: { cena: 'escritorio_pan', x: 0.75, z: 4.95, dirX: 1, dirZ: 0 },
  roxa: { cena: 'rua', x: 63.2, z: 1, dirX: 0, dirZ: 1 },
}

export function postoDoElenco(id: string): Posto | null {
  return POSTOS_DO_ELENCO[id] ?? null
}

/**
 * Cena de cada personagem do elenco que anda (todos menos os dos postos), pelo rng da partida,
 * **inclusive quem está jogando**: é a cena para onde ele vai se deixar de ser o jogador. Assim a
 * troca de personagem só troca entradas, sem sortear, e o sorteio não depende da escolha. Fica a
 * partida inteira na mesma cena (a posição é sorteada de novo a cada entrada, como a dos outros
 * figurantes).
 */
export function espalharElenco(rng: EstadoRng): Record<string, IdCena> {
  const saida: Record<string, IdCena> = {}
  for (const p of ELENCO) if (!postoDoElenco(p.id)) saida[p.id] = escolher(rng, CENAS_DO_ELENCO)
  return saida
}
