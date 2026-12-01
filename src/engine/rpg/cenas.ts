import type { Checkpoint, Cena, FaixaCarros, IdCena, Solido } from './tipos.ts'

// Mapa do protótipo: um trecho da Avenida Faria Lista (trocadilho com a Faria Lima) com dois bancos
// lado a lado (Banco PAN e BTG Pactual), a loja de veículos, o feirão de seminovos da Mobiauto a céu
// aberto, o MASP e, do outro lado da avenida, a Praça da Baleia. Carros andam pela avenida (estado, em carros.ts).
// Campo e praça formam um quarteirão: ruas dos dois lados e embaixo fecham a volta com a avenida,
// e é por ela que passa a corrida de patinetes (corrida.ts).
// Cada banco tem agência e escritório interno, ligados por uma porta. Figurantes andam por calçadas, ciclofaixa e salas.
// Medidas em metros. A rua corre ao longo de x; as fachadas ficam em z = 8, viradas para a câmera.
// Aparência (`visual`, `variante`) é só nome: o desenho escolhe modelo, cor e textura por ele.

// Campo de futebol no gramado do outro lado da avenida (z > 20): gols nas pontas em x, com a boca
// virada para o meio. Só as redes e as traves bloqueiam; o campo em si é chão.
export const CAMPO = { x: 22, z: 24, largura: 32, profundidade: 18 }
export const BOCA_GOL = 5.2
export const FUNDO_GOL = 1.4
const ALTURA_GOL = 2
const ESPESSURA_REDE = 0.1
const CENTRO_Z_CAMPO = CAMPO.z + CAMPO.profundidade / 2

// As três redes de um gol (fundo e laterais; a frente da lateral é a trave). O modelo inteiro sai
// do fundo (`visual: 'gol'`); as laterais só colidem.
function gol(lado: 'esquerdo' | 'direito') {
  const linha = lado === 'esquerdo' ? CAMPO.x : CAMPO.x + CAMPO.largura
  const fundo = lado === 'esquerdo' ? linha - FUNDO_GOL - ESPESSURA_REDE : linha + FUNDO_GOL
  // A lateral vai do fundo até a linha (a trave fica do lado de fora, sem invadir o campo).
  const ladoX = lado === 'esquerdo' ? fundo : linha
  const z0 = CENTRO_Z_CAMPO - BOCA_GOL / 2
  const lateral = { visual: 'rede-gol', x: ladoX, largura: FUNDO_GOL + ESPESSURA_REDE, profundidade: ESPESSURA_REDE, altura: ALTURA_GOL }
  return [
    { id: `gol_${lado}`, visual: 'gol', variante: lado, x: fundo, z: z0, largura: ESPESSURA_REDE, profundidade: BOCA_GOL, altura: ALTURA_GOL },
    { id: `gol_${lado}_rede_0`, ...lateral, z: z0 - ESPESSURA_REDE },
    { id: `gol_${lado}_rede_1`, ...lateral, z: z0 + BOCA_GOL },
  ]
}

// Aparências dos figurantes (paleta em features/rpg/visual).
const VISUAIS_RUA = ['figurante_1', 'figurante_2', 'figurante_3', 'figurante_4', 'figurante_5', 'figurante_6']
const VISUAIS_CLIENTES = ['figurante_1', 'figurante_3', 'figurante_5', 'figurante_6']
const VISUAIS_ESCRITORIO = ['figurante_7', 'figurante_8', 'figurante_5', 'figurante_2']
const VISUAIS_ESCRITORIO_PAN = ['figurante_7', 'figurante_8', 'figurante_1', 'figurante_4']

// Largura da rua e quanto as faixas de chão (calçadas, asfalto, ciclofaixa) passam das bordas do
// mapa: os carros entram e saem de vista andando por elas. Só desenho: o jogador não sai do mapa.
const LARGURA_RUA = 104
const PROFUNDIDADE_RUA = 56
const ALEM_DA_BORDA = 24

// Quarteirão em volta do campo e da Praça da Baleia: a avenida em cima (z 11 a 17), uma rua de
// cada lado (ao longo de z) e a rua de baixo (ao longo de x, de ponta a ponta do mapa, como a
// avenida). As ruas têm 6 m de asfalto, como a avenida, e calçada de 2,5 m.
export const QUARTEIRAO = {
  esquerda: { x: 12, largura: 6 },
  direita: { x: 84, largura: 6 },
  baixo: { z: 46, profundidade: 6 },
  calcada: 2.5,
}
const Q = QUARTEIRAO

// Faixas dos carros (borda de menor z da caixa do carro): mão para a esquerda perto dos prédios e
// para a direita do lado do campo, uma de cada lado da linha tracejada (z = 14). Na rua de baixo,
// a mesma mão: para a esquerda do lado do quarteirão, para a direita do outro.
export const FAIXAS_CARROS: readonly FaixaCarros[] = [
  { z: 11.6, sentido: -1 },
  { z: 14.6, sentido: 1 },
  { z: Q.baixo.z + 0.6, sentido: -1 },
  { z: Q.baixo.z + 3.6, sentido: 1 },
]

// Faixas de pedestre: a de sempre, perto da loja de veículos, e a da Praça da Baleia.
const FAIXAS_DE_PEDESTRE = [31.5, 67.5]
const LARGURA_FAIXA_PEDESTRE = 4
// Na rua de baixo (x de cada uma) e nas laterais (z, a mesma nas duas).
const FAIXAS_DE_PEDESTRE_BAIXO = [36, 66]
const FAIXA_DE_PEDESTRE_LATERAL = 30.2

// Praça da Baleia: do outro lado da avenida, em frente ao feirão Mobiauto (na tela, para baixo
// dele) e colada no campo de futebol, com um corredor de 2,5 m atrás do gol direito. Piso de
// pedra, dois gramados nos cantos e a escultura no meio.
export const PRACA = { x: 58, z: 21, largura: 22, profundidade: 22 }

// MASP ao lado do feirão: a caixa de vidro fica suspensa por dois pórticos vermelhos, com vão livre
// embaixo. Na colisão só contam os quatro pilares e o volume do fundo (o hall de entrada); a caixa,
// as vigas e as lajes são `suspensos`, só desenho. O fundo fechado também evita que a caixa esconda
// o jogador: dali para a frente, a câmera vê quem passa por baixo.
const MASP = { x: 77, largura: 13.5, profundidade: 8, pilar: 1.2, fundo: 3.8 }

