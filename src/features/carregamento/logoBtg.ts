// Slot do logo do BTG Pactual na tela de carregamento: arquivo oficial salvo como
// `arte/logo-btg-pactual.<ext>` entra sem código (docs/ASSETS.md, seção 8). Sem ele, a tela escreve
// o nome da marca no lugar, como provisório: a marca não se redesenha em código.

const ARQUIVOS = import.meta.glob('./arte/logo-btg-pactual.{svg,webp,png}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

const EXTENSOES = ['svg', 'webp', 'png']

export const urlDoLogoBtg: string | null =
  EXTENSOES.map((ext) => ARQUIVOS[`./arte/logo-btg-pactual.${ext}`]).find((url) => url !== undefined) ?? null
