// Todas as cores do mundo 3D num lugar só. Arte do ChatGPT que chegar substitui a textura, não a
// cor: a cor continua valendo como tom base enquanto a imagem carrega ou se ela faltar.

export const COR_CEU = '#9fd3f0'
export const COR_NEBLINA = '#cfe8f5'

export const LUZ = {
  ceu: '#ffffff',
  chao: '#8a8070',
  intensidadeAmbiente: 1.6,
  sol: '#fff2dc',
  intensidadeSol: 1.9,
}

// Chão e faixas (`piso` e `decoracoes[].visual` das cenas).
export const COR_PISO: Record<string, string> = {
  grama: '#79b85a',
  calcada: '#c9c4b8',
  asfalto: '#4a4f57',
  faixa: '#f2f0e6',
  'piso-agencia': '#e9e6df',
  'piso-escritorio': '#cfd6de',
  ciclofaixa: '#b9473c',
  'piso-feirao': '#8e949c',
  'piso-designers': '#f3d9a6',
  'tapete-gerente': '#1d3c6e',
  'piso-concessionaria': '#e6e8ec',
  tapete: '#7b5ea7',
  plataforma: '#b9c0cc',
  saida: '#3f8f4f',
  // Banco PAN: piso claro na agência; no escritório, carpete cinza-escuro e madeira na sala de reunião.
  'piso-agencia-pan': '#eef3f6',
  'tapete-pan': '#00a3e0',
  'carpete-pan': '#565b63',
  'piso-reuniao': '#b88a5a',
  campo: '#5fa64a',
  // Praça da Baleia: pedra clara com faixas de pedra escura e gramados com meio-fio.
  'piso-praca': '#d9d4ca',
  'piso-masp': '#b7b4ad',
  'pedra-escura': '#6f7378',
  gramado: '#5f9e45',
  // Quadrados pretos da linha de chegada da corrida de patinetes, sobre a faixa branca.
  xadrez: '#1d2126',
}

// Campo de futebol: listras mais claras no gramado e as linhas; gol com trave branca e rede.
export const COR_CAMPO = { listra: '#6cb556', linha: '#f4f4f0' }
export const COR_GOL = { trave: '#f7f7f7', rede: '#ffffff', opacidadeRede: 0.35 }
export const COR_BOLA = { couro: '#fafafa', gomo: '#1f2a37', sombra: '#000000' }

// Prédios da rua (`variante` do visual `predio`): parede, janela, detalhe e cor da placa.
export const COR_PREDIO: Record<string, { parede: string; janela: string; detalhe: string; placa: string; textoPlaca: string }> = {
  residencial: { parede: '#e7b58a', janela: '#6e95b5', detalhe: '#a8643c', placa: '#a8643c', textoPlaca: '#ffffff' },
  // BTG Pactual: azul-marinho com vidro. Cores provisórias até o logo oficial entrar pelo slot.
  banco: { parede: '#e8ecf2', janela: '#2c4f7c', detalhe: '#0b2341', placa: '#0b2341', textoPlaca: '#ffffff' },
  // Banco PAN: branco com vidro azul e o ciano da marca. Provisório até o logo oficial entrar pelo slot.
  pan: { parede: '#dceff8', janela: '#1673b3', detalhe: '#00a3e0', placa: '#00a3e0', textoPlaca: '#ffffff' },
  // Letreiro "Entregas 2026" acima dos quadros de aviso.
  entregas: { parede: '#ffffff', janela: '#ffffff', detalhe: '#f76b15', placa: '#f76b15', textoPlaca: '#ffffff' },
  mobiauto: { parede: '#ffffff', janela: '#7ec3e6', detalhe: '#1450c8', placa: '#1450c8', textoPlaca: '#ffffff' },
  rua: { parede: '#ffffff', janela: '#ffffff', detalhe: '#1b4f9c', placa: '#1b4f9c', textoPlaca: '#ffffff' },
  concessionaria: { parede: '#f2f2f2', janela: '#7ec3e6', detalhe: '#d6402f', placa: '#d6402f', textoPlaca: '#ffffff' },
  comercial: { parede: '#c7a7c9', janela: '#5d6c8f', detalhe: '#6b4a72', placa: '#6b4a72', textoPlaca: '#ffffff' },
  // Torres de vidro depois do feirão, como as da foto da Baleia.
  torre: { parede: '#9cc3dc', janela: '#2d5f86', detalhe: '#e9eef2', placa: '#2d5f86', textoPlaca: '#ffffff' },
  // Prédios da quadra atrás da rua da esquerda (os da corrida de patinetes).
  tijolo: { parede: '#b5634b', janela: '#4f6f8f', detalhe: '#7d3a2a', placa: '#7d3a2a', textoPlaca: '#ffffff' },
  concreto: { parede: '#b9b6ae', janela: '#3f5873', detalhe: '#77736b', placa: '#77736b', textoPlaca: '#ffffff' },
  // Placa de pedra da Praça da Baleia.
  praca: { parede: '#8e8a84', janela: '#ffffff', detalhe: '#5c5953', placa: '#3d4146', textoPlaca: '#f4f1ea' },
}

export const COR_TELHADO = '#5b5f66'

export const COR_CARRO: Record<string, string> = {
  vermelho: '#d63c35',
  azul: '#2f6fd6',
  amarelo: '#f2b81d',
  verde: '#3f9a63',
  branco: '#eef0f2',
  cinza: '#8d939b',
}

