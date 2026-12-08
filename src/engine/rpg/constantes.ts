// Constantes do mundo do RPG. Mudou uma → sobe VERSAO_MUNDO e atualiza o golden master.
export const VERSAO_MUNDO = 'rpg-36'

export const TICKS_POR_SEGUNDO = 60
export const DT = 1 / TICKS_POR_SEGUNDO

// Ranking por replay: partida acima de 2 h não vale (o servidor refaz cada tick, em etapas). Não é
// regra do mundo: mudar este valor não muda o golden master nem a VERSAO_MUNDO.
export const TICKS_MAX_RPG = 2 * 60 * 60 * TICKS_POR_SEGUNDO

// 3,6 m/s: passo de caminhada rápida, para atravessar a rua (104 m) em ~29 s.
export const VEL_ANDAR = 3.6 / TICKS_POR_SEGUNDO

// Correndo (botão de correr segurado): 6,3 m/s, 1,75× o andar.
export const VEL_CORRER = 6.3 / TICKS_POR_SEGUNDO

// Quanto a fase do passo avança por tick. Correndo, a perna gira mais rápido, mas não 1,75×:
// passada mais longa também conta, e a cadência cheia parecia pedalada.
export const PASSO_ANDANDO = 1
export const PASSO_CORRENDO = 1.45

// 1/√2 escrito à mão: Math.sqrt fica fora do motor (CLAUDE.md, "Regras técnicas").
export const FATOR_DIAGONAL = 0.7071067811865476

// Meio lado do quadrado de colisão do jogador e dos NPCs.
export const RAIO_JOGADOR = 0.3
export const RAIO_NPC = 0.35

// Distância máxima (da borda do jogador à borda do elemento) para o A valer.
export const ALCANCE_INTERACAO = 0.9

// Figurantes (gente andando à toa). Pessoa a 1,3 m/s; patinete elétrico a 4,8 m/s.
export const SEMENTE_PADRAO = 20261113
export const VEL_FIGURANTE = 1.3 / TICKS_POR_SEGUNDO
export const VEL_PATINETE = 4.8 / TICKS_POR_SEGUNDO
export const PASSO_FIGURANTE = 0.55
export const RAIO_FIGURANTE = 0.28
// Parada ao chegar, em ticks (0,5 a 3 s a pé; o patinete quase não para).
export const ESPERA_FIGURANTE_MIN = 30
export const ESPERA_FIGURANTE_MAX = 180
export const ESPERA_PATINETE_MIN = 6
export const ESPERA_PATINETE_MAX = 40
// Quem atravessa na faixa de pedestre espera na calçada de 3 a 8 s antes de voltar.
export const ESPERA_TRAVESSIA_MIN = 180
export const ESPERA_TRAVESSIA_MAX = 480
// Trajeto que passa disso (preso atrás de um móvel) desiste e sorteia outro alvo.
export const TICKS_MAX_TRAJETO = 600
// Tentativas de achar lugar livre ao nascer ou ao sortear o alvo.
export const TENTATIVAS_LUGAR = 12

// Atropelado por patinete: cai (0,25 s), fica no chão (1,25 s) e levanta (0,5 s), sem controle.
// O tranco arrasta o jogador no sentido do patinete, freando em TICKS_ARRASTO:
// EMPURRAO_PATINETE · (TICKS_ARRASTO + 1) / 2 ≈ 0,84 m no total.
export const TICKS_CAINDO = 15
export const TICKS_NO_CHAO = 75
export const TICKS_LEVANTANDO = 30
export const TICKS_TOMBO = TICKS_CAINDO + TICKS_NO_CHAO + TICKS_LEVANTANDO
export const TICKS_ARRASTO = 20
export const EMPURRAO_PATINETE = 0.08
// Depois de levantar, 1,5 s em que outro patinete passa direto: sem tombo em cadeia.
export const TICKS_INVULNERAVEL = 90
// O piloto se assusta: para e balança por 0,75 s antes de seguir.
export const TICKS_SUSTO_PATINETE = 45

