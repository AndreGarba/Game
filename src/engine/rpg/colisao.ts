import { RAIO_NPC } from './constantes.ts'
import type { Cena, Retangulo } from './tipos.ts'

// Colisão de quadrado contra retângulos no chão, a mesma para o jogador e para os figurantes.

const BLOQUEIOS = new WeakMap<Cena, Retangulo[]>()

// Tudo que bloqueia na cena, já como retângulo: sólidos e o quadrado de cada NPC. Guardado por
// cena e só com os quatro campos: os sólidos do mapa têm formatos diferentes (campos opcionais), e
// ler `x` de objetos de muitos formatos deixava o replay do ranking lento demais para o servidor.
export function bloqueios(cena: Cena): Retangulo[] {
  let saida = BLOQUEIOS.get(cena)
  if (saida) return saida
  saida = cena.solidos.map((s) => ({ x: s.x, z: s.z, largura: s.largura, profundidade: s.profundidade }))
  for (const npc of cena.npcs) {
    saida.push({ x: npc.x - RAIO_NPC, z: npc.z - RAIO_NPC, largura: 2 * RAIO_NPC, profundidade: 2 * RAIO_NPC })
  }
  BLOQUEIOS.set(cena, saida)
  return saida
}

export function sobrepoe(x: number, z: number, raio: number, r: Retangulo): boolean {
  return x + raio > r.x && x - raio < r.x + r.largura && z + raio > r.z && z - raio < r.z + r.profundidade
}

export function livre(x: number, z: number, raio: number, obstaculos: Retangulo[]): boolean {
  for (const r of obstaculos) if (sobrepoe(x, z, raio, r)) return false
  return true
}

const NA_FAIXA: Retangulo[] = []

// Um eixo de cada vez: batendo de quina, desliza pela parede em vez de grudar. No eixo x só conta
// o que cruza a faixa de z do quadrado (e vice-versa), na ordem da lista: é a mesma conta de testar
// tudo, sem varrer o mapa inteiro quatro vezes por passo.
export function moverCaixa(
  cena: Cena,
  obstaculos: Retangulo[],
  raio: number,
  x0: number,
  z0: number,
  passoX: number,
  passoZ: number,
): { x: number; z: number } {
  let n = 0
  for (const r of obstaculos) if (z0 + raio > r.z && z0 - raio < r.z + r.profundidade) NA_FAIXA[n++] = r
  let x = Math.min(Math.max(x0 + passoX, raio), cena.largura - raio)
  for (let i = 0; i < n; i++) {
    const r = NA_FAIXA[i]!
    if (!(x + raio > r.x && x - raio < r.x + r.largura)) continue
    x = passoX > 0 ? r.x - raio : r.x + r.largura + raio
  }
  // Empurrado para fora de um e para dentro de outro (dois móveis colados): fica onde estava.
  for (let i = 0; i < n; i++) {
    const r = NA_FAIXA[i]!
    if (x + raio > r.x && x - raio < r.x + r.largura) {
      x = x0
      break
    }
  }
  n = 0
  for (const r of obstaculos) if (x + raio > r.x && x - raio < r.x + r.largura) NA_FAIXA[n++] = r
  let z = Math.min(Math.max(z0 + passoZ, raio), cena.profundidade - raio)
  for (let i = 0; i < n; i++) {
    const r = NA_FAIXA[i]!
    if (!(z + raio > r.z && z - raio < r.z + r.profundidade)) continue
    z = passoZ > 0 ? r.z - raio : r.z + r.profundidade + raio
  }
  for (let i = 0; i < n; i++) {
    const r = NA_FAIXA[i]!
    if (z + raio > r.z && z - raio < r.z + r.profundidade) {
      z = z0
      break
    }
  }
  return { x, z }
}
