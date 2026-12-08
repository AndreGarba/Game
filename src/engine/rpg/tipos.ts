import type { EstadoRng } from '../rng.ts'

// Mundo do RPG isométrico, como o motor vê: chão plano em metros (x para a direita, z para a
// frente da câmera), sem altura. Altura e aparência são dados de desenho que viajam junto
// (`altura`, `visual`, `variante`) e o motor ignora.

export type IdCena = 'rua' | 'agencia' | 'escritorio' | 'agencia_pan' | 'escritorio_pan' | 'concessionaria'

// Retângulo no chão: (x, z) é o canto de menor x e menor z.
export interface Retangulo {
  x: number
  z: number
  largura: number
  profundidade: number
}

// O que acontece ao apertar A perto de um elemento.
//   porta:    troca de cena e põe o jogador em `destino`.
//   conversa: abre o diálogo `dialogo` (NPC).
//   olhar:    abre o diálogo `dialogo` (objeto: carro, bebedouro...).
//   quadro:   abre o quadro de avisos "Entregas 2026" (a tela mostra o conteúdo pelo id do sólido).
//   corrida:  começa a corrida de patinetes em volta do quarteirão (estação de patinetes).
export type TipoInteracao = 'porta' | 'conversa' | 'olhar' | 'quadro' | 'corrida'

export interface Destino {
  cena: IdCena
  x: number
  z: number
  // Para onde o jogador fica virado ao chegar (−1, 0 ou 1 em cada eixo).
  dirX: number
  dirZ: number
}

export interface Interacao {
  tipo: TipoInteracao
  // Chave do diálogo na copy (`rpg.dialogos.<dialogo>.<n>`) e quantas falas ele tem.
  dialogo?: string
  linhas?: number
  destino?: Destino
}

// Elemento que bloqueia a passagem. `visual` escolhe o modelo 3D; `variante`, a cor ou a arte.
export interface Solido extends Retangulo {
  id: string
  visual: string
  variante?: string
  altura: number
  // Quartos de volta (0 a 3) do modelo em torno do próprio centro. Só desenho: a colisão é o retângulo.
  giro?: number
  interacao?: Interacao
}

// Zona de porta: não bloqueia, só aceita interação.
export interface Porta extends Retangulo {
  id: string
  visual: string
  destino: Destino
}

export interface Npc {
  id: string
  x: number
  z: number
  // Aparência do personagem (paleta em features/rpg/visual).
  visual: string
  dirX: number
  dirZ: number
  dialogo: string
  linhas: number
}

// Faixa de chão sem colisão (calçada, asfalto, tapete, plataforma). `nivel` ordena a sobreposição.
export interface Decoracao extends Retangulo {
  visual: string
  nivel: number
}

// Peça suspensa (a caixa de vidro e as vigas do MASP): só desenho, o motor não colide com ela.
// `y` é a altura da base e `altura`, a da peça.
export interface Suspenso extends Retangulo {
  visual: string
  y: number
  altura: number
}

// Letreiro em postes (placa de rua, portal do feirão). Só desenho: os postes, se baterem, são
// sólidos à parte. `y` é a altura da base do painel.
export interface Letreiro {
  variante: string
  x: number
  z: number
  largura: number
  altura: number
  y: number
}

// Figurantes: gente que anda sozinha pela `area`, sem conversa. Batem nos sólidos e nos NPCs,
// mas atravessam o jogador e uns aos outros, para nunca prender ninguém nem tampar porta.
// Patinete em movimento é a exceção: atropela o jogador e o derruba (`tombo`), sem bloquear.
// O soco do jogador derruba qualquer um deles (e os NPCs), com a mesma linha do tempo.
export interface GrupoFigurantes {
  quantidade: number
  area: Retangulo
  visuais: string[]
  // Sem veículo, anda a pé.
  veiculo?: 'patinete'
  // Atravessa a rua: vai de uma ponta da área (uma calçada) à outra e espera lá. 'z' cruza uma rua
  // que corre ao longo de x (a avenida, a rua de baixo); 'x', uma das ruas laterais do quarteirão.
  travessia?: 'z' | 'x'
}

