// Botão da bola no HUD: aparece no campo e perto da bola, não só com ela ao alcance do pé, e some
// fora da rua e na corrida. É só desenho: não mexe no estado.
import { describe, expect, it } from 'vitest'
import { CAMPO, type EstadoMundo } from '../src/engine/rpg/index.ts'
import { POSICAO_INICIAL } from '../src/engine/rpg/cenas.ts'
import { criarMundo } from '../src/engine/rpg/mundo.ts'
import { DIST_BOLA_CHUTE, MARGEM_CAMPO_CHUTE, mostraBotaoDeChute } from '../src/features/rpg/botaoChute.ts'

const CENTRO = { x: CAMPO.x + CAMPO.largura / 2, z: CAMPO.z + CAMPO.profundidade / 2 }

function com(jogador: { x: number; z: number }, bola = CENTRO): EstadoMundo {
  const e = criarMundo(7)
  Object.assign(e.jogador, jogador)
  e.bola.x = bola.x
  e.bola.z = bola.z
  return e
}

describe('botão da bola no HUD', () => {
  it('aparece em qualquer ponto do campo, longe da bola e sem ela ao alcance', () => {
    for (const p of [
      { x: CAMPO.x + 1, z: CAMPO.z + 1 },
      { x: CAMPO.x + CAMPO.largura - 1, z: CAMPO.z + CAMPO.profundidade - 1 },
      { x: CAMPO.x - MARGEM_CAMPO_CHUTE, z: CENTRO.z },
      { x: CAMPO.x + CAMPO.largura + MARGEM_CAMPO_CHUTE, z: CENTRO.z },
    ]) {
      const e = com(p)
      expect(e.bola.aoAlcance).toBe(false)
      expect(mostraBotaoDeChute(e)).toBe(true)
    }
  })

  it('segue a bola que saiu do campo e some longe dela', () => {
    const fora = { x: CAMPO.x - 10, z: CAMPO.z - 6 }
    expect(mostraBotaoDeChute(com({ x: fora.x + DIST_BOLA_CHUTE, z: fora.z }, fora))).toBe(true)
    expect(mostraBotaoDeChute(com({ x: fora.x + DIST_BOLA_CHUTE + 0.5, z: fora.z }, fora))).toBe(false)
  })

  it('não aparece na calçada do começo, dentro dos prédios nem na corrida', () => {
    expect(mostraBotaoDeChute(com(POSICAO_INICIAL))).toBe(false)
    const dentro = com(CENTRO)
    dentro.cena = 'agencia'
    expect(mostraBotaoDeChute(dentro)).toBe(false)
    const correndo = com(CENTRO)
    correndo.corrida = {} as EstadoMundo['corrida']
    expect(mostraBotaoDeChute(correndo)).toBe(false)
  })

  it('com a carga começada, fica mesmo longe (o chute em andamento não perde o botão)', () => {
    const e = com(POSICAO_INICIAL)
    e.jogador.carga = 10
    expect(mostraBotaoDeChute(e)).toBe(true)
  })
})