export const COR_OBJETO = {
  lona: '#f4f6fb',
  lonaFaixa: '#1450c8',
  patinete: '#2b2f36',
  patineteDetalhe: '#3ddc84',
  vidro: '#bfe3f5',
  pneu: '#22252a',
  roda: '#b9bec6',
  farol: '#fff6c2',
  madeira: '#a0703f',
  madeiraClara: '#c99a62',
  metal: '#8c939c',
  metalEscuro: '#4b5058',
  tela: '#1c2430',
  telaLigada: '#58b3e8',
  folha: '#4f9a45',
  folhaClara: '#6cb85a',
  tronco: '#7a5234',
  vaso: '#c0643c',
  estofado: '#5a7fb0',
  estofadoEscuro: '#3f5f8c',
  balcao: '#efe6d6',
  balcaoTampo: '#6b4a32',
  agua: '#7fc8f0',
  lixeira: '#3f7f4f',
  // Papeleira laranja das calçadas de São Paulo, num poste fino.
  lixeiraRua: '#f07f1f',
  // Estação de patinetes: base escura com a faixa verde dos patinetes.
  estacaoPatinetes: '#2b2f36',
  luzFreio: '#ff2b2b',
  lanterna: '#8a1f1f',
  pedraPlaca: '#8e8a84',
  muro: '#b3a89a',
  parede: '#efe7da',
  rodape: '#8a7d6b',
  porta: '#6b4a32',
  portaVidro: '#9fd0ea',
  lampada: '#fff2b0',
  marinho: '#0b2341',
  dourado: '#c9a227',
  vidroDivisoria: '#cfe6f2',
  cortica: '#c9a26b',
  pufe: '#e0603a',
  pufe2: '#3fa7a0',
  mesaDigital: '#2b2f36',
  postIts: '#ffd84d',
  // Banco PAN.
  ciano: '#00a3e0',
  azulPan: '#0a3d73',
  mesaBranca: '#f4f5f7',
  malha: '#e4e6ea',
  vidroAdesivado: '#eef2f5',
  ceuJanela: '#bcd9ee',
  predioJanela: '#7f93a8',
  predioJanelaEscuro: '#5d7086',
  // Rosquinha da mesa da caneta: massa dourada, cobertura vinho e granulado.
  rosquinhaMassa: '#d9a05b',
  rosquinhaCobertura: '#7b1e3a',
  rosquinhaGranulado: ['#f7f1e3', '#f2b81d', '#ff8fb1'],
}

// Caneta de Mounjaro (injetor de dose única): corpo cinza-claro, tampa e base mais escuras, a
// janelinha do remédio e o botão roxo. Vale para o modelo 3D e o desenho do aviso no HUD.
export const COR_CANETA = {
  corpo: '#e8ebef',
  sombra: '#b8bfc8',
  tampa: '#8e97a3',
  janela: '#9fd8e8',
  botao: '#7a4fb3',
  faixa: '#7a4fb3',
  contorno: '#4a5260',
  brilho: '#ffffff',
}

// Baleia da praça: aço inox facetado, em dois tons para as facetas lerem de longe.
export const COR_BALEIA = {
  aco: '#e3e8ee',
  acoSombra: '#b9c2cc',
  ventre: '#9aa4ae',
  // Gorro de Papai Noel no alto da cabeça.
  gorro: '#d1262c',
  gorroBarra: '#f7f7f4',
}

// MASP: pórticos de concreto pintado de vermelho, caixa de vidro azul com caixilhos escuros e lajes de
// concreto aparente.
export const COR_MASP = {
  vermelho: '#d6262e',
  vidro: '#2f6f93',
  caixilho: '#1d3b4d',
  concreto: '#8f8c86',
  concretoClaro: '#a9a69f',
  hall: '#3f5866',
}

// Quadro de avisos "Entregas 2026": moldura, cortiça e os papéis presos nela.
export const COR_QUADRO = {
  moldura: '#3b2a1e',
  fundo: '#d9b98a',
  papeis: ['#ffffff', '#ffd84d', '#7fd1f0', '#f7a8c4', '#b7e4a1'],
  alfinete: '#e5484d',
}

// Parede do fundo do feirão Mobiauto: painel branco com as faixas azuis da marca.
export const COR_PAREDE_FEIRAO = { painel: '#f4f6fb', faixa: '#1450c8', base: '#8e949c' }

// Balões de festa (o motor sorteia o índice: CORES_BALAO precisa bater com o tamanho da lista) e
// o confete que cai ao fechar a modal das entregas.
export const COR_BALOES = ['#e5484d', '#f2b81d', '#2f6fd6', '#3f9a63', '#9b6bd6', '#f76b15']
export const COR_FIO_BALAO = '#f4f4f4'
export const COR_CONFETE = ['#e5484d', '#f2b81d', '#2f6fd6', '#3f9a63', '#9b6bd6', '#f76b15', '#00a3e0', '#ffffff']

// Paredes do interior (fundo em z = 0 e lado em x = 0) por cena; a que não está aqui usa `parede`.
export const COR_PAREDE_INTERIOR: Record<string, { fundo: string; lado: string }> = {
  concessionaria: { fundo: '#f5f6f8', lado: '#f5f6f8' },
  agencia_pan: { fundo: '#f7f9fb', lado: '#00a3e0' },
  // A parede azul da foto de referência fica na lateral que a câmera vê.
  escritorio_pan: { fundo: '#f4f5f7', lado: '#1f7fd1' },
}