export interface Cena {
  id: IdCena
  largura: number
  profundidade: number
  // Interior: a câmera corta as paredes da frente (x = largura e z = profundidade).
  interior: boolean
  piso: string
  // Placa (logo) na parede do fundo do interior, com o centro em x. Só desenho.
  placaParede?: { variante: string; x: number }
  solidos: Solido[]
  portas: Porta[]
  npcs: Npc[]
  decoracoes: Decoracao[]
  letreiros?: Letreiro[]
  suspensos?: Suspenso[]
  figurantes?: GrupoFigurantes[]
}

// Entrada de um tick. dx e dz em −1, 0 ou 1, já em eixos do mundo; correr vale enquanto o botão
// está segurado; interagir e voltar valem só no tick em que chegam (borda do botão).
export interface Entrada {
  dx: number
  dz: number
  correr: boolean
  interagir: boolean
  voltar: boolean
  // Botão de soco: vale só no tick em que chega, como o A.
  socar: boolean
  // Chute na bola (R ou o botão do HUD): também só no tick em que chega. Campo novo entra no fim.
  chutar: boolean
  // Clique (ou toque) na Livia: abre a conversa de qualquer distância, na rua. Só no tick em que chega.
  clicarLivia: boolean
  // Chute segurado agora (R ou o botão da bola): com a carga começada pelo `chutar`, soltar chuta.
  segurarChute: boolean
}

// Derrubado (por patinete ou soco): ticks desde a queda (1 a TICKS_TOMBO, 0 = de pé) e o sentido
// do tranco, normalizado aproximado. A mesma linha do tempo vale para jogador, figurante e NPC.
export interface Tombo {
  tombo: number
  tomboX: number
  tomboZ: number
}

export interface JogadorRpg extends Tombo {
  // Aparência do personagem escolhido (`visual` do elenco). Só desenho: o motor não lê.
  visual: string
  x: number
  z: number
  dirX: number
  dirZ: number
  andando: boolean
  correndo: boolean
  // Fase da animação do passo, em "ticks de andar": soma PASSO_ANDANDO ou PASSO_CORRENDO por tick.
  fasePasso: number
  // Ticks que faltam em que patinete não derruba (conta depois de levantar).
  invulneravel: number
  // Ticks desde que apertou o soco (1 a TICKS_SOCO); 0 = não está socando.
  soco: number
  // Ticks até poder socar de novo.
  recargaSoco: number
  // Ticks desde que soltou o chute (1 a TICKS_CHUTE); 0 = não está chutando.
  chute: number
  // Carga do chute: ticks com o R segurado (1 a TICKS_CARGA_CHUTE); 0 = sem carga.
  carga: number
  // Potência do último chute (0 a 1), lida no impacto.
  potencia: number
  // Ticks desde que começou o bote (1 a TICKS_BOTE); 0 = sem bote.
  bote: number
  // Ticks até poder dar outro bote.
  recargaBote: number
  // Ticks que faltam do efeito da caneta de Mounjaro (TICKS_CANETA no tick do achado; 0 = normal).
  // Só desenho: o quadrado de colisão não muda.
  fino: number
}

export type FaseTombo = 'de-pe' | 'caindo' | 'no-chao' | 'levantando'

export interface DialogoAberto {
  id: string
  linha: number
  linhas: number
  // Quem fala (id do NPC ou do objeto), para o desenho virar o NPC para o jogador.
  origem: string
}

// Manifestante do vão livre do MASP. `placa` é o índice da frase do cartaz (a copy é da tela) e
// `vaga`, o lugar dele na roda em volta do jogador.
export interface Manifestante {
  id: number
  visual: string
  placa: number
  casaX: number
  casaZ: number
  x: number
  z: number
  xAnterior: number
  zAnterior: number
  dirX: number
  dirZ: number
  andando: boolean
  fasePasso: number
  // Ticks que faltam do contorno de um poste ou pilar, e para que lado (1 ou −1).
  desvio: number
  ladoDesvio: number
}