// Manifestantes do vão livre do MASP (manifestantes.ts). `casas`: onde cada um fica parado, na
// frente do vão, longe o bastante da caixa de vidro para a câmera ver o cartaz. `area`: chegando
// nela, eles cercam o jogador. `limite`: até onde vão atrás dele; a borda de z para antes do
// asfalto, então nunca entram na faixa dos carros. `vao`: atrás da linha da calçada (z < 8), só
// andam no vão, na frente do hall. `paredes`: fecham, só para eles, os corredores das pontas do
// vão (entre os pilares, até o prédio e o feirão) e o feirão, onde ficavam presos: fora do vão,
// só andam na calçada.
export const MANIFESTACAO = {
  area: { x: 74, z: 0, largura: 20, profundidade: 11.2 },
  limite: { x: 73.5, z: 0, largura: 21, profundidade: 10.7 },
  vao: { x: MASP.x + MASP.pilar, z: MASP.fundo, largura: MASP.largura - 2 * MASP.pilar, profundidade: MASP.profundidade - MASP.fundo },
  paredes: [
    { x: 70, z: 0, largura: MASP.x - 70, profundidade: MASP.profundidade },
    { x: MASP.x, z: 0, largura: MASP.pilar, profundidade: MASP.profundidade - MASP.pilar },
    { x: MASP.x + MASP.largura - MASP.pilar, z: 0, largura: MASP.pilar, profundidade: MASP.profundidade - MASP.pilar },
  ],
  casas: [
    { x: 79.6, z: 6.4 },
    { x: 81.4, z: 5.8 },
    { x: 83.2, z: 6.4 },
    { x: 85, z: 5.8 },
    { x: 86.8, z: 6.4 },
    { x: 88.4, z: 5.8 },
  ],
  visuais: ['figurante_3', 'figurante_6', 'figurante_1', 'figurante_5', 'figurante_2', 'figurante_4'],
}

function tracejadoDoMeio() {
  const saida = []
  for (let x = 1 - ALEM_DA_BORDA; x < LARGURA_RUA + ALEM_DA_BORDA; x += 5) {
    if (FAIXAS_DE_PEDESTRE.some((f) => x + 3 > f - 0.5 && x < f + LARGURA_FAIXA_PEDESTRE + 0.5)) continue
    saida.push({ visual: 'faixa', x, z: 13.9, largura: 3, profundidade: 0.2, nivel: 2 })
  }
  return saida
}

const FIM_DAS_LATERAIS = PROFUNDIDADE_RUA + ALEM_DA_BORDA

// Chão do quarteirão: calçadas (nível 1), asfalto por cima da ciclofaixa nos cruzamentos (nível 3),
// linha tracejada e faixas de pedestre (nível 4).
// Linha de chegada da corrida, na avenida logo depois da esquina com a rua da esquerda.
const LINHA_DE_CHEGADA = { x: 19.5, z: 11, largura: 1.5, profundidade: 6 }

function ruasDoQuarteirao() {
  const c = Q.calcada
  const fimBaixo = Q.baixo.z + Q.baixo.profundidade
  const saida = [
    { visual: 'calcada', x: -ALEM_DA_BORDA, z: Q.baixo.z - c, largura: LARGURA_RUA + 2 * ALEM_DA_BORDA, profundidade: Q.baixo.profundidade + 2 * c, nivel: 1 },
    ...[Q.esquerda, Q.direita].map((r) => ({ visual: 'calcada', x: r.x - c, z: 17, largura: r.largura + 2 * c, profundidade: FIM_DAS_LATERAIS - 17, nivel: 1 })),
    { visual: 'asfalto', x: -ALEM_DA_BORDA, z: Q.baixo.z, largura: LARGURA_RUA + 2 * ALEM_DA_BORDA, profundidade: Q.baixo.profundidade, nivel: 3 },
    ...[Q.esquerda, Q.direita].map((r) => ({ visual: 'asfalto', x: r.x, z: 17, largura: r.largura, profundidade: FIM_DAS_LATERAIS - 17, nivel: 3 })),
  ]
  const naLateral = (x: number, largura: number) => [Q.esquerda, Q.direita].some((r) => x + largura > r.x - 0.5 && x < r.x + r.largura + 0.5)
  const naFaixaBaixo = (x: number, largura: number) => FAIXAS_DE_PEDESTRE_BAIXO.some((f) => x + largura > f - 0.5 && x < f + LARGURA_FAIXA_PEDESTRE + 0.5)
  for (let x = 1 - ALEM_DA_BORDA; x < LARGURA_RUA + ALEM_DA_BORDA; x += 5) {
    if (naLateral(x, 3) || naFaixaBaixo(x, 3)) continue
    saida.push({ visual: 'faixa', x, z: Q.baixo.z + Q.baixo.profundidade / 2 - 0.1, largura: 3, profundidade: 0.2, nivel: 4 })
  }
  for (const r of [Q.esquerda, Q.direita]) {
    for (let z = 18; z < FIM_DAS_LATERAIS; z += 5) {
      const noCruzamento = z + 3 > Q.baixo.z - 0.5 && z < fimBaixo + 0.5
      const naFaixa = z + 3 > FAIXA_DE_PEDESTRE_LATERAL - 0.5 && z < FAIXA_DE_PEDESTRE_LATERAL + LARGURA_FAIXA_PEDESTRE + 0.5
      if (noCruzamento || naFaixa) continue
      saida.push({ visual: 'faixa', x: r.x + r.largura / 2 - 0.1, z, largura: 0.2, profundidade: 3, nivel: 4 })
    }
    for (let i = 0; i < 6; i++) {
      saida.push({ visual: 'faixa', x: r.x + 0.4 + i * 0.98, z: FAIXA_DE_PEDESTRE_LATERAL, largura: 0.45, profundidade: LARGURA_FAIXA_PEDESTRE, nivel: 4 })
    }
  }
  for (const x of FAIXAS_DE_PEDESTRE_BAIXO) {
    for (let i = 0; i < 6; i++) {
      saida.push({ visual: 'faixa', x, z: Q.baixo.z + 0.4 + i * 0.98, largura: LARGURA_FAIXA_PEDESTRE, profundidade: 0.45, nivel: 4 })
    }
  }
  // Linha de chegada xadrez no checkpoint 0: faixa branca com quadrados pretos alternados.
  const chegada = LINHA_DE_CHEGADA
  saida.push({ visual: 'faixa', ...chegada, nivel: 4 })
  const lado = 0.5
  for (let i = 0; i < chegada.largura / lado; i++) {
    for (let k = 0; k < chegada.profundidade / lado; k++) {
      if ((i + k) % 2 === 0) saida.push({ visual: 'xadrez', x: chegada.x + i * lado, z: chegada.z + k * lado, largura: lado, profundidade: lado, nivel: 5 })
    }
  }
  return saida
}

