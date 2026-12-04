import jsQR from 'jsqr'
import { describe, expect, it } from 'vitest'
import { ENDERECO_PUBLICO, enderecoDoJogo } from '../src/features/compartilhar/enderecoDoJogo.ts'
import { MARGEM_QR, matrizDoQr, type MatrizQr } from '../src/features/compartilhar/qrCode.ts'

const PIXELS_POR_MODULO = 6

const escuro = (matriz: MatrizQr, x: number, y: number) => matriz.modulos[y]?.[x] ?? false

// Pinta a matriz como a tela pinta o SVG (preto no branco) e devolve o que um leitor de QR lê.
function lerQr(matriz: MatrizQr): string | undefined {
  const lado = matriz.lado * PIXELS_POR_MODULO
  const pixels = new Uint8ClampedArray(lado * lado * 4)
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const i = (y * lado + x) * 4
      const cor = escuro(matriz, Math.floor(x / PIXELS_POR_MODULO), Math.floor(y / PIXELS_POR_MODULO)) ? 0 : 255
      pixels[i] = cor
      pixels[i + 1] = cor
      pixels[i + 2] = cor
      pixels[i + 3] = 255
    }
  }
  return jsQR(pixels, lado, lado)?.data
}

describe('QR do compartilhar', () => {
  it.each([ENDERECO_PUBLICO, 'https://outro-dominio.exemplo.com.br/'])('decodifica para %s', (endereco) => {
    expect(lerQr(matrizDoQr(endereco))).toBe(endereco)
  })

  it('tem a margem clara de quatro módulos em volta', () => {
    const matriz = matrizDoQr(ENDERECO_PUBLICO)
    const { lado } = matriz
    for (let i = 0; i < lado; i++) {
      for (let m = 0; m < MARGEM_QR; m++) {
        expect(escuro(matriz, i, m)).toBe(false)
        expect(escuro(matriz, i, lado - 1 - m)).toBe(false)
        expect(escuro(matriz, m, i)).toBe(false)
        expect(escuro(matriz, lado - 1 - m, i)).toBe(false)
      }
    }
  })
})

describe('endereço do compartilhar', () => {
  const local = (url: string) => {
    const u = new URL(url)
    return { protocol: u.protocol, hostname: u.hostname, origin: u.origin }
  }

  it('usa a origem do site em que o jogo roda, sem o caminho', () => {
    expect(enderecoDoJogo(local('https://game.andre-garbeline.workers.dev/qualquer?x=1'))).toBe(ENDERECO_PUBLICO)
    expect(enderecoDoJogo(local('https://jogo.exemplo.com/'))).toBe('https://jogo.exemplo.com/')
  })

  it('cai no endereço público fora de um site que outro aparelho abra', () => {
    expect(enderecoDoJogo(local('http://localhost:5173/'))).toBe(ENDERECO_PUBLICO)
    expect(enderecoDoJogo(local('https://appassets.androidplatform.net/index.html'))).toBe(ENDERECO_PUBLICO)
    expect(enderecoDoJogo(local('file:///sdcard/index.html'))).toBe(ENDERECO_PUBLICO)
    expect(enderecoDoJogo(undefined)).toBe(ENDERECO_PUBLICO)
  })
})