export interface Figurante extends Tombo {
  id: string
  visual: string
  // Personagem do elenco que não foi escolhido (id), andando pelo mapa; null para gente comum.
  elenco: string | null
  veiculo: 'patinete' | null
  // Índice do grupo na cena: é a área por onde ele anda.
  grupo: number
  x: number
  z: number
  // Posição do tick anterior, para o desenho interpolar.
  xAnterior: number
  zAnterior: number
  alvoX: number
  alvoZ: number
  // Ticks parado antes de escolher outro alvo.
  espera: number
  ticksNoTrajeto: number
  // Direção do último passo (não normalizada a ±1: o desenho só tira o ângulo).
  dirX: number
  dirZ: number
  andando: boolean
  fasePasso: number
  // Ticks que faltam do susto de quem atropelou o jogador (parado, balançando no desenho).
  susto: number
  // Personagem do elenco que não anda: fica parado ali, virado para (dirX, dirZ), e volta para lá
  // depois de um soco. null para quem anda.
  posto: { x: number; z: number; dirX: number; dirZ: number } | null
}

// `revistar`: esconderijo sem conversa nem diálogo, ainda não revistado (procura o cartão).
// `michael`: o grito do Michael (alvo do A, sem interação no mapa).
export type TipoAlvo = TipoInteracao | 'revistar' | 'michael'

export interface Revista {
  cena: IdCena
  id: string
  achou: boolean
  tick: number
}

// Cartões Ultra Blue: onde estão (chave `cena:id`), o que já foi revistado e a contagem.
export interface Cartoes {
  escondidos: Record<string, true>
  revistados: Record<string, true>
  achados: number
  // A última revista: a UI mostra o aviso e o desenho solta o cartão quando muda.
  ultimaRevista: Revista | null
  // Tick em que achou o último cartão: o tempo da partida (pausa não roda tick).
  concluidoEm: number | null
}

// Balão de festa, solto ao fechar um quadro de entregas. Fica na cena onde caiu (não some ao
// sair e voltar). `y` é a altura do balão: exceção ao chão plano, só dos balões, porque flutuar
// e cair é a regra deles (o jogador só empurra o que está na altura do corpo).
export interface Balao {
  id: number
  cena: IdCena
  // Índice da cor (paleta no desenho).
  cor: number
  x: number
  z: number
  y: number
  // Velocidade em metros por tick.
  vx: number
  vz: number
  vy: number
}

// Onde e quando a última festa (confete) estourou: o desenho solta o confete a partir daqui.
export interface Festa {
  cena: IdCena
  x: number
  z: number
  tick: number
}

export interface Alvo {
  id: string
  tipo: TipoAlvo
  // Cena de destino, quando é porta.
  destino?: IdCena
}

export type LadoDoGol = 'esquerdo' | 'direito'

// Quem tocou a bola por último de propósito (chute ou condução); a defesa da Livia e a do goleiro não contam.
export type AutorDaBola = 'jogador' | 'livia'

// Bola do campo de futebol (sempre na rua). `espera` conta os ticks até voltar ao centro depois
// de um gol ou de sair do campo; enquanto conta, não marca outro gol.
export interface Bola {
  x: number
  z: number
  vx: number
  vz: number
  // Altura do pé da bola (0 = no chão) e a velocidade vertical, em m/tick.
  y: number
  vy: number
  // Ticks em que o pé do jogador não prende a bola (depois de um toque da Livia).
  solta: number
  espera: number
  // Ao alcance do chute agora: o HUD mostra o botão R só assim.
  aoAlcance: boolean
  // Gols do jogador, no gol que ele ataca (os do outro gol ficam em `livia.gols`).
  gols: number
  // `contra`: entrou no gol do próprio time de quem tocou por último (o jogador no gol esquerdo).
  ultimoGol: { tick: number; lado: LadoDoGol; autor: AutorDaBola; contra: boolean } | null
  // Último toque de propósito, e o tick do último chute do jogador (a Livia reage a ele).
  autor: AutorDaBola | null
  chutadaEm: number | null
}