// Personagens (`visual` dos NPCs e o jogador). Trocar roupa ou pele é trocar aqui.
export interface Aparencia {
  pele: string
  cabelo: string
  camisa: string
  calca: string
  sapato: string
  // Detalhe de uniforme (gravata, crachá): null para nenhum.
  detalhe: string | null
  // Camiseta de manga curta com tatuagens nos braços: a cor da tinta. Sem ela, manga comprida.
  tatuagem?: string
  // Só uma tatuagem pequena no braço direito, em vez dos dois braços desenhados.
  tatuagemPequena?: boolean
  // Detalhes do elenco jogável (todos opcionais). Careca: sem as caixas de cabelo e nuca.
  careca?: boolean
  barba?: string
  // Barba por fazer: rente ao rosto, mais curta, sem o volume da barba cheia.
  barbaRala?: boolean
  // Cor da armação.
  oculos?: string
  // Estampa no peito da camiseta: texto da marca (arte, não copy) e a cor.
  estampa?: { texto: string; cor: string }
  // Estampa gráfica no peito, sem texto: faixa de setas, moldura e chamas em blocos.
  estampaChamas?: { chama: string; moldura: string }
  // Sola do tênis.
  solado?: string
  // Relógio no pulso esquerdo.
  relogio?: string
  // Cabelo médio, até o ombro (mechas: cor das mechas; null para sem mechas). Troca a nuca curta.
  cabeloOmbro?: { mechas: string | null }
  // Regata: sem manga (braço todo de pele) e com os ombros de fora.
  regata?: boolean
  // Babado de renda no decote, na frente e na barra da blusa: a cor da renda.
  babado?: string
  // Brincos pequenos.
  brincos?: string
  // Cabelo longo e liso, caindo na frente dos ombros até o peito: `cabelo` é a raiz (a calota) e
  // `pontas` o comprimento; `risca` reparte o cabelo ao meio. Troca a nuca curta.
  cabeloLongo?: { pontas: string; risca?: boolean }
  // Jaqueta aberta por cima da blusa (`camisa` vira a blusa que aparece no meio): manga comprida,
  // bolsos no peito e barra até o quadril.
  jaquetaAberta?: { cor: string; bolso: string }
  // Unhas pintadas (cor do esmalte).
  unhas?: string
  // Sorriso largo, mostrando os dentes (cor dos dentes).
  sorriso?: string
  // Camisa social de manga longa: gola, carreira de botões e um logo pequeno no peito.
  camisaSocial?: { botoes: string; logo: string }
  // Camiseta de manga curta sem tatuagem (com `tatuagem`, a manga já é curta).
  mangaCurta?: boolean
  // Bermuda ou short: `calca` só na coxa e perna de pele até o tênis.
  bermuda?: boolean
  // Tatuagem nas pernas, que só aparece de bermuda: a cor da tinta.
  tatuagemPerna?: string
  // Cachecol em volta do pescoço, com as duas pontas caindo na frente.
  cachecol?: string
  // Lentes escuras nos óculos (precisa de `oculos`, que é a armação).
  lentes?: string
  // Boné com a aba para a frente, por cima do cabelo; `marca` é um bloco de cor na frente da copa
  // (padrão de cores, nunca o logo do time).
  bone?: { cor: string; aba: string; marca?: string }
  // Boca com batom.
  batom?: string
  // Olhos amendoados: um pouco mais largos e bem mais baixos que os de sempre.
  olhosAmendoados?: boolean
  // Cabelo curto cacheado: tufos em cima da calota.
  cacheado?: boolean
  // Fios grisalhos na barba cheia (a cor dos fios).
  barbaGrisalha?: string
  // Jaqueta puffer: tronco e mangas mais grossos, com as costuras dos gomos. Aberta, mostra a
  // camiseta (`camisa`) no meio, com um bloco de `estampa` se houver.
  puffer?: { cor: string; gomos: string; aberta?: boolean; estampa?: string }
  // Vestido longo até o tornozelo, com decote em V (`camisa` e `calca` ficam por baixo: use a
  // cor do vestido na camisa e a pele na calça, que aparece no passo).
  vestido?: string
  // Gola em V da camisa de futebol: o V de pele no peito e o friso da gola (esta cor).
  golaV?: string
  // Meião: cobre a canela da perna de bermuda (esta cor), até perto do joelho.
  meiao?: string
  // Cordão da bermuda: as duas pontas caindo na frente da cintura (esta cor).
  cordao?: string
  // Gola de camisa saindo por cima do suéter: as duas pontas da gola em volta do pescoço (esta cor).
  golaCamisa?: string
  // Jaqueta fechada xadrez: linhas da trama na frente do tronco (`linha`) e o zíper no meio.
  xadrez?: { linha: string; ziper: string }
  // Logo pequeno no peito, do lado direito: só um bloco de cor, nunca a marca.
  logoPeito?: string
  // Pulseira fina no pulso esquerdo.
  pulseira?: string
}