// Soco: puxa o braço (TICKS_SOCO_IMPACTO − 1 ticks), acerta no tick TICKS_SOCO_IMPACTO e recolhe
// até TICKS_SOCO (0,3 s). Parado enquanto soca. Outro soco só TICKS_RECARGA_SOCO depois do primeiro.
export const TICKS_SOCO_IMPACTO = 9
export const TICKS_SOCO = 18
export const TICKS_RECARGA_SOCO = 30
// Alcance do centro do jogador ao centro do alvo, num leque de 120° à frente (cos 60° = 0,5).
export const ALCANCE_SOCO = 1
export const COS_LEQUE_SOCO = 0.5

// Cartões Ultra Blue escondidos pelo mapa, um por esconderijo, sorteados a cada partida.
export const TOTAL_CARTOES = 26

// Caneta de Mounjaro (a mesa da rosquinha, no escritório do PAN): o jogador fica fino por 4 s.
// Só depois disso a mesa volta a ser alvo do A e a caneta pode ser achada de novo.
export const TICKS_CANETA = 4 * TICKS_POR_SEGUNDO

// Balões que caem ao fechar um quadro de entregas. Poucos por desempenho no celular: cada um é
// uma malha no desenho. Passou de MAX_BALOES, o mais antigo some.
export const BALOES_POR_FESTA = 8
export const MAX_BALOES = 24
export const RAIO_BALAO = 0.22
// Nascem acima do jogador, espalhados num quadrado de 2 × ESPALHAR_BALOES de lado.
export const ESPALHAR_BALOES = 1.6
export const ALTURA_SOLTURA_MIN = 2.4
export const ALTURA_SOLTURA_MAX = 3.4
// Queda: gravidade fraca e velocidade máxima baixa (o balão desce devagar, como balão de ar).
export const GRAVIDADE_BALAO = 0.0006
export const QUEDA_MAX_BALAO = 0.015
// Empurrão: o jogador andando encosta num balão até ALTURA_EMPURRAO e ele sai voando na direção
// do passo e sobe (pico ≈ IMPULSO² / (2 · GRAVIDADE) ≈ 1,2 m), freando no ar e mais no chão.
export const ALTURA_EMPURRAO = 1.6
export const VEL_EMPURRAO_BALAO = 0.07
export const IMPULSO_BALAO = 0.038
export const ATRITO_AR_BALAO = 0.97
export const ATRITO_CHAO_BALAO = 0.8
// Abaixo disso (m/tick), a velocidade vira zero: o balão parado não fica deslizando para sempre.
export const VEL_MIN_BALAO = 0.0005