// O que a Livia está fazendo neste tick (o desenho e os testes leem; o motor recalcula a cada tick).
//   meta:      parada na frente do gol que defende (o direito), acompanhando a bola em z.
//   pressao:   correndo para roubar a bola de quem vai pegar ou conduz.
//   conducao:  com a bola, levando-a para o gol que ataca (`ataca`).
//   chute:     chutando para o gol.
//   defesa:    correndo para a linha do chute do jogador.
//   conversa:  parada, falando com o jogador.
//   caida:     derrubada por soco.
//   roda:      na roda de bobinho com os companheiros (quem a move é roda.ts).
export type ModoLivia = 'meta' | 'pressao' | 'conducao' | 'chute' | 'defesa' | 'conversa' | 'caida' | 'roda'

// Livia, a NPC do campo de futebol (não é do elenco). Mora no motor, como a bola: rouba, conduz,
// chuta e defende a cada tick, e tudo precisa repetir igual. Fica sempre dentro do campo.
export interface Livia extends Tombo {
  x: number
  z: number
  xAnterior: number
  zAnterior: number
  dirX: number
  dirZ: number
  andando: boolean
  correndo: boolean
  fasePasso: number
  modo: ModoLivia
  // Ticks desde que começou o chute (1 a TICKS_CHUTE); 0 = não está chutando.
  chute: number
  // Gol que ela ataca enquanto está com a bola; null sem a posse.
  ataca: LadoDoGol | null
  // Ticks em que não toca na bola (depois de chutar ou defender).
  recarga: number
  gols: number
  defesas: number
  ultimaDefesa: number | null
}

// O que o goleiro está fazendo neste tick (o desenho lê).
//   meta:    na frente do gol, acompanhando a bola em z.
//   defesa:  acabou de defender (o desenho faz o pulo).
//   vazado:  acabou de sofrer: mergulhou para o lado errado (`mergulho`).
//   caida:   derrubado por soco.
export type ModoGoleiro = 'meta' | 'defesa' | 'vazado' | 'caida'

// Goleiro de um dos gols do campo. Mora no motor, como a Livia: a defesa sai do `estado.rng` e
// precisa repetir igual no replay. `visual` é o uniforme (verde no gol que o jogador ataca, preto
// no outro).
export interface Goleiro extends Tombo {
  lado: LadoDoGol
  visual: string
  x: number
  z: number
  xAnterior: number
  zAnterior: number
  dirX: number
  dirZ: number
  andando: boolean
  fasePasso: number
  modo: ModoGoleiro
  // A bola vinha entrando pela frente dele no tick anterior: o lance já foi sorteado.
  ameaca: boolean
  // Lado do mergulho errado (−1 ou 1 em z) no último gol sofrido.
  mergulho: number
  // Bolas que vinham para dentro e passaram pelo sorteio: defendidas e não defendidas.
  defesas: number
  vazados: number
  ultimaDefesa: number | null
  ultimoVazado: number | null
}

// O que um companheiro da Livia está fazendo neste tick (o desenho e os testes leem).
//   apoio:   fora da roda, acompanhando a Livia em volta dela.
//   vaga:    na roda, indo para a vaga dele ou esperando nela.
//   recebe:  na roda, indo buscar o passe que vem para ele.
//   segura:  na roda, com a bola no pé, esperando para passar.
//   caida:   derrubado por soco.
export type ModoCompanheiro = 'apoio' | 'vaga' | 'recebe' | 'segura' | 'caida'

// Companheiro da Livia no campo (três, do time dela). Não é do elenco: não conversa, não esconde
// cartão e só toca na bola dentro da roda de bobinho (`estado.roda`).
export interface Companheiro extends Tombo {
  id: number
  visual: string
  x: number
  z: number
  xAnterior: number
  zAnterior: number
  dirX: number
  dirZ: number
  andando: boolean
  correndo: boolean
  fasePasso: number
  modo: ModoCompanheiro
}