export const APARENCIAS: Record<string, Aparencia> = {
  // Elenco jogável (engine/rpg/elenco.ts). Rici: tudo preto, mas não #000: com luz chapada, preto
  // puro vira recorte sem volume.
  rici: {
    pele: '#e2a97e',
    cabelo: '#0c0c0e',
    camisa: '#1b1b1f',
    calca: '#141417',
    sapato: '#0a0a0c',
    detalhe: null,
    tatuagem: '#1f2b3d',
  },
  // Garba (foto em media/referencias): careca, barba castanha cheia, óculos de armação clara,
  // camiseta vinho com "VANS" amarelo, jeans claro, tênis cinza de sola branca, relógio preto.
  garba: {
    pele: '#eab894',
    cabelo: '#eab894',
    camisa: '#7a1e2e',
    calca: '#9db4cb',
    sapato: '#767b84',
    detalhe: null,
    tatuagem: '#2f3b33',
    careca: true,
    barba: '#7b4a2b',
    oculos: '#ddd6c6',
    estampa: { texto: 'VANS', cor: '#f2b81d' },
    solado: '#f2f2f2',
    relogio: '#141414',
  },
  // Fernanda (foto em media/referencias): cabelo na altura dos ombros, castanho-claro com mechas
  // loiras; regata branca canelada com babado de renda no decote e na barra; calça azul-marinho;
  // brincos pequenos.
  fernanda: {
    pele: '#f0c3a2',
    cabelo: '#9a7650',
    camisa: '#f3efe8',
    calca: '#1f2a4d',
    sapato: '#c9a98a',
    detalhe: null,
    cabeloOmbro: { mechas: '#d8bd83' },
    regata: true,
    babado: '#ffffff',
    brincos: '#d9a63a',
  },
  // Roman (foto em media/referencias): cabelo curto castanho-escuro, camisa social azul-clara de
  // manga longa com botões e um logo pequeno azul no peito, calça escura.
  roman: {
    pele: '#e3ad86',
    cabelo: '#3a2618',
    camisa: '#8fb0e3',
    calca: '#272a33',
    sapato: '#1d1d20',
    detalhe: null,
    camisaSocial: { botoes: '#e6ecf5', logo: '#2b4f9e' },
  },
  // Dea (foto em media/referencias): cabelo longo e liso, loiro com raiz castanha, sorriso largo,
  // jaqueta utilitária verde-oliva aberta, blusa branca e unhas vermelhas.
  dea: {
    pele: '#efc19c',
    cabelo: '#7a5a3a',
    camisa: '#f4f1ea',
    calca: '#3b4a63',
    sapato: '#e7e0d4',
    detalhe: null,
    cabeloLongo: { pontas: '#e0c58c' },
    jaquetaAberta: { cor: '#7d7b5d', bolso: '#6a684d' },
    unhas: '#c62828',
    sorriso: '#ffffff',
    brincos: '#d9c9a0',
  },
  // Rogério (foto em media/referencias): cabelo curto grisalho, barba por fazer, óculos de armação
  // transparente, camiseta preta com estampa laranja e azul-petróleo no peito (padrão de chamas,
  // não a arte da foto), jeans escuro, relógio preto e uma tatuagem pequena no braço direito.
  rogerio: {
    pele: '#e7b48f',
    cabelo: '#76695e',
    camisa: '#17171a',
    calca: '#26385a',
    sapato: '#2b2b2e',
    detalhe: null,
    tatuagem: '#3a4248',
    tatuagemPequena: true,
    barba: '#b08f78',
    barbaRala: true,
    oculos: '#e4e9ec',
    estampaChamas: { chama: '#f08a2c', moldura: '#2fa3b8' },
    relogio: '#141414',
  },
  // Fotos do Figma do time, em media/referencias/personagem-<id>.png.
  // Nath: cabelo longo, liso e castanho-escuro; camisa verde de botão.
  nath: {
    pele: '#d9a57f',
    cabelo: '#2a1d17',
    camisa: '#1f4a3a',
    calca: '#2a2d35',
    sapato: '#1c1c1e',
    detalhe: null,
    cabeloLongo: { pontas: '#3a2a20' },
    camisaSocial: { botoes: '#173a2d', logo: '#1f4a3a' },
  },
  // Day: cabelo acobreado até o ombro, camisa estampada aberta sobre blusa preta, short preto e
  // tatuagens nas pernas.
  day: {
    pele: '#efc7a8',
    cabelo: '#b5562e',
    camisa: '#18181b',
    calca: '#141416',
    sapato: '#2b2b2e',
    detalhe: null,
    cabeloOmbro: { mechas: '#d27a45' },
    jaquetaAberta: { cor: '#7a3d5c', bolso: '#a8704a' },
    bermuda: true,
    tatuagemPerna: '#2f3b33',
  },
  // Bruno: cabelo e barba pretos, suéter polo cinza-escuro com botões, calça marrom.
  bruno: {
    pele: '#d9a07a',
    cabelo: '#1a1412',
    camisa: '#2c2f33',
    calca: '#5a4636',
    sapato: '#2a211a',
    detalhe: null,
    barba: '#1f1712',
    camisaSocial: { botoes: '#3a3d42', logo: '#2c2f33' },
  },
  // Wesley: barba, óculos pretos, blazer preto aberto sobre camiseta cinza, relógio.
  wesley: {
    pele: '#e3b08c',
    cabelo: '#1d1714',
    camisa: '#c9ccd1',
    calca: '#16171b',
    sapato: '#111111',
    detalhe: null,
    barba: '#241a15',
    oculos: '#151515',
    jaquetaAberta: { cor: '#17181c', bolso: '#17181c' },
    relogio: '#2a2a2a',
  },
  // Bob: barba ruiva cheia, sorriso, camisa social cinza-clara, calça cáqui.
  bob: {
    pele: '#e8b48f',
    cabelo: '#7a4a2a',
    camisa: '#c6ccd1',
    calca: '#6b6459',
    sapato: '#3a2e26',
    detalhe: null,
    barba: '#8a4f2a',
    camisaSocial: { botoes: '#eef0f2', logo: '#c6ccd1' },
    sorriso: '#ffffff',
  },
  // Ju: cabelo longo castanho com pontas claras, regata preta, sorriso, unhas vinho.
  ju: {
    pele: '#f0c3a0',
    cabelo: '#5a3d28',
    camisa: '#141416',
    calca: '#141416',
    sapato: '#1c1c1e',
    detalhe: null,
    cabeloLongo: { pontas: '#b08a5c' },
    regata: true,
    sorriso: '#ffffff',
    unhas: '#6e1a22',
  },
  // Fábio: olhos amendoados, óculos, jaqueta preta aberta, cachecol cinza-rosado, jeans.
  fabio: {
    olhosAmendoados: true,
    pele: '#e0a982',
    cabelo: '#141210',
    camisa: '#1c1d21',
    calca: '#2f4a6e',
    sapato: '#1a1a1a',
    detalhe: null,
    oculos: '#2a2a2a',
    jaquetaAberta: { cor: '#121316', bolso: '#121316' },
    cachecol: '#7a6a64',
  },
  // Pedro: óculos escuros de lente azul espelhada, camiseta marrom, calça cinza, relógio, sorriso.
  pedro: {
    pele: '#d39a72',
    cabelo: '#141210',
    camisa: '#4a3530',
    calca: '#7d8188',
    sapato: '#2a2a2a',
    detalhe: null,
    mangaCurta: true,
    oculos: '#1b1b1b',
    lentes: '#2f6fd6',
    relogio: '#141414',
    sorriso: '#ffffff',
  },
  // Allexis: olhos amendoados, cabelo preto, barba, camiseta branca.
  allexis: {
    olhosAmendoados: true,
    pele: '#d6a27c',
    cabelo: '#121010',
    camisa: '#f2f2f2',
    calca: '#3a3f4b',
    sapato: '#f2f2f2',
    detalhe: null,
    mangaCurta: true,
    barba: '#151210',
  },
  // Thamis: cabelo longo e preto, camiseta preta, batom escuro.
  thamis: {
    pele: '#efc8ae',
    cabelo: '#1c1412',
    camisa: '#141416',
    calca: '#1f2733',
    sapato: '#1c1c1e',
    detalhe: null,
    cabeloLongo: { pontas: '#2a1d17' },
    mangaCurta: true,
    batom: '#8a2a35',
  },
  // Renan: barba castanha, camiseta preta larga, tatuagem pequena no braço direito.
  renan: {
    pele: '#dba987',
    cabelo: '#4a3424',
    camisa: '#141416',
    calca: '#18181b',
    sapato: '#111111',
    detalhe: null,
    barba: '#5a3e2a',
    tatuagem: '#2f3540',
    tatuagemPequena: true,
  },
  // Fernando: cabelo castanho-claro, suéter preto, sorriso.
  fernando: {
    pele: '#f0c4a6',
    cabelo: '#6b4a30',
    camisa: '#16171b',
    calca: '#1d2026',
    sapato: '#141414',
    detalhe: null,
    sorriso: '#ffffff',
  },
  // Barranqueiro: boné verde-acinzentado, barba grisalha rala, camiseta preta com estampa branca,
  // braços tatuados, bermuda preta, tênis cinza e relógio.
  barranqueiro: {
    pele: '#d9a57e',
    cabelo: '#2a2520',
    camisa: '#141416',
    calca: '#141416',
    sapato: '#6a6e76',
    detalhe: null,
    bone: { cor: '#4f5248', aba: '#44473e' },
    barba: '#8b8580',
    barbaRala: true,
    tatuagem: '#2b3340',
    estampa: { texto: 'ORIGINALS', cor: '#f4f4f0' },
    bermuda: true,
    solado: '#f2f2f2',
    relogio: '#141414',
  },
  // Camille: cabelo preto, liso, abaixo do ombro e repartido ao meio; batom vermelho; brincos
  // dourados; blazer marrom-acinzentado aberto sobre blusa preta.
  camille: {
    pele: '#c99475',
    cabelo: '#141012',
    camisa: '#141416',
    calca: '#1e1e22',
    sapato: '#1a1a1c',
    detalhe: null,
    cabeloLongo: { pontas: '#141012', risca: true },
    batom: '#b3122a',
    brincos: '#d9a63a',
    jaquetaAberta: { cor: '#7d6e60', bolso: '#7d6e60' },
  },
  // Igor: cabelo preto curto e cacheado, barba cheia, pele morena clara, jaqueta branca de
  // botões aberta sobre camiseta azul-clara, calça preta.
  igor: {
    pele: '#c28a66',
    cabelo: '#141012',
    camisa: '#a9c6e0',
    calca: '#16161a',
    sapato: '#202022',
    detalhe: null,
    cacheado: true,
    barba: '#1a1412',
    sorriso: '#f4f1ea',
    jaquetaAberta: { cor: '#eeeae2', bolso: '#e0dbd0' },
  },
  // Paraguay: cabelo castanho-escuro, óculos, barba, jaqueta puffer preta fechada, blusa e calça
  // pretas.
  paraguay: {
    pele: '#e0a882',
    cabelo: '#2e2018',
    camisa: '#18181c',
    calca: '#141418',
    sapato: '#1a1a1c',
    detalhe: null,
    barba: '#2e2018',
    oculos: '#2a2a2a',
    puffer: { cor: '#1c1c21', gomos: '#0e0e10' },
  },
  // Denise: cabelo castanho longo, com as pontas mais claras; vestido longo vinho com decote em V
  // e manga curta; sandálias claras.
  denise: {
    pele: '#e8b896',
    cabelo: '#4a2e1e',
    camisa: '#6e1a2a',
    calca: '#e8b896',
    sapato: '#e8d8c0',
    detalhe: null,
    cabeloLongo: { pontas: '#a8743f' },
    mangaCurta: true,
    vestido: '#6e1a2a',
  },
  // Renan Martins: boné preto com bloco amarelo na frente, óculos de armação escura, barba cheia
  // castanha com fios grisalhos, jaqueta puffer cinza-escuro aberta sobre camiseta preta com
  // estampa amarela.
  renan_martins: {
    pele: '#e2ab88',
    cabelo: '#3a2a20',
    camisa: '#141416',
    calca: '#2b3545',
    sapato: '#1c1c1e',
    detalhe: null,
    barba: '#4a3426',
    barbaGrisalha: '#9a948c',
    oculos: '#1e1e20',
    bone: { cor: '#141416', aba: '#141416', marca: '#f2c230' },
    puffer: { cor: '#3a3d44', gomos: '#26282d', aberta: true, estampa: '#f2c230' },
  },
  // Filipe Neves (foto em media/referencias): boné escuro com um escudo pequeno (só cores),
  // barba, regata preta, braços tatuados, bermuda de moletom bege com cordão, meia preta alta,
  // tênis cinza e relógio.
  filipe: {
    pele: '#e2a983',
    cabelo: '#2a1f18',
    camisa: '#1a1a1d',
    calca: '#b8ab92',
    sapato: '#8d9096',
    detalhe: null,
    regata: true,
    tatuagem: '#2f3640',
    barba: '#2a1f18',
    bone: { cor: '#1f2533', aba: '#1f2533', marca: '#a8243a' },
    bermuda: true,
    cordao: '#3a3530',
    meiao: '#141416',
    relogio: '#202022',
  },
  // Time Roxa (Figma 567:8086; fotos em media/referencias/personagem-<id>.png).
  // Thais: cabelo longo, liso e preto; batom escuro; jaqueta de couro caramelo aberta sobre blusa
  // marrom.
  thais: {
    pele: '#e0ad8a',
    cabelo: '#141014',
    camisa: '#4a2c22',
    calca: '#38383e',
    sapato: '#1c1c1e',
    detalhe: null,
    cabeloLongo: { pontas: '#1a1418' },
    jaquetaAberta: { cor: '#9b6440', bolso: '#86532f' },
    batom: '#7a2632',
  },
  // Thaís Luz (foto em media/referencias/personagem-thais_luz.png): cabelo longo loiro e ondulado,
  // pele clara, sorriso, regata branca com um logo pequeno no peito, legging vinho e pulseira rosa.
  thais_luz: {
    pele: '#f2cdb2',
    cabelo: '#b8894e',
    camisa: '#f1ede6',
    calca: '#9a2f4e',
    sapato: '#e9e6e0',
    detalhe: null,
    cabeloLongo: { pontas: '#d8b578' },
    regata: true,
    sorriso: '#ffffff',
    logoPeito: '#8a8a90',
    pulseira: '#f08aa6',
  },
  // Elian: cabelo preto curto penteado para trás, barba cheia, suéter azul-marinho com a gola
  // branca da camisa por cima e calça cáqui.
  elian: {
    pele: '#d9a27c',
    cabelo: '#1a1410',
    camisa: '#1b2238',
    calca: '#c8b08a',
    sapato: '#3a2e26',
    detalhe: null,
    barba: '#1a1410',
    golaCamisa: '#f2efe8',
  },
  // Marcos: cabelo castanho-escuro curto, barba rala, óculos de armação preta, sorriso largo e
  // camiseta verde-sálvia.
  marcos: {
    pele: '#eab896',
    cabelo: '#3a281c',
    camisa: '#aab98a',
    calca: '#5f646c',
    sapato: '#2a2a2c',
    detalhe: null,
    barba: '#4a3426',
    barbaRala: true,
    oculos: '#18181a',
    sorriso: '#ffffff',
  },
  // Leandro: cabelo preto curto, barba e bigode, jaqueta fechada xadrez marrom com zíper e calça
  // cinza.
  leandro: {
    pele: '#c98f6a',
    cabelo: '#17120e',
    camisa: '#5e5446',
    calca: '#6c6e72',
    sapato: '#2a2a2a',
    detalhe: null,
    barba: '#17120e',
    xadrez: { linha: '#2e2924', ziper: '#b8b2a6' },
  },
  // Roxa: careca, barba escura, óculos escuros, brinco, camiseta branca, tatuagem pequena no
  // braço, relógio preto, jeans escuro e tênis branco.
  roxa: {
    pele: '#e3ae8a',
    cabelo: '#e3ae8a',
    camisa: '#f3f3f1',
    calca: '#2e3035',
    sapato: '#f2f2f2',
    detalhe: null,
    careca: true,
    barba: '#3a2a1e',
    oculos: '#141416',
    lentes: '#1e1e22',
    brincos: '#141416',
    tatuagem: '#3a4248',
    tatuagemPequena: true,
    relogio: '#141414',
    solado: '#ffffff',
  },
  figurante_1: { pele: '#f0c9a0', cabelo: '#3b2a1e', camisa: '#e0703a', calca: '#2f3b52', sapato: '#2a2a2a', detalhe: null },
  figurante_2: { pele: '#6b4430', cabelo: '#111111', camisa: '#f2f2f2', calca: '#4a4f57', sapato: '#1e1e1e', detalhe: null },
  figurante_3: { pele: '#c98f65', cabelo: '#b5651d', camisa: '#7a4fb3', calca: '#2b2b2b', sapato: '#f2f2f2', detalhe: null },
  figurante_4: { pele: '#f3d2b5', cabelo: '#e3c16f', camisa: '#3e9bd6', calca: '#c9b48a', sapato: '#6a4a30', detalhe: null },
  figurante_5: { pele: '#8d5a3b', cabelo: '#2a1b12', camisa: '#2e4057', calca: '#1f2733', sapato: '#121212', detalhe: '#c9d3e0' },
  figurante_6: { pele: '#e6b48c', cabelo: '#5a3a22', camisa: '#d94f6e', calca: '#3a5a8a', sapato: '#f2f2f2', detalhe: null },
  figurante_7: { pele: '#f0c9a0', cabelo: '#222222', camisa: '#dfe6ee', calca: '#26303d', sapato: '#121212', detalhe: '#7a1f2b' },
  figurante_8: { pele: '#a8714a', cabelo: '#141414', camisa: '#556b5a', calca: '#2c2c2c', sapato: '#1e1e1e', detalhe: null },
  pedestre: { pele: '#8d5a3b', cabelo: '#1d1612', camisa: '#4fb38a', calca: '#5b4636', sapato: '#3a2a20', detalhe: null },
  gerente: { pele: '#d9a47c', cabelo: '#2a1f18', camisa: '#0b2341', calca: '#0b2341', sapato: '#111111', detalhe: '#c9a227' },
  analista: { pele: '#f0c8a8', cabelo: '#6b3e22', camisa: '#7fa7d6', calca: '#3a3f4b', sapato: '#222222', detalhe: null },
  designer: { pele: '#a96f4f', cabelo: '#c2386b', camisa: '#f2c94c', calca: '#4a3f8c', sapato: '#f2f2f2', detalhe: null },
  recepcionista: { pele: '#f0c3a0', cabelo: '#a0522d', camisa: '#ffffff', calca: '#2a2f3a', sapato: '#111111', detalhe: '#2f6fd6' },
  // Banco PAN: uniforme ciano na agência; no escritório, roupa casual como na foto.
  recepcionista_pan: { pele: '#e8b996', cabelo: '#2b1d14', camisa: '#00a3e0', calca: '#1f2a3a', sapato: '#111111', detalhe: '#ffffff' },
  atendente_pan: { pele: '#b97f5a', cabelo: '#1a1410', camisa: '#ffffff', calca: '#0a3d73', sapato: '#111111', detalhe: '#00a3e0' },
  coordenadora_pan: { pele: '#f2c9a8', cabelo: '#d8b46a', camisa: '#0a3d73', calca: '#2a2f3a', sapato: '#1e1e1e', detalhe: null },
  dev_pan: { pele: '#c48a64', cabelo: '#141414', camisa: '#1c1c20', calca: '#3a4d6b', sapato: '#f2f2f2', detalhe: null, barba: '#141414', barbaRala: true },
  vendedor: { pele: '#c68a62', cabelo: '#2a2a2a', camisa: '#d6402f', calca: '#222831', sapato: '#111111', detalhe: '#f2b81d' },
  // Livia, a NPC do campo: cabelo longo e liso, castanho-claro com as pontas mais claras, pele
  // clara, uniforme verde do Palmeiras só nas cores (camisa verde-escura de gola em V, calção
  // branco, meião verde), sem escudo nem marca.
  livia: {
    pele: '#f2cdb0',
    cabelo: '#7a5634',
    camisa: '#0f5a3c',
    calca: '#f3f3ef',
    sapato: '#16181a',
    detalhe: null,
    cabeloLongo: { pontas: '#caa070' },
    mangaCurta: true,
    bermuda: true,
    solado: '#f3f3ef',
    golaV: '#f3f3ef',
    meiao: '#0f5a3c',
  },
  // Goleiros do campo. O do gol que o jogador ataca é do time da Livia: as mesmas cores do
  // uniforme dela (verde-escuro com gola em V branca, calção branco, meião verde), sem escudo nem
  // marca. O do outro gol, "do jogador", veste a roupa de goleiro toda preta, de manga comprida.
  goleiro_verde: {
    pele: '#d9a47e',
    cabelo: '#2a1d14',
    camisa: '#0f5a3c',
    calca: '#f3f3ef',
    sapato: '#16181a',
    detalhe: null,
    barba: '#2a1d14',
    barbaRala: true,
    mangaCurta: true,
    bermuda: true,
    solado: '#f3f3ef',
    golaV: '#f3f3ef',
    meiao: '#0f5a3c',
  },
  // Os três companheiros da Livia na roda de bobinho: o uniforme dela (só as cores, sem escudo
  // nem marca), cada um com pele e cabelo próprios para dar para distinguir.
  companheiro_livia_1: {
    pele: '#8d5a3b',
    cabelo: '#141010',
    camisa: '#0f5a3c',
    calca: '#f3f3ef',
    sapato: '#16181a',
    detalhe: null,
    careca: true,
    barba: '#141010',
    mangaCurta: true,
    bermuda: true,
    solado: '#f3f3ef',
    golaV: '#f3f3ef',
    meiao: '#0f5a3c',
  },
  companheiro_livia_2: {
    pele: '#e8bf9a',
    cabelo: '#c79a52',
    camisa: '#0f5a3c',
    calca: '#f3f3ef',
    sapato: '#16181a',
    detalhe: null,
    cacheado: true,
    mangaCurta: true,
    bermuda: true,
    solado: '#f3f3ef',
    golaV: '#f3f3ef',
    meiao: '#0f5a3c',
  },
  companheiro_livia_3: {
    pele: '#b98262',
    cabelo: '#24160e',
    camisa: '#0f5a3c',
    calca: '#f3f3ef',
    sapato: '#16181a',
    detalhe: null,
    cabeloLongo: { pontas: '#3a2416' },
    mangaCurta: true,
    bermuda: true,
    solado: '#f3f3ef',
    golaV: '#f3f3ef',
    meiao: '#0f5a3c',
  },
  goleiro_preto: {
    pele: '#b07650',
    cabelo: '#121010',
    camisa: '#111113',
    calca: '#111113',
    sapato: '#0b0b0c',
    detalhe: null,
    bermuda: true,
    solado: '#2a2a2e',
    meiao: '#111113',
  },
  // Michael, o NPC homenagem (não é do elenco): cabelo preto até o ombro. Na rua, jaqueta
  // vermelha aberta com detalhes pretos e calça vermelha (só cores e formas, sem logo nem arte de
  // ninguém); dentro dos prédios, tudo preto com a camiseta clara aparecendo na jaqueta.
  michael_rua: {
    pele: '#c99372',
    cabelo: '#0d0b0b',
    camisa: '#1a1a1d',
    calca: '#b3121b',
    sapato: '#0e0e10',
    detalhe: null,
    cabeloOmbro: { mechas: null },
    jaquetaAberta: { cor: '#c4161c', bolso: '#141416' },
    solado: '#f2f2f2',
  },
  michael: {
    pele: '#c99372',
    cabelo: '#0d0b0b',
    camisa: '#eeeae2',
    calca: '#141417',
    sapato: '#0a0a0c',
    detalhe: null,
    cabeloOmbro: { mechas: null },
    jaquetaAberta: { cor: '#18181b', bolso: '#0f0f11' },
    solado: '#f2f2f2',
  },
}