// Futebol. A bola rola com atrito (ATRITO_BOLA por tick, mais o freio constante FREIO_BOLA, que
// para logo a bola lenta sem encurtar muito o chute), quica (perde QUIQUE_BOLA da velocidade) em traves, redes,
// sólidos e bordas do mapa, e volta ao centro TICKS_VOLTA_GOL depois do gol ou TICKS_VOLTA_FORA
// depois de sair do campo.
export const RAIO_BOLA = 0.2
export const ATRITO_BOLA = 0.992
export const FREIO_BOLA = 0.0022
export const VEL_MIN_BOLA = 0.002
export const QUIQUE_BOLA = 0.6
// Dentro do gol a rede segura a bola: quase não volta.
export const QUIQUE_REDE = 0.1
// Chute com potência: apertar o R (com a bola a ALCANCE_CHUTE, medido no maior eixo) começa a
// carga, que sobe um por tick até TICKS_CARGA_CHUTE (1 s) enquanto o R fica segurado; soltar
// chuta. A potência (carga ÷ TICKS_CARGA_CHUTE) leva a velocidade de VEL_CHUTE_MIN (18 m/s, o
// toque curto) a VEL_CHUTE_MAX (45 m/s). Acima de POTENCIA_SUBIDA a bola sai do chão, até
// VY_CHUTE_MAX na carga cheia: aí sobe uns 3 m e, de longe, passa por cima do travessão. Parado
// enquanto chuta, como no soco; a bola sai no tick TICKS_CHUTE_IMPACTO se ainda estiver por perto.
export const TICKS_CARGA_CHUTE = 60
export const VEL_CHUTE_MIN = 0.3
export const VEL_CHUTE_MAX = 0.75
export const POTENCIA_SUBIDA = 0.45
export const VY_CHUTE_MAX = 0.15
export const ALCANCE_CHUTE = 1
// No impacto a bola pode ter rolado um pouco (vinha sendo conduzida): o alcance ali é maior.
export const ALCANCE_IMPACTO_CHUTE = 1.5
export const TICKS_CHUTE_IMPACTO = 6
export const TICKS_CHUTE = 22
// Velocidade com que a Livia empurra a bola que conduz, em relação ao passo dela.
export const FATOR_CONDUCAO = 1.2
// Bola presa no pé: andando com a bola a ALCANCE_DOMINIO (maior eixo) e baixa (até
// ALTURA_DOMINIO), ela vai a cada tick com a velocidade do jogador mais PUXAO_PE da distância até
// o ponto DIST_PE à frente dele, no sentido em que anda, no máximo PUXAO_MAX por tick em cada
// eixo: virou, ela passa para a frente do pé no sentido novo em poucos ticks, sem disparar. Bola
// mais rápida que VEL_MAX_DOMINIO (um chute passando) não gruda. Depois de um toque da Livia, o pé
// solta a bola por TICKS_BOLA_SOLTA, senão o roubo nunca pegava.
export const ALCANCE_DOMINIO = 0.85
export const ALTURA_DOMINIO = 0.3
export const DIST_PE = 0.5
export const PUXAO_PE = 0.5
export const PUXAO_MAX = 0.12
export const VEL_MAX_DOMINIO = 0.25
export const TICKS_BOLA_SOLTA = 30
// Altura da bola (y, do chão ao pé da bola): cai com GRAVIDADE_BOLA (9,8 m/s²) e, no ar, perde só
// ATRITO_AR por tick. No chão, quica devolvendo QUIQUE_CHAO da velocidade vertical e ATRITO_QUIQUE
// da horizontal; abaixo de VY_MIN_QUIQUE, para de quicar e rola. O chute e a condução só pegam a
// bola baixa (até ALTURA_PE).
export const GRAVIDADE_BOLA = 9.8 / (TICKS_POR_SEGUNDO * TICKS_POR_SEGUNDO)
export const ATRITO_AR = 0.997
export const QUIQUE_CHAO = 0.55
export const ATRITO_QUIQUE = 0.8
export const VY_MIN_QUIQUE = 0.02
export const ALTURA_PE = 0.5
// Travessão: a bola só é gol passando inteira por baixo dele (y + 2 × RAIO_BOLA). Por cima, saiu
// pela linha de fundo e volta ao centro depois de TICKS_VOLTA_POR_CIMA (o tempo de vê-la cair e
// quicar atrás do gol).
export const ALTURA_TRAVESSAO = 2
export const TICKS_VOLTA_POR_CIMA = 300
export const TICKS_VOLTA_GOL = 150
export const TICKS_VOLTA_FORA = 60

// Carros da avenida: 25 km/h, chegam a essa velocidade em ~1,5 s. Freiam aos poucos a partir de
// DIST_FREIO do que estiver à frente (jogador, pedestre, bola, outro carro) e param a DIST_PARADA,
// sem nunca encostar; no fim da frenagem chegam devagar (VEL_APROXIMACAO) em vez de rastejar.
// MARGEM_FAIXA conta quem está na beira da faixa, entrando nela, como já dentro.
export const COMPRIMENTO_CARRO = 4.2
export const LARGURA_CARRO = 1.8
export const VEL_CARRO = 7 / TICKS_POR_SEGUNDO
export const ACEL_CARRO = VEL_CARRO / 90
export const VEL_APROXIMACAO = 0.02
export const DIST_FREIO = 6
export const DIST_PARADA = 1.2
export const MARGEM_FAIXA = 0.5
// Fora do mapa, o carro segue até MARGEM_FORA além da borda e reaparece do outro lado.
export const MARGEM_FORA = 12
// Buzina quando freia pelo jogador vindo a mais de metade da velocidade; no máximo uma a cada 2 s.
export const TICKS_ENTRE_BUZINAS = 120