// Prédios atrás da rua da esquerda (lado de −x), de frente para ela. Com a câmera em (1, 1, 1),
// é o único lado do quarteirão (além da avenida) onde prédio não tampa a rua: atrás da rua de
// baixo e da da direita, ficariam entre a câmera e a corrida. "Aleatórios" por um gerador fixo
// (LCG de inteiros): a mesma cidade em toda partida, sem Math.random e sem gastar o estado.rng.
const VARIANTES_DA_QUADRA = ['residencial', 'tijolo', 'comercial', 'concreto', 'torre']
const FRENTE_DA_QUADRA = Q.esquerda.x - Q.calcada - 0.2
function prediosDaQuadra(): Solido[] {
  let s = 20261201
  const sortear = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return (s >>> 8) / 16777216
  }
  const meio = (v: number) => Math.round(v * 2) / 2
  const saida: Solido[] = []
  const fim = Q.baixo.z - Q.calcada - 0.5
  let z = 21
  while (fim - z >= 3) {
    const profundidade = Math.min(meio(4 + sortear() * 3.5), fim - z)
    const largura = meio(6 + sortear() * 2.5)
    saida.push({
      id: `predio_quadra_${saida.length}`,
      visual: 'predio',
      variante: VARIANTES_DA_QUADRA[Math.floor(sortear() * VARIANTES_DA_QUADRA.length)]!,
      x: FRENTE_DA_QUADRA - largura,
      z,
      largura,
      profundidade,
      altura: meio(6 + sortear() * 8),
      giro: 1,
    })
    z += profundidade + 0.4
  }
  return saida
}

// A normal aponta para a direita de quem sai do checkpoint: é o eixo da linha de cada corredor no
// trecho que começa ali.
function checkpoint(r: { x: number; z: number; largura: number; profundidade: number }, dirX: number, dirZ: number): Checkpoint {
  return { ...r, cx: r.x + r.largura / 2, cz: r.z + r.profundidade / 2, dirX, dirZ, normalX: 0 - dirZ, normalZ: dirX }
}

// Pista da corrida de patinetes: a volta no quarteirão, no sentido horário da tela (avenida para
// +x, rua da direita para +z, rua de baixo para −x, rua da esquerda para −z). Um portão em cada
// esquina (o cruzamento inteiro) e um no meio de cada rua; o 0 é a linha de chegada, logo depois
// da esquina da avenida com a rua da esquerda. A volta só conta passando por todos, em ordem.
const AV = { z: 11, profundidade: 6 }
export const PISTA: readonly Checkpoint[] = [
  checkpoint(LINHA_DE_CHEGADA, 1, 0),
  checkpoint({ x: 52, z: AV.z, largura: 2, profundidade: AV.profundidade }, 1, 0),
  checkpoint({ x: Q.direita.x, z: AV.z, largura: Q.direita.largura, profundidade: AV.profundidade }, 0, 1),
  checkpoint({ x: Q.direita.x, z: 30.5, largura: Q.direita.largura, profundidade: 2 }, 0, 1),
  checkpoint({ x: Q.direita.x, z: Q.baixo.z, largura: Q.direita.largura, profundidade: Q.baixo.profundidade }, -1, 0),
  checkpoint({ x: 51, z: Q.baixo.z, largura: 2, profundidade: Q.baixo.profundidade }, -1, 0),
  checkpoint({ x: Q.esquerda.x, z: Q.baixo.z, largura: Q.esquerda.largura, profundidade: Q.baixo.profundidade }, 0, -1),
  checkpoint({ x: Q.esquerda.x, z: 30.5, largura: Q.esquerda.largura, profundidade: 2 }, 0, -1),
  checkpoint({ x: Q.esquerda.x, z: AV.z, largura: Q.esquerda.largura, profundidade: AV.profundidade }, 1, 0),
]

// Grid de largada, logo depois da linha: três fileiras de quatro, a primeira na frente. Cabem 12;
// correm 11 (o jogador e 10 rivais). O jogador larga no meio do pelotão.
export const GRID: readonly { x: number; z: number }[] = [27, 25, 23].flatMap((x) => [12, 13.35, 14.65, 16].map((z) => ({ x, z })))
export const LUGAR_DO_JOGADOR_NO_GRID = 5