// Anel no chão embaixo do jogador: de roupa preta, ele some no asfalto e no meio dos figurantes.
export const COR_ANEL_JOGADOR = '#f76b15'

// Teletransporte da troca de personagem: feixe e anel em ciano, núcleo branco e faíscas que
// misturam o ciano com o laranja do anel do jogador.
export const COR_TELEPORTE = {
  feixe: '#38c8ff',
  nucleo: '#e8fbff',
  anel: '#5ad8ff',
  faiscas: ['#9ff0ff', '#ffffff', '#38c8ff', '#f76b15'],
}

// Cartão Ultra Blue (BTG Pactual): metal azul escovado, chip prata e a bandeira Mastercard em dois
// cinzas. Vale para o modelo 3D, a textura procedural da frente e o desenho do HUD.
export const COR_CARTAO = {
  fundo: '#24406b',
  fundoClaro: '#3a5e93',
  fundoEscuro: '#152a4a',
  escovado: 'rgba(255,255,255,0.07)',
  escovadoEscuro: 'rgba(0,0,0,0.10)',
  texto: '#e9eef6',
  chip: '#d3d6dc',
  chipSombra: '#8f959e',
  bandeiraEsquerda: '#c9ccd2',
  bandeiraDireita: '#e6e8ec',
  borda: '#9fb1cc',
  verso: '#1a3157',
  tarja: '#0c1626',
}

