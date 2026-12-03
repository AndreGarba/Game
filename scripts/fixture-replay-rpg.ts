// Gera o log fixo do golden master do replay do ranking (tests/fixtures/replay-rpg.json): o bot
// acha os 26 cartões, toca na Livia e troca de personagem no meio. Mundo novo (VERSAO_MUNDO nova)
// = rodar de novo e atualizar o snapshot junto.
//   node scripts/fixture-replay-rpg.ts
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { VERSAO_MUNDO } from '../src/engine/rpg/constantes.ts'
import { simularMundo } from '../src/engine/rpg/replay.ts'
import { jogarRpg } from './botRpg.ts'

const SEMENTE_FIXTURE = 7
const PERSONAGEM_FIXTURE = 'rici'
const OPCOES_FIXTURE = { clicarLiviaEm: 120, trocarEm: { tick: 900, personagem: 'garba' } }

const { log, estado } = jogarRpg(SEMENTE_FIXTURE, PERSONAGEM_FIXTURE, OPCOES_FIXTURE)
if (estado.cartoes.concluidoEm === null) throw new Error('o bot não achou os 26 cartões')
const resultado = simularMundo(SEMENTE_FIXTURE, PERSONAGEM_FIXTURE, log)
if (resultado.ticks !== estado.cartoes.concluidoEm) throw new Error('replay divergiu do bot')

const destino = join(import.meta.dirname, '../tests/fixtures/replay-rpg.json')
writeFileSync(destino, `${JSON.stringify({ versaoMundo: VERSAO_MUNDO, semente: SEMENTE_FIXTURE, personagem: PERSONAGEM_FIXTURE, log })}\n`)
console.log(`${destino}: ${log.length} comandos, ${resultado.ticks} ticks`)