// Manifestantes do MASP: atrás do jogador, a 3,3 m/s (um pouco menos que o andar, então ficam para
// trás de quem anda e alcançam quem para; correndo, ele os deixa). Voltam para o vão sem pressa.
export const VEL_MANIFESTANTE = 3.3 / TICKS_POR_SEGUNDO
export const VEL_MANIFESTANTE_VOLTA = 1.6 / TICKS_POR_SEGUNDO
// Travado num obstáculo, o manifestante anda de lado por estes ticks antes de tentar reto de novo.
export const TICKS_DESVIO_MANIFESTANTE = 15

// Livia, a NPC do campo (livia.ts). Corre a 4,8 m/s: alcança quem anda conduzindo (3,6 m/s) e fica
// para trás de quem corre (6,3 m/s). Volta para a meta trotando.
export const VEL_LIVIA = 4.8 / TICKS_POR_SEGUNDO
export const VEL_LIVIA_TROTE = 2.4 / TICKS_POR_SEGUNDO
export const RAIO_LIVIA = 0.3
// Centro dela ao centro da bola, no maior eixo: toca (rouba ou conduz) e defende (se estica um pouco).
export const ALCANCE_TOQUE_LIVIA = 0.55
export const ALCANCE_DEFESA_LIVIA = 0.7
// Sai para roubar com o jogador a até DIST_PRESSAO da bola; bola solta a até DIST_BOLA_SOLTA dela,
// pega mesmo sem ninguém perto. Conduzindo, a bola a mais de DIST_PERDEU dela é posse perdida.
export const DIST_PRESSAO = 5
export const DIST_BOLA_SOLTA = 3
export const DIST_PERDEU = 2.5
// Chuta para o gol quando a bola está a até DIST_CHUTE_LIVIA da linha, mirando o canto longe do
// jogador; o chute dela (20 m/s) é mais fraco que o do jogador.
export const DIST_CHUTE_LIVIA = 10
export const VEL_CHUTE_LIVIA = 0.34
export const MIRA_LIVIA = 1.7
// Bola do jogador mais rápida que isso é chute: ela defende em vez de roubar. Reage TICKS_REACAO_LIVIA
// depois do chute (0,25 s) e não alcança o canto: é vencível. A defesa devolve REBOTE_LIVIA da velocidade.
export const VEL_DEFESA_MIN = 0.2
export const TICKS_REACAO_LIVIA = 15
export const REBOTE_LIVIA = 0.3
export const TICKS_RECARGA_LIVIA = 40
// Ela alcança a bola até ALTURA_DEFESA_LIVIA (pulando, com os braços) e só toca com o pé a bola
// até ALTURA_PE. O chute que vai cruzar a linha por cima do travessão ela deixa passar.
export const ALTURA_DEFESA_LIVIA = 2.1
// Sem lance, espera a DIST_GUARDA da bola, entre ela e o gol que defende; com a bola perto do gol,
// na meta, RECUO_LIVIA à frente da linha, entre as traves.
export const DIST_GUARDA = 4
export const RECUO_LIVIA = 1.8

// Roda de bobinho (roda.ts): a Livia pegou a bola e os três companheiros fazem a roda em volta do
// jogador, nas quatro vagas de um losango de RAIO_RODA (vizinhas a ~4,9 m, opostas a 7 m), com o
// centro a pelo menos MARGEM_RODA das linhas. O passe sai a VEL_PASSE (18 m/s, mais que o pé do
// jogador prende) e, por TICKS_PASSE_SOLTO, nem o pé do jogador o prende nem conta roubada (é a
// bola saindo do pé de quem passa). Quem recebe segura TICKS_SEGURAR_RODA (0,75 s) antes de
// passar; com o jogador a até DIST_PRESSAO_RODA da bola, só TICKS_MIN_SEGURAR (0,13 s). Roubada é o
// jogador de pé chegar a ALCANCE_ROUBO da bola (maior eixo, bola baixa, fora do passe solto), no
// meio do passe ou no pé de quem a segura; o pé do jogador prendendo a bola parada também acaba
// nisso. Medido com bots em 40 partidas: correndo atrás da bola, rouba em ~45%; correndo para
// quem vai receber, ~65%; andando ou parado, nunca. Depois de TOQUES_RODA passes recebidos, a
// bola vai para a Livia e ela parte para o gol. Roubou, a Livia fica TICKS_RECARGA_ROUBO sem tocar
// na bola, para o jogador sair. Pronto para receber é estar a até DIST_PRONTO da vaga.
export const RAIO_RODA = 3.5
export const MARGEM_RODA = 3
export const VEL_PASSE = 0.3
export const TICKS_PASSE_SOLTO = 12
export const TICKS_SEGURAR_RODA = 45
export const TICKS_MIN_SEGURAR = 8
export const DIST_PRESSAO_RODA = 2
export const ALCANCE_ROUBO = 0.6
export const TOQUES_RODA = 10
export const TICKS_RECARGA_ROUBO = 90
export const DIST_PRONTO = 1.2
export const RAIO_COMPANHEIRO = 0.3