const RUA: Cena = {
  id: 'rua',
  largura: LARGURA_RUA,
  profundidade: PROFUNDIDADE_RUA,
  interior: false,
  piso: 'grama',
  decoracoes: [
    { visual: 'calcada', x: -ALEM_DA_BORDA, z: 8, largura: LARGURA_RUA + 2 * ALEM_DA_BORDA, profundidade: 3, nivel: 1 },
    { visual: 'asfalto', x: -ALEM_DA_BORDA, z: 11, largura: LARGURA_RUA + 2 * ALEM_DA_BORDA, profundidade: 6, nivel: 1 },
    { visual: 'calcada', x: -ALEM_DA_BORDA, z: 17, largura: LARGURA_RUA + 2 * ALEM_DA_BORDA, profundidade: 3, nivel: 1 },
    { visual: 'ciclofaixa', x: -ALEM_DA_BORDA, z: 17.1, largura: LARGURA_RUA + 2 * ALEM_DA_BORDA, profundidade: 1, nivel: 2 },
    { visual: 'piso-feirao', x: 56.5, z: 0, largura: 20.5, profundidade: 8, nivel: 1 },
    { visual: 'campo', ...CAMPO, nivel: 1 },
    ...tracejadoDoMeio(),
    ...FAIXAS_DE_PEDESTRE.flatMap((x) =>
      [11.4, 12.4, 13.4, 14.4, 15.4, 16.2].map((z) => ({ visual: 'faixa', x, z, largura: LARGURA_FAIXA_PEDESTRE, profundidade: 0.45, nivel: 2 })),
    ),
    // Praça: pedra clara com faixas de pedra escura, gramados nos cantos e o caminho da calçada.
    { visual: 'piso-praca', x: PRACA.x, z: PRACA.z - 1, largura: PRACA.largura, profundidade: PRACA.profundidade + 1, nivel: 1 },
    ...[25.4, 38.4].map((z) => ({ visual: 'pedra-escura', x: PRACA.x, z, largura: PRACA.largura, profundidade: 0.5, nivel: 2 })),
    { visual: 'pedra-escura', x: PRACA.x + 4.3, z: PRACA.z, largura: 0.5, profundidade: PRACA.profundidade, nivel: 2 },
    { visual: 'pedra-escura', x: PRACA.x + 17.2, z: PRACA.z, largura: 0.5, profundidade: PRACA.profundidade, nivel: 2 },
    { visual: 'gramado', x: PRACA.x, z: 36.6, largura: 6.4, profundidade: 6.4, nivel: 3 },
    { visual: 'gramado', x: PRACA.x + 15.6, z: PRACA.z, largura: 6.4, profundidade: 6.4, nivel: 3 },
    // Chão de concreto do vão livre do MASP.
    { visual: 'piso-masp', x: MASP.x, z: 0, largura: MASP.largura, profundidade: MASP.profundidade, nivel: 1 },
    ...ruasDoQuarteirao(),
  ],
  solidos: [
    { id: 'predio_residencial', visual: 'predio', variante: 'residencial', x: 0, z: 0, largura: 5.5, profundidade: 8, altura: 9 },
    { id: 'predio_pan', visual: 'predio', variante: 'pan', x: 6, z: 0, largura: 10.5, profundidade: 8, altura: 11 },
    { id: 'predio_banco', visual: 'predio', variante: 'banco', x: 17, z: 0, largura: 10, profundidade: 8, altura: 10 },
    { id: 'muro_beco', visual: 'muro', x: 27, z: 4.6, largura: 2, profundidade: 0.3, altura: 2.2 },
    { id: 'lixeira', visual: 'lixeira', x: 27.3, z: 6.6, largura: 1.2, profundidade: 1, altura: 1.1 },
    { id: 'predio_concessionaria', visual: 'predio', variante: 'concessionaria', x: 29, z: 0, largura: 14, profundidade: 8, altura: 6.5 },
    { id: 'predio_comercial', visual: 'predio', variante: 'comercial', x: 43.5, z: 0, largura: 11.5, profundidade: 8, altura: 12 },
    // MASP: pilares dos dois pórticos (na frente e no fundo de cada ponta) e o hall do fundo.
    ...[MASP.x, MASP.x + MASP.largura - MASP.pilar].flatMap((x, i) =>
      [0, MASP.profundidade - MASP.pilar].map((z, j) => ({
        id: `masp_pilar_${i * 2 + j}`,
        visual: 'pilar-masp',
        x,
        z,
        largura: MASP.pilar,
        profundidade: MASP.pilar,
        altura: 11.4,
      })),
    ),
    {
      id: 'masp_hall',
      visual: 'masp-hall',
      x: MASP.x + MASP.pilar,
      z: 0,
      largura: MASP.largura - 2 * MASP.pilar,
      profundidade: MASP.fundo,
      altura: 3.2,
    },
    // Torre de vidro depois do MASP, na ponta da rua.
    { id: 'predio_torre_2', visual: 'predio', variante: 'torre', x: 90.5, z: 0, largura: 13.5, profundidade: 8, altura: 16 },
    ...[3, 16.75, 28, 42, 52, 60, 72, 84, 96].map((x, i) => ({
      id: `poste_${i}`,
      visual: 'poste',
      x: x - 0.12,
      z: 10.4,
      largura: 0.24,
      profundidade: 0.24,
      altura: 4.5,
    })),
    ...[4, 20, 23, 39, 47, 57, 67, 74, 83, 99].map((x, i) => ({
      id: `arvore_${i}`,
      visual: 'arvore',
      x: x - 0.25,
      z: 18.3,
      largura: 0.5,
      profundidade: 0.5,
      altura: 4.6,
    })),
    ...gol('esquerdo'),
    ...gol('direito'),
    { id: 'banco_praca', visual: 'banco', x: 30, z: 18.6, largura: 2, profundidade: 0.6, altura: 0.8 },
    // Mobiliário da calçada: lixeiras ao lado dos postes e entre as árvores, bancos virados para a
    // avenida e estações de patinete (os patinetes estacionados são desenho; o sólido é a estação).
    ...[3.45, 41.15, 52.45, 72.45, 96.45].map((x, i) => ({
      id: `lixeira_calcada_${i}`,
      visual: 'lixeira',
      variante: 'rua',
      x,
      z: 10.2,
      largura: 0.5,
      profundidade: 0.5,
      altura: 0.95,
    })),
    ...[18.7, 36, 59.5, 79.5, 91.5].map((x, i) => ({
      id: `lixeira_canteiro_${i}`,
      visual: 'lixeira',
      variante: 'rua',
      x,
      z: 18.35,
      largura: 0.5,
      profundidade: 0.5,
      altura: 0.95,
    })),
    ...[9.5, 50.5, 62].map((x, i) => ({
      id: `banco_calcada_${i}`,
      visual: 'banco',
      x,
      z: 18.6,
      largura: 2,
      profundidade: 0.6,
      altura: 0.8,
      giro: 2,
    })),
    ...(
      [
        [13, 10.1],
        [25.5, 18.3],
        [76, 18.3],
      ] as const
    ).map(([x, z], i) => ({
      id: `estacao_patinetes_${i}`,
      visual: 'estacao-patinetes',
      x,
      z,
      largura: 3,
      profundidade: 0.9,
      altura: 1.2,
      // O A na estação começa a corrida de patinetes em volta do quarteirão.
      interacao: { tipo: 'corrida' as const },
    })),
    ...prediosDaQuadra(),
    // Feirão Mobiauto: carros de frente para a rua, tenda de vendas, bandeiras e o portal.
    ...(['vermelho', 'branco', 'azul', 'verde', 'amarelo'] as const).map((cor, i) => ({
      id: `feirao_carro_${i}`,
      visual: 'carro',
      variante: cor,
      x: 57.6 + i * 2.6,
      z: 1.8,
      largura: 1.8,
      profundidade: 4.2,
      altura: 1.5,
      giro: 3,
    })),
    // Parede do fundo do feirão, na borda do mapa: não fecha caminho nenhum. Os carros ficam um
    // metro à frente dela, para dar passagem até o quadro de entregas.
    { id: 'parede_feirao', visual: 'parede-feirao', x: 55, z: 0, largura: 22, profundidade: 0.3, altura: 3.2 },
    {
      id: 'quadro_entregas_feirao',
      visual: 'quadro-entregas',
      // Entre dois pilares da parede (de 4 em 4 m a partir de 55,15), para nada cobrir o letreiro.
      x: 63.95,
      z: 0.3,
      largura: 2.4,
      profundidade: 0.12,
      altura: 2.2,
      interacao: { tipo: 'quadro' },
    },
    { id: 'feirao_tenda', visual: 'tenda', variante: 'mobiauto', x: 71.4, z: 0.8, largura: 4, profundidade: 3.2, altura: 2.8 },
    ...[63.25, 69.45].map((x, i) => ({
      id: `feirao_portal_${i}`,
      visual: 'poste-portal',
      x,
      z: 7.35,
      largura: 0.3,
      profundidade: 0.3,
      altura: 4.4,
    })),
    ...[57.2, 59.6, 73.4, 75.8].map((x, i) => ({
      id: `feirao_bandeira_${i}`,
      visual: 'bandeira',
      variante: i % 2 === 0 ? 'azul' : 'branca',
      x,
      z: 7.3,
      largura: 0.2,
      profundidade: 0.2,
      altura: 3.2,
    })),
    // Praça da Baleia. A escultura é uma caixa só na colisão (não dá para passar por baixo do arco);
    // o desenho faz a baleia facetada arqueada, cabeça em −x e cauda erguida em +x.
    {
      id: 'baleia',
      visual: 'baleia',
      x: PRACA.x + 6.5,
      z: 30.5,
      largura: 9,
      profundidade: 3,
      altura: 5.5,
      interacao: { tipo: 'olhar', dialogo: 'baleia', linhas: 3 },
    },
    // Placa baixa de pedra com o nome da praça, de frente para a câmera, ao lado da entrada.
    { id: 'placa_praca', visual: 'placa-praca', x: PRACA.x + 4.5, z: 20.4, largura: 2.8, profundidade: 0.35, altura: 0.9 },
    ...(
      [
        [7.5, 27, 0],
        [12.5, 27, 0],
        [7.5, 36.4, 2],
        [12.5, 36.4, 2],
      ] as const
    ).map(([x, z, giro], i) => ({ id: `banco_baleia_${i}`, visual: 'banco', x: PRACA.x + x, z, largura: 2, profundidade: 0.6, altura: 0.8, giro })),
    ...(
      [
        [2.5, 39.5],
        [4.5, 41.5],
        [17.5, 22.5],
        [19.5, 24.5],
        [20.5, 40.5],
        [1.5, 23],
      ] as const
    ).map(([x, z], i) => ({ id: `arvore_praca_${i}`, visual: 'arvore', x: PRACA.x + x - 0.25, z: z - 0.25, largura: 0.5, profundidade: 0.5, altura: 4.6 })),
    ...(
      [
        [5.4, 26.9],
        [16, 36.6],
      ] as const
    ).map(([x, z], i) => ({ id: `lixeira_praca_${i}`, visual: 'lixeira', variante: 'rua', x: PRACA.x + x, z, largura: 0.5, profundidade: 0.5, altura: 0.95 })),
  ],
  suspensos: [
    {
      visual: 'masp-caixa',
      x: MASP.x + MASP.pilar,
      z: 0.3,
      largura: MASP.largura - 2 * MASP.pilar,
      profundidade: MASP.profundidade - 0.6,
      y: 5.2,
      altura: 5,
    },
    ...[MASP.x, MASP.x + MASP.largura - MASP.pilar].map((x) => ({
      visual: 'viga-masp',
      x,
      z: 0,
      largura: MASP.pilar,
      profundidade: MASP.profundidade,
      y: 10.2,
      altura: 1.2,
    })),
  ],
  letreiros: [
    { variante: 'rua', x: 3, z: 10.66, largura: 1.9, altura: 0.42, y: 3.2 },
    { variante: 'mobiauto', x: 66.5, z: 7.5, largura: 6, altura: 1.3, y: 3.1 },
  ],
  figurantes: [
    { quantidade: 4, area: { x: 0, z: 8.6, largura: LARGURA_RUA, profundidade: 2.3 }, visuais: VISUAIS_RUA },
    { quantidade: 3, area: { x: 0, z: 18.2, largura: LARGURA_RUA, profundidade: 1.8 }, visuais: VISUAIS_RUA },
    { quantidade: 1, area: { x: 31.6, z: 9.4, largura: 3.8, profundidade: 9.5 }, visuais: VISUAIS_RUA, travessia: 'z' },
    { quantidade: 4, area: { x: 56.8, z: 0.4, largura: 19.8, profundidade: 7.4 }, visuais: VISUAIS_RUA },
    { quantidade: 3, area: { x: 0, z: 17.2, largura: LARGURA_RUA, profundidade: 0.8 }, visuais: VISUAIS_RUA, veiculo: 'patinete' },
    { quantidade: 1, area: { x: 67.6, z: 9.4, largura: 3.8, profundidade: 9.5 }, visuais: VISUAIS_RUA, travessia: 'z' },
    { quantidade: 3, area: { x: PRACA.x + 0.3, z: PRACA.z + 0.3, largura: PRACA.largura - 0.6, profundidade: PRACA.profundidade - 0.6 }, visuais: VISUAIS_RUA },
    // Travessias do quarteirão: uma faixa em cada rua lateral e duas na rua de baixo.
    ...[Q.esquerda, Q.direita].map((r) => ({
      quantidade: 1,
      area: { x: r.x - Q.calcada + 0.1, z: FAIXA_DE_PEDESTRE_LATERAL + 0.1, largura: r.largura + 2 * Q.calcada - 0.2, profundidade: LARGURA_FAIXA_PEDESTRE - 0.2 },
      visuais: VISUAIS_RUA,
      travessia: 'x' as const,
    })),
    ...FAIXAS_DE_PEDESTRE_BAIXO.map((x) => ({
      quantidade: 1,
      area: { x: x + 0.1, z: Q.baixo.z - Q.calcada + 0.1, largura: LARGURA_FAIXA_PEDESTRE - 0.2, profundidade: Q.baixo.profundidade + 2 * Q.calcada - 0.2 },
      visuais: VISUAIS_RUA,
      travessia: 'z' as const,
    })),
  ],
  portas: [
    {
      id: 'porta_pan',
      visual: 'porta-pan',
      x: 10.65,
      z: 8,
      largura: 1.2,
      profundidade: 0.6,
      destino: { cena: 'agencia_pan', x: 7, z: 8.9, dirX: 0, dirZ: -1 },
    },
    {
      id: 'porta_banco',
      visual: 'porta-banco',
      x: 21.4,
      z: 8,
      largura: 1.2,
      profundidade: 0.6,
      destino: { cena: 'agencia', x: 7, z: 8.9, dirX: 0, dirZ: -1 },
    },
    {
      id: 'porta_concessionaria',
      visual: 'porta-concessionaria',
      x: 35.2,
      z: 8,
      largura: 1.6,
      profundidade: 0.6,
      destino: { cena: 'concessionaria', x: 9, z: 10.9, dirX: 0, dirZ: -1 },
    },
  ],
  npcs: [
    { id: 'pedestre', visual: 'pedestre', x: 30.5, z: 9.6, dirX: 0, dirZ: 1, dialogo: 'pedestre', linhas: 3 },
    { id: 'vendedor_feirao', visual: 'vendedor', x: 73.4, z: 4.6, dirX: 0, dirZ: 1, dialogo: 'vendedor_feirao', linhas: 3 },
  ],
}

