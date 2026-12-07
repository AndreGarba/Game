import { bloqueios, moverCaixa } from './colisao.ts'
import { PASSO_FIGURANTE, RAIO_FIGURANTE, VEL_FIGURANTE } from './constantes.ts'
import { norma } from './figurantes.ts'
import { miraNaGrade } from './michael.ts'
import { arrastoDoTick, avancarTombo } from './tombo.ts'
import type { Cena, Figurante, Retangulo } from './tipos.ts'

// Quem do elenco tem posto (`POSTOS_DO_ELENCO`): parado lá, virado como o posto manda. Depois de um
// soco, ou de assumir o boneco de quem andava na troca de personagem, volta andando pelo caminho da
// grade do Michael, desviando dos móveis. Não sorteia nada: não gasta o `estado.rng`.

/** Um tick de quem tem posto. Bate no que os figurantes batem: sólidos e `extras` (os carros). */
export function passoPostos(figurantes: Figurante[], cena: Cena, extras: Retangulo[] = []): void {
  let obstaculos: Retangulo[] | null = null
  for (const f of figurantes) {
    const posto = f.posto
    if (!posto) continue
    obstaculos ??= [...bloqueios(cena), ...extras]
    if (f.tombo > 0) {
      f.andando = false
      const v = arrastoDoTick(f)
      if (v > 0) {
        const novo = moverCaixa(cena, obstaculos, RAIO_FIGURANTE, f.x, f.z, f.tomboX * v, f.tomboZ * v)
        f.x = novo.x
        f.z = novo.z
      }
      avancarTombo(f)
      continue
    }
    if (f.susto > 0) f.susto -= 1
    if (norma(posto.x - f.x, posto.z - f.z) <= VEL_FIGURANTE) {
      f.x = posto.x
      f.z = posto.z
      f.dirX = posto.dirX
      f.dirZ = posto.dirZ
      f.andando = false
      continue
    }
    const alvo = miraNaGrade(cena.id, `posto:${f.elenco}`, posto.x, posto.z, f.x, f.z)
    const a = alvo.x - f.x
    const b = alvo.z - f.z
    const n = norma(a, b)
    if (n === 0) continue
    const passo = n < VEL_FIGURANTE ? n : VEL_FIGURANTE
    const px = (passo * a) / n
    const pz = (passo * b) / n
    const novo = moverCaixa(cena, obstaculos, RAIO_FIGURANTE, f.x, f.z, px, pz)
    f.x = novo.x
    f.z = novo.z
    f.andando = true
    f.dirX = px
    f.dirZ = pz
    f.fasePasso += PASSO_FIGURANTE
  }
}
