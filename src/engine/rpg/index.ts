// Superfície pública do mundo do RPG. A UI importa só daqui; scripts/ e tests/ podem importar
// por dentro. Barrel separado do motor de exemplo: a Edge Function do ranking importa
// `src/engine/index.ts` e não precisa carregar o mapa do RPG.
export * from './constantes.ts'
export { BOCA_GOL, CAMPO, CENAS, CENA_INICIAL, FAIXAS_CARROS, FUNDO_GOL, GRID, MANIFESTACAO, MESA_DA_CANETA, PISTA, POSICAO_INICIAL, PRACA, QUARTEIRAO } from './cenas.ts'
export { abandonarCorrida, classificacao, ID_JOGADOR_CORRIDA } from './corrida.ts'
export { CORES_BALAO } from './baloes.ts'
export { ESCONDERIJOS, chaveDoEsconderijo, type Esconderijo } from './cartoes.ts'
export { CENAS_DO_ELENCO, ELENCO, PERSONAGEM_PADRAO, personagemDoElenco, type PersonagemJogavel } from './elenco.ts'
export { FALAS_LIVIA, ID_LIVIA } from './livia.ts'
export { GOL_QUE_A_LIVIA_ATACA, GOL_QUE_O_JOGADOR_ATACA, VISUAL_GOLEIRO_PRETO, VISUAL_GOLEIRO_VERDE } from './goleiros.ts'
export { VISUAIS_COMPANHEIROS } from './roda.ts'
export { placarNaTela } from './bola.ts'
export { ID_MICHAEL, VISUAL_MICHAEL_DENTRO, VISUAL_MICHAEL_RUA } from './michael.ts'
export {
  avancarReplayRpg,
  COMANDOS_RPG,
  criarGravadorRpg,
  criarReplayRpg,
  LogInvalidoRpg,
  restaurarReplayRpg,
  resultadoDoReplay,
  serializarReplayRpg,
  simularMundo,
  validarLogRpg,
  type AndamentoReplay,
  type ComandoRpg,
  type GravadorRpg,
  type ReplayRpg,
  type ResultadoRpg,
} from './replay.ts'
export { criarMundo, cenaAtual, faseDoTombo, passoMundo, trocarPersonagem, ENTRADA_PARADA } from './mundo.ts'
export type {
  Alvo,
  AutorDaBola,
  Balao,
  Bola,
  Carro,
  Cartoes,
  Cena,
  Checkpoint,
  Companheiro,
  ModoCompanheiro,
  Placar,
  Roda,
  Corrida,
  FaseCorrida,
  Progresso,
  Rival,
  Decoracao,
  Destino,
  FaixaCarros,
  DialogoAberto,
  Entrada,
  FaseTombo,
  Festa,
  Figurante,
  Goleiro,
  GrupoFigurantes,
  Letreiro,
  Manifestante,
  Suspenso,
  EstadoMundo,
  IdCena,
  Interacao,
  JogadorRpg,
  LadoDoGol,
  Livia,
  ModoGoleiro,
  ModoLivia,
  Michael,
  ParadaMichael,
  Npc,
  Porta,
  Retangulo,
  Revista,
  Solido,
  Tombo,
  TipoAlvo,
  TipoInteracao,
} from './tipos.ts'