// Bote (mundo.ts, desarme em roda.ts): o R sem a bola no pé estica a perna. O jogador desliza
// VEL_BOTE por tick até TICKS_BOTE_ESTICA e, de TICKS_BOTE_INICIO a TICKS_BOTE_FIM, rouba a bola
// baixa a até ALCANCE_BOTE do centro dele (maior eixo), mesmo no passe solto e no pé de quem
// conduz: na roda, da Livia correndo para o gol ou do companheiro que segura. Acaba em
// TICKS_BOTE e só se repete TICKS_RECARGA_BOTE depois. Com o R segurado sem a bola, o jogador
// corre sozinho para a bola (até DIST_PERSEGUIR) e dá o bote quando ela chega a DIST_AUTO_BOTE
// e está em disputa. Medido em 60 rodas (tests/rpg.bote.test.ts): segurando o R parado, rouba
// antes dos dez toques em 48 (80%), em 1,65 s em média; atrás da Livia correndo para o gol, em
// ~1 de 3. A janela do bote respeita o passe solto da roda (senão o primeiro passe, ao lado do
// jogador, saía roubado quase sempre), mas não o `solta` da condução da Livia.
export const VEL_BOTE = 0.15
export const TICKS_BOTE_ESTICA = 8
export const TICKS_BOTE_INICIO = 3
export const TICKS_BOTE_FIM = 10
export const TICKS_BOTE = 20
export const TICKS_RECARGA_BOTE = 20
export const ALCANCE_BOTE = 0.95
export const DIST_AUTO_BOTE = 1.5
export const DIST_PERSEGUIR = 15

// Placar do jogo "Lívia vs Você" (bola.ts): quem fizer GOLS_PARA_VENCER primeiro vence. No fim do
// jogo a bola espera TICKS_FIM_DE_JOGO (a tela mostra a vitória ou a derrota) e, quando volta ao
// centro, o placar zera.
export const GOLS_PARA_VENCER = 5
export const TICKS_FIM_DE_JOGO = 240

// Goleiros (goleiros.ts), um em cada gol, RECUO_GOLEIRO à frente da linha, acompanhando a bola em
// z a VEL_GOLEIRO. Cada bola que entra na frente dele indo para dentro do gol (entre as traves e
// por baixo do travessão) é defendida com CHANCE_DEFESA_GOLEIRO, sorteada no `estado.rng`. A defesa
// devolve a bola para o campo com REBOTE_GOLEIRO da velocidade, no mínimo VEL_MIN_REBOTE_GOLEIRO.
// Depois de defender ou de sofrer o gol, fica TICKS_MERGULHO_GOLEIRO no chão do mergulho.
export const CHANCE_DEFESA_GOLEIRO = 0.5
export const TICKS_MERGULHO_GOLEIRO = 30
export const RECUO_GOLEIRO = 0.4
export const RAIO_GOLEIRO = 0.3
export const VEL_GOLEIRO = 3.5 / TICKS_POR_SEGUNDO
export const REBOTE_GOLEIRO = 0.35
export const VEL_MIN_REBOTE_GOLEIRO = 0.15