// O que vem escrito no cartão. É marca impressa na arte, não copy: não se traduz.
export const MARCAS_DO_CARTAO = { produto: 'Ultrablue', banco: 'btg', bancoResto: 'pactual', bandeira: 'mastercard' }

// Vitrine da seleção de personagens: o palco redondo e a luz do boneco que gira.
export const COR_VITRINE = {
  palco: '#2a3550',
  palcoBorda: '#f76b15',
  fundoRetrato: '#1d2638',
  luzChave: '#fff4e2',
  luzCeu: '#dfe9ff',
  luzChao: '#3a2f2a',
}

// Cartazes dos manifestantes do MASP, um por frase (na ordem de `rpg.manifestantes.placas`).
export const COR_CARTAZ = {
  cabo: '#b08455',
  cartazes: [
    { fundo: '#fff4d6', texto: '#d1342f' },
    { fundo: '#ffffff', texto: '#1f3a93' },
    { fundo: '#ffd84a', texto: '#1b1b1b' },
    { fundo: '#e9f7ef', texto: '#147a3d' },
    { fundo: '#ffe3ef', texto: '#a3195b' },
    { fundo: '#d9ecff', texto: '#0b4f8a' },
  ],
}

// Corrida de patinetes: o patinete de quem corre (mais vivo que o dos figurantes, para achar a
// corrida no meio do trânsito), a chama do turbo e o marcador do próximo checkpoint.
export const COR_CORRIDA = {
  patinete: '#f76b15',
  patineteDetalhe: '#ffd23f',
  turbo: '#ffb020',
  marcador: '#ffd23f',
  marcadorBorda: '#f76b15',
}