// Agência do BTG Pactual: recepção à esquerda, mesa do gerente à direita e, no fundo, a porta
// para o escritório interno.
const AGENCIA: Cena = {
  id: 'agencia',
  largura: 14,
  profundidade: 10,
  interior: true,
  piso: 'piso-agencia',
  placaParede: { variante: 'banco', x: 3.2 },
  decoracoes: [
    { visual: 'tapete', x: 5.6, z: 5.5, largura: 2.8, profundidade: 3.6, nivel: 1 },
    { visual: 'tapete-gerente', x: 9, z: 0.8, largura: 4.8, profundidade: 4.6, nivel: 1 },
  ],
  solidos: [
    { id: 'balcao_recepcao', visual: 'balcao', x: 1, z: 3.6, largura: 3.4, profundidade: 0.5, altura: 1.1 },
    {
      id: 'totem',
      visual: 'totem',
      x: 4.6,
      z: 4.5,
      largura: 0.5,
      profundidade: 0.4,
      altura: 1.5,
      interacao: { tipo: 'olhar', dialogo: 'totem', linhas: 1 },
    },
    { id: 'sofa_espera', visual: 'sofa', x: 1, z: 7, largura: 2.4, profundidade: 0.9, altura: 0.8 },
    { id: 'mesinha_espera', visual: 'mesinha', x: 1.5, z: 8.3, largura: 1.4, profundidade: 0.6, altura: 0.45 },
    { id: 'mesa_gerente', visual: 'mesa', variante: 'computador', x: 10, z: 2, largura: 2.2, profundidade: 1.1, altura: 0.75 },
    { id: 'cadeira_gerente', visual: 'cadeira', x: 10.8, z: 1.2, largura: 0.6, profundidade: 0.6, altura: 0.9 },
    { id: 'cadeira_cliente_1', visual: 'cadeira', x: 10, z: 3.4, largura: 0.6, profundidade: 0.6, altura: 0.9, giro: 2 },
    { id: 'cadeira_cliente_2', visual: 'cadeira', x: 11.6, z: 3.4, largura: 0.6, profundidade: 0.6, altura: 0.9, giro: 2 },
    { id: 'planta_agencia_1', visual: 'planta', x: 0.3, z: 0.3, largura: 0.7, profundidade: 0.7, altura: 1.3 },
    { id: 'planta_agencia_2', visual: 'planta', x: 13, z: 8.9, largura: 0.7, profundidade: 0.7, altura: 1.3 },
    { id: 'planta_agencia_3', visual: 'planta', x: 8.2, z: 0.3, largura: 0.7, profundidade: 0.7, altura: 1.3 },
  ],
  portas: [
    {
      id: 'saida_agencia',
      visual: 'saida',
      x: 6.4,
      z: 9.4,
      largura: 1.2,
      profundidade: 0.6,
      destino: { cena: 'rua', x: 22, z: 9, dirX: 0, dirZ: 1 },
    },
    {
      id: 'porta_escritorio_interno',
      visual: 'porta-interna',
      x: 6,
      z: 0,
      largura: 1.4,
      profundidade: 0.6,
      destino: { cena: 'escritorio', x: 10, z: 10.9, dirX: 0, dirZ: -1 },
    },
  ],
  npcs: [
    { id: 'recepcionista', visual: 'recepcionista', x: 2.7, z: 3.15, dirX: 0, dirZ: 1, dialogo: 'recepcionista', linhas: 3 },
    { id: 'gerente', visual: 'gerente', x: 12.9, z: 2.6, dirX: -1, dirZ: 1, dialogo: 'gerente', linhas: 4 },
  ],
  figurantes: [{ quantidade: 3, area: { x: 0.4, z: 4.4, largura: 13.2, profundidade: 5.2 }, visuais: VISUAIS_CLIENTES }],
}