// Roda de bobinho: a Livia pegou a bola e ela e os companheiros trocam passes com o jogador no
// meio. Quem joga na roda é por índice: 0 é a Livia, 1 a 3 são `estado.companheiros[0..2]`.
// `vagas[i]` é a vaga de cada um (0 a 3, em volta do centro `cx`, `cz`). `com` é quem está com a
// bola (null com ela rolando num passe para `para`); `de` é quem deu o último passe. `toques`
// conta os passes recebidos; a partir de TOQUES_RODA, o passe vai para a Livia, que parte para o
// gol. `roubadas` e `ultimaRoubada` ficam depois da roda (a tela mostra o "Roubou!").
export interface Roda {
  ativa: boolean
  cx: number
  cz: number
  vagas: number[]
  com: number | null
  para: number | null
  de: number | null
  segura: number
  toques: number
  roubadas: number
  ultimaRoubada: number | null
}

// Placar do jogo "Lívia vs Você": quem chega a GOLS_PARA_VENCER primeiro vence. `fim` é o último
// fim de jogo (a tela mostra a vitória ou a derrota); o placar zera quando a bola volta ao centro.
export interface Placar {
  jogador: number
  livia: number
  vitorias: number
  derrotas: number
  fim: { tick: number; vencedor: 'jogador' | 'livia'; jogador: number; livia: number } | null
}

// Onde o Michael para diante de um esconderijo com cartão (`chave`): o centro de uma célula da
// grade dele, ao alcance do A, e o centro do esconderijo, para onde ele olha parado.
export interface ParadaMichael {
  chave: string
  x: number
  z: number
  olharX: number
  olharZ: number
}

// Michael, o NPC homenagem: vai de esconderijo com cartão em esconderijo com cartão da cena do
// jogador, em volta. `cena` é onde ele está (a do jogador) ou null quando a cena não tem cartão.
export interface Michael extends Tombo {
  cena: IdCena | null
  // Aparência pela cena (só desenho): jaqueta vermelha na rua, roupa preta dentro.
  visual: string
  rota: ParadaMichael[]
  // Índice do ponto para onde vai (ou onde está parado) e os ticks de parada que faltam.
  ponto: number
  espera: number
  x: number
  z: number
  xAnterior: number
  zAnterior: number
  dirX: number
  dirZ: number
  andando: boolean
  correndo: boolean
  fasePasso: number
  // Ticks que faltam andando de lado (travado por um carro), o lado (1 ou −1) e os ticks travado.
  desvio: number
  ladoDesvio: number
  travado: number
  // Tick do último A nele: a tela toca o grito e mostra o balão quando muda.
  gritoEm: number | null
}

// Faixa da avenida por onde os carros andam: `z` é a borda de menor z da faixa ocupada pelo carro
// e `sentido` é +1 (para +x) ou −1.
export interface FaixaCarros {
  z: number
  sentido: number
}

// Carro andando na avenida (sempre na rua, mesmo com o jogador num interior). `x` é o canto de
// menor x da caixa; a faixa dá o z. Não atropela: para antes de quem estiver na frente.
export interface Carro {
  id: number
  faixa: number
  // Cor (o desenho escolhe pela paleta).
  variante: string
  x: number
  // Posição do tick anterior, para o desenho interpolar (igual a `x` quando reaparece).
  xAnterior: number
  // Metros por tick, nunca negativa.
  vel: number
  // Algo à frente dentro de DIST_FREIO: o desenho acende a luz de freio.
  freando: boolean
}

// Portão de checkpoint da corrida: o retângulo que conta a passagem, o centro (onde quem cai
// renasce) e o sentido de quem sai dele. `normalX`/`normalZ` apontam para a direita de quem corre
// (na esquina, a média das duas ruas): é por ela que o rival escolhe a sua linha.
export interface Checkpoint extends Retangulo {
  cx: number
  cz: number
  dirX: number
  dirZ: number
  normalX: number
  normalZ: number
}

// O que conta a volta, igual para o jogador e os rivais: quantas voltas completas, o próximo
// checkpoint (índice em PISTA) e o turbo. `turbo` conta os ticks que faltam do turbo ligado;
// `recargaTurbo`, os que faltam para ele voltar. `chegada` é o tick em que cruzou a linha pela
// última volta (null correndo).
export interface Progresso {
  voltas: number
  proximo: number
  turbo: number
  recargaTurbo: number
  chegada: number | null
  quedas: number
}

