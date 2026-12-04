import { encode } from 'uqr'

// Quatro módulos de margem clara em volta é o mínimo da norma; com menos, a câmera de longe
// confunde a borda do QR com o painel escuro em volta.
export const MARGEM_QR = 4

export interface MatrizQr {
  /** Lado em módulos, com a margem. */
  lado: number
  /** `true` é módulo escuro. Linha por linha, com a margem. */
  modulos: boolean[][]
}

/** QR gerado no aparelho, sem rede. Correção M: aguenta reflexo e tela suja sem crescer demais. */
export function matrizDoQr(texto: string): MatrizQr {
  const qr = encode(texto, { ecc: 'M', border: MARGEM_QR })
  return { lado: qr.size, modulos: qr.data }
}

/** Os módulos escuros como um `d` de SVG, um quadrado de 1 × 1 por módulo. */
export function caminhoDoQr({ modulos }: MatrizQr): string {
  let d = ''
  modulos.forEach((linha, y) => {
    linha.forEach((escuro, x) => {
      if (escuro) d += `M${x} ${y}h1v1h-1z`
    })
  })
  return d
}