// Escritório interno: baias com computador à esquerda, divisória de vidro e a área dos
// designers à direita (mesas com monitor grande e mesa digitalizadora, moodboard na parede).
const ESCRITORIO: Cena = {
  id: 'escritorio',
  largura: 20,
  profundidade: 12,
  interior: true,
  piso: 'piso-escritorio',
  decoracoes: [{ visual: 'piso-designers', x: 11.2, z: 0, largura: 8.8, profundidade: 9.4, nivel: 1 }],
  solidos: [
    ...[1, 4.5, 8]
      .flatMap((x) => [1.2, 4.4, 7.6].map((z) => [x, z] as const))
      .filter(([x, z]) => !(x === 8 && z === 7.6))
      .flatMap(([x, z], i) => [
        { id: `baia_${i}`, visual: 'mesa', variante: 'computador', x, z, largura: 2, profundidade: 1, altura: 0.75 },
        { id: `cadeira_baia_${i}`, visual: 'cadeira', x: x + 0.7, z: z + 1.2, largura: 0.6, profundidade: 0.6, altura: 0.9, giro: 2 },
      ]),
    {
      id: 'quadro_entregas_btg',
      visual: 'quadro-entregas',
      x: 4.6,
      z: 0,
      largura: 2,
      profundidade: 0.12,
      altura: 2.2,
      interacao: { tipo: 'quadro' },
    },
    { id: 'divisoria', visual: 'divisoria', x: 10.8, z: 2, largura: 0.2, profundidade: 4.2, altura: 1.5 },
    {
      id: 'moodboard',
      visual: 'moodboard',
      x: 12.6,
      z: 0,
      largura: 6,
      profundidade: 0.25,
      altura: 2.4,
      interacao: { tipo: 'olhar', dialogo: 'moodboard', linhas: 2 },
    },
    ...(
      [
        [12.4, 2.4],
        [16, 2.4],
        [12.4, 5.8],
        [16, 5.8],
      ] as const
    ).flatMap(([x, z], i) => [
      { id: `mesa_designer_${i}`, visual: 'mesa', variante: 'designer', x, z, largura: 2.2, profundidade: 1.1, altura: 0.75 },
      { id: `cadeira_designer_${i}`, visual: 'cadeira', x: x + 0.8, z: z + 1.3, largura: 0.6, profundidade: 0.6, altura: 0.9, giro: 2 },
    ]),
    { id: 'pufe_1', visual: 'pufe', x: 18.3, z: 7.6, largura: 0.8, profundidade: 0.8, altura: 0.5 },
    { id: 'pufe_2', visual: 'pufe', variante: 'b', x: 17.4, z: 8.4, largura: 0.8, profundidade: 0.8, altura: 0.5 },
    {
      id: 'bebedouro',
      visual: 'bebedouro',
      x: 0.1,
      z: 10.6,
      largura: 0.6,
      profundidade: 0.6,
      altura: 1.3,
      giro: 1,
      interacao: { tipo: 'olhar', dialogo: 'bebedouro', linhas: 1 },
    },
    { id: 'planta_escritorio_1', visual: 'planta', x: 19.1, z: 0.4, largura: 0.7, profundidade: 0.7, altura: 1.3 },
    { id: 'planta_escritorio_2', visual: 'planta', x: 19.1, z: 10.9, largura: 0.7, profundidade: 0.7, altura: 1.3 },
  ],
  portas: [
    {
      id: 'saida_escritorio',
      visual: 'saida',
      x: 9.4,
      z: 11.4,
      largura: 1.2,
      profundidade: 0.6,
      destino: { cena: 'agencia', x: 6.7, z: 1.1, dirX: 0, dirZ: 1 },
    },
  ],
  npcs: [
    { id: 'analista', visual: 'analista', x: 7.4, z: 3.4, dirX: 0, dirZ: 1, dialogo: 'analista', linhas: 2 },
    { id: 'designer', visual: 'designer', x: 19.2, z: 3.4, dirX: -1, dirZ: 0, dialogo: 'designer', linhas: 3 },
  ],
  figurantes: [
    { quantidade: 2, area: { x: 0, z: 0, largura: 10.6, profundidade: 12 }, visuais: VISUAIS_ESCRITORIO },
    { quantidade: 2, area: { x: 11.2, z: 0.4, largura: 8.8, profundidade: 11.6 }, visuais: VISUAIS_ESCRITORIO },
  ],
}