// Rival da corrida: alguém do elenco, num patinete, que mora no motor. `lateral` é a linha dele
// na pista (metros à direita do centro da rua) e `linha`, a que ele prefere quando nada atrapalha.
export interface Rival extends Tombo, Progresso {
  id: string
  visual: string
  x: number
  z: number
  xAnterior: number
  zAnterior: number
  dirX: number
  dirZ: number
  vel: number
  velMax: number
  lateral: number
  linha: number
  invulneravel: number
}

//   largada:   contagem regressiva no grid; ninguém anda.
//   correndo:  valendo.
//   resultado: o jogador cruzou a linha na última volta; a tela mostra o pódio até o A ou o B.
export type FaseCorrida = 'largada' | 'correndo' | 'resultado'

// Corrida de patinetes em volta do quarteirão. O jogador continua em `estado.jogador` (posição,
// tombo, invulnerabilidade); aqui ficam a volta dele, a velocidade do patinete e os rivais.
export interface Corrida {
  fase: FaseCorrida
  // Tick em que a contagem começou e em que a largada vale.
  inicio: number
  largada: number
  jogador: Progresso
  vel: number
  rivais: Rival[]
  // Ordem de chegada (ids; o jogador é ID_JOGADOR_CORRIDA), e a classificação do jogador agora.
  chegadas: string[]
  posicao: number
  // Classificação desde o tick em que o jogador terminou (a tela mostra o pódio por ela); null até
  // lá. A posição do jogador não muda mais; quem ainda corre entra pelo quanto andou e sobe para a
  // ordem de chegada quando cruza a linha.
  classificacaoFinal: string[] | null
}

// Dado puro: structuredClone copia o mundo inteiro.
export interface EstadoMundo {
  versao: string
  tick: number
  cena: IdCena
  jogador: JogadorRpg
  alvo: Alvo | null
  dialogo: DialogoAberto | null
  // Quantas vezes o jogador trocou de cena: a UI usa para disparar o esmaecer.
  trocasDeCena: number
  // Gerador da partida: esconde os cartões ao criar o mundo e depois sorteia os figurantes. O
  // jogador e as portas não dependem dele.
  rng: EstadoRng
  figurantes: Figurante[]
  // NPCs da cena atual derrubados por soco, por id; quem levantou sai da lista. Caem no lugar:
  // NPC não tem posição no estado, e o quadrado de colisão continua onde estava.
  npcsDerrubados: Record<string, Tombo>
  cartoes: Cartoes
  // Personagem jogável escolhido (id do elenco) e a cena de cada um do elenco que anda, inclusive
  // o escolhido (para onde ele vai se deixar de ser o jogador). Os de `POSTOS_DO_ELENCO` não entram.
  personagem: string
  elencoNoMapa: Record<string, IdCena>
  // Quadro de entregas aberto (id do sólido): o jogador fica parado e a tela mostra a modal.
  quadro: string | null
  baloes: Balao[]
  // Próximo id de balão (só cresce: o desenho acompanha cada balão pelo id).
  proximoBalao: number
  festa: Festa | null
  bola: Bola
  livia: Livia
  // Um por gol (esquerdo e direito). Os testes que medem a bola sozinha esvaziam a lista.
  goleiros: Goleiro[]
  // Os três companheiros da Livia; os testes que medem a Livia sozinha esvaziam a lista.
  companheiros: Companheiro[]
  roda: Roda
  placar: Placar
  carros: Carro[]
  // Tick da última buzina (um carro freou pelo jogador); a UI toca o som quando muda.
  buzina: number | null
  manifestantes: Manifestante[]
  // Jogador na área do MASP: os manifestantes cercam e seguem.
  protesto: boolean
  // Tick em que achou a caneta de Mounjaro pela última vez: a UI mostra o aviso quando muda e o
  // desenho tira daqui o afinar e a volta ao normal.
  caneta: number | null
  // Corrida de patinetes em andamento (ou mostrando o resultado); null fora dela.
  corrida: Corrida | null
  michael: Michael
}
