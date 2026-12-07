import { CAMPO, type EstadoMundo } from '../../engine/rpg/index.ts'

// Folga em volta das linhas do campo: cobre os gols (fora das linhas) e a beira por onde a bola sai.
export const MARGEM_CAMPO_CHUTE = 3
// Bola fora do campo (chutada por cima, quicando na calçada): o botão segue com ela até esta
// distância do jogador, no maior eixo, como o motor mede.
export const DIST_BOLA_CHUTE = 4

/**
 * O botão da bola fica no HUD no campo e perto da bola, e não só com ela ao alcance do pé: a
 * 1 m, ele piscava a cada roubada da Livia e quem corria atrás da bola nunca o via. Longe do
 * alcance, apertar não chuta (o motor ignora), mas o botão já está onde o dedo vai.
 */
export function mostraBotaoDeChute(e: EstadoMundo): boolean {
  if (e.cena !== 'rua' || e.corrida) return false
  if (e.bola.aoAlcance || e.jogador.carga > 0) return true
  const { x, z } = e.jogador
  const noCampo =
    x >= CAMPO.x - MARGEM_CAMPO_CHUTE &&
    x <= CAMPO.x + CAMPO.largura + MARGEM_CAMPO_CHUTE &&
    z >= CAMPO.z - MARGEM_CAMPO_CHUTE &&
    z <= CAMPO.z + CAMPO.profundidade + MARGEM_CAMPO_CHUTE
  return noCampo || Math.max(Math.abs(e.bola.x - x), Math.abs(e.bola.z - z)) <= DIST_BOLA_CHUTE
}