// Agência do Banco PAN: recepção à esquerda, caixas eletrônicos na parede, a mesa de atendimento
// no meio e, no fundo à direita, a porta para o escritório.
const AGENCIA_PAN: Cena = {
  id: 'agencia_pan',
  largura: 14,
  profundidade: 10,
  interior: true,
  piso: 'piso-agencia-pan',
  placaParede: { variante: 'pan', x: 3.4 },
  decoracoes: [
    { visual: 'tapete-pan', x: 5.6, z: 5.4, largura: 2.8, profundidade: 3.4, nivel: 1 },
    { visual: 'tapete-pan', x: 5.8, z: 1, largura: 3, profundidade: 3.4, nivel: 1 },
  ],
  solidos: [
    { id: 'balcao_recepcao_pan', visual: 'balcao', variante: 'pan', x: 0.8, z: 3.2, largura: 3.6, profundidade: 0.5, altura: 1.1 },
    {
      id: 'totem_pan',
      visual: 'totem',
      variante: 'pan',
      x: 4.9,
      z: 4.1,
      largura: 0.5,
      profundidade: 0.4,
      altura: 1.5,
      interacao: { tipo: 'olhar', dialogo: 'totem_pan', linhas: 1 },
    },
    {
      id: 'caixa_eletronico_1',
      visual: 'caixa-eletronico',
      x: 0,
      z: 5.2,
      largura: 0.7,
      profundidade: 0.8,
      altura: 1.7,
      giro: 1,
      interacao: { tipo: 'olhar', dialogo: 'caixa_eletronico', linhas: 2 },
    },
    { id: 'caixa_eletronico_2', visual: 'caixa-eletronico', x: 0, z: 6.4, largura: 0.7, profundidade: 0.8, altura: 1.7, giro: 1 },
    { id: 'mesa_atendimento_pan', visual: 'mesa', variante: 'atendimento', x: 6.2, z: 2.2, largura: 2, profundidade: 1, altura: 0.75 },
    { id: 'cadeira_atendimento_1', visual: 'cadeira', variante: 'pan', x: 6.4, z: 3.6, largura: 0.6, profundidade: 0.6, altura: 0.9, giro: 2 },
    { id: 'cadeira_atendimento_2', visual: 'cadeira', variante: 'pan', x: 7.4, z: 3.6, largura: 0.6, profundidade: 0.6, altura: 0.9, giro: 2 },
    { id: 'sofa_espera_pan', visual: 'sofa', variante: 'pan', x: 10.8, z: 7.6, largura: 2.4, profundidade: 0.9, altura: 0.8 },
    { id: 'mesinha_pan', visual: 'mesinha', x: 11.3, z: 6.4, largura: 1.4, profundidade: 0.6, altura: 0.45 },
    { id: 'planta_pan_1', visual: 'planta', x: 0.3, z: 0.3, largura: 0.7, profundidade: 0.7, altura: 1.3 },
    { id: 'planta_pan_2', visual: 'planta', x: 13, z: 0.3, largura: 0.7, profundidade: 0.7, altura: 1.3 },
    { id: 'planta_pan_3', visual: 'planta', x: 13, z: 8.9, largura: 0.7, profundidade: 0.7, altura: 1.3 },
  ],
  portas: [
    {
      id: 'saida_agencia_pan',
      visual: 'saida',
      x: 6.4,
      z: 9.4,
      largura: 1.2,
      profundidade: 0.6,
      destino: { cena: 'rua', x: 11.25, z: 9, dirX: 0, dirZ: 1 },
    },
    {
      id: 'porta_escritorio_pan',
      visual: 'porta-interna',
      x: 9.6,
      z: 0,
      largura: 1.4,
      profundidade: 0.6,
      destino: { cena: 'escritorio_pan', x: 11, z: 12.9, dirX: 0, dirZ: -1 },
    },
  ],
  npcs: [
    { id: 'recepcionista_pan', visual: 'recepcionista_pan', x: 2.6, z: 2.7, dirX: 0, dirZ: 1, dialogo: 'recepcionista_pan', linhas: 3 },
    { id: 'atendente_pan', visual: 'atendente_pan', x: 7.2, z: 1.6, dirX: 0, dirZ: 1, dialogo: 'atendente_pan', linhas: 3 },
  ],
  figurantes: [{ quantidade: 3, area: { x: 0.8, z: 4.4, largura: 12.8, profundidade: 5.2 }, visuais: VISUAIS_CLIENTES }],
}

// A bancada da primeira fileira, à esquerda (a da rosquinha vinho em cima): revistar ali acha a
// caneta de Mounjaro, e não cartão (`cartoes.ts` a tira dos esconderijos).
export const MESA_DA_CANETA = { cena: 'escritorio_pan', id: 'bancada_pan_0' } as const satisfies { cena: IdCena; id: string }