// Michael, o NPC homenagem (michael.ts): na rua corre como o jogador correndo; dentro, anda como
// ele andando. Para TICKS_PARADA_MICHAEL (4 s) diante de cada esconderijo com cartão. O caminho sai
// de uma grade de CELULA_MICHAEL de lado; a faixa dos carros custa CUSTO_FAIXA_MICHAEL por célula,
// então ele atravessa a avenida em vez de correr por ela. Parado TICKS_TRAVADO_MICHAEL querendo
// andar (um carro de frente), anda de lado por TICKS_DESVIO_MICHAEL.
export const RAIO_MICHAEL = 0.3
export const VEL_MICHAEL_CORRENDO = VEL_CORRER
export const VEL_MICHAEL_ANDANDO = VEL_ANDAR
export const TICKS_PARADA_MICHAEL = 4 * TICKS_POR_SEGUNDO
export const CELULA_MICHAEL = 0.2
export const CUSTO_FAIXA_MICHAEL = 6
export const TICKS_TRAVADO_MICHAEL = 30
export const TICKS_DESVIO_MICHAEL = 20
// O A no Michael (o grito): da borda do jogador à borda dele, o dobro do A normal, porque ele corre.
export const ALCANCE_MICHAEL = 1.8
// Largura do boneco de braço a braço (personagem.ts: braços em ±0,34 m, com 0,15 m de largura).
export const LARGURA_BONECO = 0.83
// O Michael para a uns 4 bonecos lado a lado do esconderijo (da borda dele à borda do objeto),
// para não entregar onde está o cartão. Onde não cabe, para o mais longe que der.
export const DIST_PARADA_MICHAEL = 4 * LARGURA_BONECO

// Corrida de patinetes em volta do quarteirão (corrida.ts). Três voltas de ~216 m. Contagem de
// 3 s no grid; o patinete do jogador chega a 8,5 m/s em ~1 s e, solto o direcional, freia em
// ~0,5 s. O turbo (Shift ou »): 1,5× por 2,5 s e recarga de 15 s depois de acabar.
export const VOLTAS_CORRIDA = 3
export const RIVAIS_CORRIDA = 10
export const TICKS_LARGADA = 3 * TICKS_POR_SEGUNDO
export const VEL_PATINETE_CORRIDA = 8.5 / TICKS_POR_SEGUNDO
export const ACEL_PATINETE = VEL_PATINETE_CORRIDA / 60
export const FREIO_PATINETE = VEL_PATINETE_CORRIDA / 30
export const FATOR_TURBO = 1.5
export const TICKS_TURBO = 150
export const TICKS_RECARGA_TURBO = 15 * TICKS_POR_SEGUNDO
// Rivais: velocidade máxima de cada um, pela ordem de entrada no grid (m/s). Um pouco abaixo do
// jogador, que ainda tem o turbo; os rivais também usam o turbo, nas retas.
export const VEL_RIVAIS = [8.3, 7.6, 8.1, 7.8, 8.4, 7.5, 8.0, 7.7, 8.2, 7.9].map((v) => v / TICKS_POR_SEGUNDO)
// Desvio dos rivais: olham VISAO_RIVAL metros à frente; com carro ou pedestre no caminho, andam de
// lado a VEL_DESVIO e freiam até FATOR_FREIO_DESVIO da velocidade. A linha deles fica a até
// LIMITE_LATERAL do centro da rua, e volta para a preferida a VEL_VOLTA_LINHA por tick.
export const VISAO_RIVAL = 9
export const VEL_DESVIO = 5 / TICKS_POR_SEGUNDO
export const FATOR_FREIO_DESVIO = 0.6
// Obstáculo a menos de DIST_FREIO_PERTO: freia até FATOR_FREIO_PERTO enquanto sai da frente.
export const DIST_FREIO_PERTO = 3
export const FATOR_FREIO_PERTO = 0.25
export const MARGEM_DESVIO = 0.35
export const LIMITE_LATERAL = 2.4
// Raspão de lado num carro ou pedestre, até esta folga (m), não derruba do patinete.
export const RASPAO_CORRIDA = 0.18
export const VEL_VOLTA_LINHA = 0.01
// Turbo do rival só com a pista livre por pelo menos isto à frente.
export const RETA_PARA_TURBO = 15
