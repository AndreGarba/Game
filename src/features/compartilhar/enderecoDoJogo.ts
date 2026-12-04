export const ENDERECO_PUBLICO = 'https://game.andre-garbeline.workers.dev/'

// Origens que abrem o jogo só neste aparelho: o QR levaria quem escaneia a lugar nenhum. A
// appassets é a do sabor `local` da casca Android, que embute o dist/.
const ORIGENS_SO_DESTE_APARELHO = new Set(['localhost', '127.0.0.1', '[::1]', 'appassets.androidplatform.net'])

type Local = Pick<Location, 'protocol' | 'hostname' | 'origin'>

/** Endereço que o QR do compartilhar abre: a origem do site em que o jogo está rodando. */
export function enderecoDoJogo(local: Local | undefined = globalThis.location): string {
  if (!local) return ENDERECO_PUBLICO
  if (local.protocol !== 'https:' && local.protocol !== 'http:') return ENDERECO_PUBLICO
  if (ORIGENS_SO_DESTE_APARELHO.has(local.hostname)) return ENDERECO_PUBLICO
  return `${local.origin}/`
}