// Escritório do Banco PAN, no espírito da foto de referência: open office com fileiras longas de
// mesas brancas (dois monitores por lugar, cadeiras de malha), carpete escuro, janelões com vista
// de prédios no fundo, parede azul na lateral e a sala de reunião de vidro adesivado à esquerda.
// As cadeiras fazem parte da bancada: o retângulo da bancada já inclui o lugar delas.
const ESCRITORIO_PAN: Cena = {
  id: 'escritorio_pan',
  largura: 22,
  profundidade: 14,
  interior: true,
  piso: 'carpete-pan',
  decoracoes: [{ visual: 'piso-reuniao', x: 0, z: 0, largura: 4.4, profundidade: 4.2, nivel: 1 }],
  solidos: [
    // Sala de reunião: vidro na frente (com o vão da porta) e no lado direito.
    { id: 'vidro_reuniao_1', visual: 'vidro-adesivado', x: 0, z: 4.2, largura: 2.6, profundidade: 0.15, altura: 2.6 },
    { id: 'vidro_reuniao_2', visual: 'vidro-adesivado', x: 3.8, z: 4.2, largura: 0.75, profundidade: 0.15, altura: 2.6 },
    { id: 'vidro_reuniao_3', visual: 'vidro-adesivado', x: 4.4, z: 0, largura: 0.15, profundidade: 4.2, altura: 2.6 },
    { id: 'mesa_reuniao', visual: 'mesa', variante: 'reuniao', x: 0.8, z: 1.2, largura: 2.6, profundidade: 1.2, altura: 0.75 },
    {
      id: 'tv_reuniao',
      visual: 'tv',
      x: 1.2,
      z: 0,
      largura: 1.8,
      profundidade: 0.15,
      altura: 1.9,
      interacao: { tipo: 'olhar', dialogo: 'tv_reuniao', linhas: 2 },
    },
    ...[1.4, 5.2, 9].flatMap((z, fileira) =>
      [6, 13].map((x, lado) => ({
        id: `bancada_pan_${fileira * 2 + lado}`,
        visual: 'bancada',
        ...(`bancada_pan_${fileira * 2 + lado}` === MESA_DA_CANETA.id ? { variante: 'rosquinha' } : {}),
        x,
        z,
        largura: 5.4,
        profundidade: 2.2,
        altura: 0.75,
      })),
    ),
    {
      id: 'cafe_pan',
      visual: 'cafe',
      x: 21.2,
      z: 4.4,
      largura: 0.8,
      profundidade: 2.2,
      altura: 1,
      giro: 3,
      interacao: { tipo: 'olhar', dialogo: 'cafe_pan', linhas: 1 },
    },
    // Quadro de entregas na parede azul: a do fundo é toda janelão.
    {
      id: 'quadro_entregas_pan',
      visual: 'quadro-entregas',
      x: 0,
      z: 5.6,
      largura: 0.12,
      profundidade: 2,
      altura: 2.2,
      giro: 1,
      interacao: { tipo: 'quadro' },
    },
    { id: 'armario_pan', visual: 'armario', x: 0, z: 8.4, largura: 0.6, profundidade: 1.6, altura: 1.4, giro: 1 },
    { id: 'planta_escritorio_pan_1', visual: 'planta', x: 21.1, z: 0.3, largura: 0.7, profundidade: 0.7, altura: 1.3 },
    { id: 'planta_escritorio_pan_2', visual: 'planta', x: 21.1, z: 12.9, largura: 0.7, profundidade: 0.7, altura: 1.3 },
    { id: 'planta_escritorio_pan_3', visual: 'planta', x: 0.2, z: 12.9, largura: 0.7, profundidade: 0.7, altura: 1.3 },
  ],
  portas: [
    {
      id: 'saida_escritorio_pan',
      visual: 'saida',
      x: 10.4,
      z: 13.4,
      largura: 1.2,
      profundidade: 0.6,
      destino: { cena: 'agencia_pan', x: 10.3, z: 1.1, dirX: 0, dirZ: 1 },
    },
  ],
  npcs: [
    { id: 'coordenadora_pan', visual: 'coordenadora_pan', x: 1.6, z: 3.05, dirX: 1, dirZ: 0, dialogo: 'coordenadora_pan', linhas: 3 },
    { id: 'dev_pan', visual: 'dev_pan', x: 19.1, z: 2.5, dirX: -1, dirZ: 0, dialogo: 'dev_pan', linhas: 3 },
  ],
  figurantes: [{ quantidade: 4, area: { x: 5, z: 0.2, largura: 15.8, profundidade: 13.6 }, visuais: VISUAIS_ESCRITORIO_PAN }],
}

const CONCESSIONARIA: Cena = {
  id: 'concessionaria',
  largura: 18,
  profundidade: 12,
  interior: true,
  piso: 'piso-concessionaria',
  decoracoes: [
    { visual: 'plataforma', x: 1, z: 1.2, largura: 5, profundidade: 3.4, nivel: 1 },
    { visual: 'plataforma', x: 6.5, z: 1.2, largura: 5, profundidade: 3.4, nivel: 1 },
    { visual: 'plataforma', x: 12, z: 1.2, largura: 5, profundidade: 3.4, nivel: 1 },
    { visual: 'tapete', x: 0.8, z: 7.6, largura: 3, profundidade: 3, nivel: 1 },
  ],
  solidos: [
    ...(
      [
        ['vermelho', 1.4],
        ['azul', 6.9],
        ['amarelo', 12.4],
      ] as const
    ).map(([cor, x]) => ({
      id: `carro_${cor}`,
      visual: 'carro',
      variante: cor,
      x,
      z: 2,
      largura: 4.2,
      profundidade: 1.8,
      altura: 1.5,
      interacao: { tipo: 'olhar' as const, dialogo: `carro_${cor}`, linhas: 2 },
    })),
    {
      id: 'quadro_entregas_loja',
      visual: 'quadro-entregas',
      x: 8.6,
      z: 0,
      largura: 2,
      profundidade: 0.12,
      altura: 2.2,
      interacao: { tipo: 'quadro' },
    },
    { id: 'mesa_vendas', visual: 'mesa', variante: 'vendas', x: 13.5, z: 7.5, largura: 2, profundidade: 1, altura: 0.75 },
    { id: 'cadeira_vendas', visual: 'cadeira', x: 14.2, z: 6.8, largura: 0.6, profundidade: 0.6, altura: 0.9 },
    { id: 'sofa_espera', visual: 'sofa', x: 1, z: 8, largura: 2, profundidade: 0.9, altura: 0.8 },
    { id: 'mesinha', visual: 'mesinha', x: 1.3, z: 9.3, largura: 1.4, profundidade: 0.7, altura: 0.45 },
    { id: 'planta_loja_1', visual: 'planta', x: 0.3, z: 10.6, largura: 0.7, profundidade: 0.7, altura: 1.3 },
    { id: 'planta_loja_2', visual: 'planta', x: 17, z: 10.6, largura: 0.7, profundidade: 0.7, altura: 1.3 },
  ],
  portas: [
    {
      id: 'saida_concessionaria',
      visual: 'saida',
      x: 8.2,
      z: 11.4,
      largura: 1.6,
      profundidade: 0.6,
      destino: { cena: 'rua', x: 36, z: 9, dirX: 0, dirZ: 1 },
    },
  ],
  npcs: [{ id: 'vendedor', visual: 'vendedor', x: 12.6, z: 8, dirX: 0, dirZ: 1, dialogo: 'vendedor', linhas: 3 }],
  figurantes: [{ quantidade: 3, area: { x: 0.4, z: 4.2, largura: 17.2, profundidade: 7.4 }, visuais: VISUAIS_CLIENTES }],
}

export const CENAS: Record<IdCena, Cena> = {
  rua: RUA,
  agencia: AGENCIA,
  escritorio: ESCRITORIO,
  agencia_pan: AGENCIA_PAN,
  escritorio_pan: ESCRITORIO_PAN,
  concessionaria: CONCESSIONARIA,
}

export const CENA_INICIAL: IdCena = 'rua'
export const POSICAO_INICIAL = { x: 22, z: 10.2, dirX: 0, dirZ: 1 }
