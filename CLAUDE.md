# Game Template

Base para jogos 2D web (PWA) com casca Android, motor determinístico e ranking por replay. Veio
do Hora do Banho, sem nada daquele jogo: o que roda hoje é um **jogo de exemplo** (um quadrado
que corre sozinho, pula blocos e vãos e pega moedas), só para exercitar o motor, as telas, o
áudio, a carga de arte e os testes. Jogo novo substitui o exemplo e mantém a base.

Como começar um jogo novo e **a lista do que renomear**: [`README.md`](README.md).

> **Antes de qualquer coisa:** o Claude abre PR e para. Merge, deploy e mudança em produção
> são sempre do André — ver
> [Merge, deploy e produção](#merge-deploy-e-produção-são-do-andré--nunca-do-claude).

> As regras de processo deste arquivo vêm de erros reais que custaram caro no THE IMMORTAL e no
> Hora do Banho. Campos entre `[colchetes]` são para o jogo novo preencher.

---

## Stack

- **Frontend:** React 19 + Vite 7 + TypeScript. O RPG isométrico desenha em 3D com three.js
  (WebGL, `src/features/rpg/cena3d/`); o jogo de exemplo, em Canvas 2D
- **Design system:** [a definir pelo jogo]. Até lá, tokens em `src/estilos/tokens.css` e o botão
  base `.botao` em `src/estilos/global.css`.
- **Backend:** Supabase — projeto `Game` (org Banco Pan Veículos), região `us-west-2`,
 `zzjqrfcrshijaevqsmgl` (`https://zzjqrfcrshijaevqsmgl.supabase.co`). O build do
  Workers Builds lê `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` das variáveis de build
  do Worker no painel; sem elas, o site sai sem ranking e nada acusa.
- **Hospedagem:** Cloudflare Workers static assets, Worker `game` em `wrangler.jsonc`
  (`game.andre-garbeline.workers.dev`), com `not_found_handling: "404-page"`. Um fallback que responde `200 text/html`
  para qualquer caminho também responde assim para `/assets/<hash>.js` de um deploy antigo, e o
  `import()` do chunk falha com erro de MIME em vez de 404; o app não tem router, então `404-page`.
  Publica pelo **Workers Builds** (integração Git do Cloudflare), a cada push na `main`: build
  `npm ci && npm run build`, deploy `npx wrangler deploy`. O CI do GitHub só verifica, não publica.
  O `name` do `wrangler.jsonc` tem que ser igual ao do Worker no painel, senão o build é recusado.
  Build que falha deixa o site parado na última versão, sem aviso para o jogador: o PR mergeado
  não aparece no ar e o painel continua mostrando o deploy anterior. `workers_dev` é `true` porque
  o dono ligou a URL no painel; o deploy aplica o valor do arquivo, então `false` aqui desliga a URL.
  Build do Workers Builds que falha sem mudança de dependência (nem `package.json`, nem
  `package-lock.json`, nem Node) se refaz com um novo merge na `main`: é o push que dispara o build.
  Deploy manual pelo painel não substitui o build pelo Git: publica fora do caminho de merge, e o
  próximo push sobrescreve o que ele subiu.
- **API:** Supabase Edge Functions (`supabase/functions/`), na mesma região do banco.
- **Testes:** Vitest, com golden master no motor
- **Lint:** oxlint
- **PWA:** `vite-plugin-pwa`, `registerType: 'autoUpdate'`, tudo no precache (roda offline)
- **Cascas das lojas:** `android/` (Kotlin + WebView própria). Ver [Lojas e anúncios](#lojas-e-anúncios)
  e `android/README.md`. **Não usar TWA:** sem ponte JS, no THE IMMORTAL tudo virou parâmetro de
  URL e intent sem resposta. O sabor `producao` carrega o site publicado e é o único que vai pra
  Play; o `local` (só debug) embute o `dist/` para testar sem site.

Comunicação e nomes de arquivo/função em **português**. Comentário explica *por quê*, não *o quê*.

---

## Estrutura

```
src/
├─ configuracao.ts  ID_JOGO: prefixo do localStorage e nome do IndexedDB
├─ engine/          motor do jogo — puro, determinístico (ver "Motor do jogo"); engine/rpg/ é o mundo do RPG
├─ data/            ranking (Supabase), id do jogador, recorde, preferências
├─ features/
│  ├─ carregamento/ primeira tela: barra de carregamento (load fake, espera a carga da arte)
│  ├─ orientacao/   pedido de girar o celular (Lottie)
│  ├─ jogador/      tela do nome de quem vai jogar (o nome do ranking)
│  ├─ home/         tela inicial (Jogar, configurações, ranking)
│  ├─ rpg/          RPG isométrico: TelaSelecao, TelaRpg, controlador, controles, cena 3D, paleta e slots de arte
│  ├─ jogo/         jogo de exemplo (fora do fluxo): controlador, controles, desenho, carga de arte, TelaJogo
│  ├─ ranking/      formulário de nome no fim e painel do top 10
│  ├─ configuracoes/ janela com o switch da música
│  ├─ compartilhar/ janela com o QR Code do jogo (ícone da home)
│  ├─ musica/       tocador de trilhas em loop (Web Audio)
│  ├─ som/          AudioContext único e efeitos sonoros
│  └─ navegacao/    voltar nativo em camadas
├─ components/      componentes burros, sem conhecimento de domínio (direcional e botão de toque)
├─ i18n/            detecção de idioma e init do i18next
├─ locales/         copy da UI, {pt,en,es}/<namespace>.json
scripts/            bot e simulação headless
tests/              golden master e regras do motor, ranking, locales, fronteiras
supabase/           migrations versionadas e functions/
android/            casca da Play
PRD/                especificações de produto do jogo (a escrever)
docs/ASSETS.md      que imagens desenhar para o RPG, com nome, proporção e pasta
```

O que é do **jogo de exemplo** (trocar num jogo novo): `src/engine/moldes.ts`, as constantes de
balanceamento e a física em `src/engine/`, `src/features/jogo/desenho/`, `src/features/jogo/arte/`
(menos `carregarArte.ts`), `src/features/musica/trilhasExemplo.ts`, `src/features/som/efeitosSonoros.ts`,
a copy em `src/locales/` e os snapshots em `tests/__snapshots__/`.

---

## Motor do jogo

Regras do motor ficam **nesta seção**. Regra de motor espalhada por outras seções é regra que
alguém deixa de ler. Versão atual das regras: `VERSAO_REGRAS = 'exemplo-1'`.

### O jogo de exemplo, como o motor vê

- Mundo 2D lateral, uma linha de corrida com altura. Unidades: metros e segundos.
- O jogador (quadrado de `JOGADOR_LADO`) corre sozinho; a única ação é **pular** (só do chão).
  Velocidade `v(d) = VEL_MAX - (VEL_MAX - VEL_INICIAL)·VEL_K/(VEL_K + d)`: cresce rápido no começo
  e se aproxima do teto sem passar. A dificuldade sobe também pelos degraus de `nivelEm`.
- Elementos (`src/engine/tipos.ts`): `bloco` (bater de frente encerra; dá para pousar em cima),
  `vao` (sem chão; cair encerra) e `moeda` (pontos). Moldes da pista em `src/engine/moldes.ts`,
  sorteados pela seed em `gerador.ts`.
- **Fim:** `batida` ou `queda`. **Pontuação:** `metros·PONTOS_POR_METRO + moedas·PONTOS_MOEDA`.

### O RPG isométrico (o que o Jogar abre hoje)

Protótipo de RPG: o jogador anda pela Avenida Faria Lista (104 m), entra em dois bancos lado a lado
(o Banco PAN, à esquerda, e o BTG Pactual) e numa loja de veículos; depois deles há o feirão de
seminovos Mobiauto, a céu aberto (sem porta: é parte da cena `rua`), o MASP e uma torre de vidro
e, do outro lado da avenida ("para baixo" na tela, em frente ao feirão e colada no campo de
futebol), a Praça da Baleia, com o monumento. Carros andam
nas duas faixas da avenida e param para quem atravessa.
Cada banco tem duas cenas. BTG: a `agencia` (recepção, totem de senha, mesa do gerente) e, pela
porta do fundo, o `escritorio` (baias com computador, divisória de vidro e área dos designers com
moodboard). PAN (azul e ciano): a `agencia_pan` (recepção, totem, caixas eletrônicos, mesa de
atendimento) e, pela porta do fundo à direita, o `escritorio_pan`, open office tirado da foto
`media/referencias/escritorio-pan.png` na store: bancadas brancas compridas com dois monitores por
lugar e cadeiras de malha (desenhadas dentro do retângulo da `bancada`), carpete escuro, janelões
com vista de prédios, parede azul na lateral e sala de reunião de vidro adesivado com TV.
**O nome é "Avenida Faria Lista"** (trocadilho com a Faria Lima): nome próprio, escrito igual em
pt, en e es, inclusive o "Avenida" (`rpg.cenas.rua` e a placa `rpg.placas.rua`, "Av. Faria Lista").
Porta na parede do fundo de um interior (`z = 0`) é desenhada como porta na parede; nas outras, um
capacho de saída. **Marca BTG Pactual é interna:** antes de ligar a URL pública do Worker, vale a
regra de Cloudflare Access para marcas BTG/Pan.
Versão do mundo: `VERSAO_MUNDO = 'rpg-36'` (rpg-2: botão de correr; rpg-3: banco com agência e
escritório; rpg-4: Faria Lima, feirão e figurantes; rpg-5: patinete derruba o jogador; rpg-6:
soco; rpg-7: cartões Ultra Blue; rpg-8: seleção de personagens; rpg-9: Rogério no elenco; rpg-10: Fernanda no elenco; rpg-11: Banco PAN, rua com 77 m; rpg-12: quadros Entregas 2026 e balões; rpg-13: trocar de personagem no meio da partida; rpg-14: campo de futebol; rpg-15: Dea no elenco; rpg-16: Roman no elenco; rpg-17: mais 13 pessoas do time no elenco; rpg-18: carros na avenida, mobiliário de rua e Praça da Baleia, rua com 104 m; rpg-19: praça ao lado do campo e MASP no lugar da torre ao lado do feirão; rpg-20: 26 cartões em vez de 31; rpg-21: manifestantes no vão do MASP; rpg-22: Camille, Igor, Paraguay, Denise e Renan Martins no elenco; rpg-23: caneta de Mounjaro na mesa da rosquinha, 149 esconderijos; rpg-24: Livia no campo de futebol; rpg-25: bola presa no pé, chute com potência e bola com altura; rpg-26: Filipe Neves no elenco; rpg-27: quarteirão em volta do campo e da praça, prédios na rua da esquerda e corrida de patinetes; estações de patinete deixam de esconder cartão, 146 esconderijos; rpg-28: Thais, Elian, Marcos, Leandro e Roxa no elenco; rpg-29: Michael, o NPC homenagem que passa pelos esconderijos com cartão; rpg-30: grito do Michael pelo A, e não mais pelo toque, e parada a uns 4 bonecos do esconderijo; rpg-31: Thaís (Thata) no elenco; rpg-32: goleiros nos dois gols, Livia atacando só o gol esquerdo e gol contra; rpg-33: onze falas da Livia; rpg-34: Garba, Fábio, Fernanda e Roxa parados ao lado dos quadros de entregas, fora do sorteio de cenas, e o rival da corrida renasce do outro lado da pista se um carro parado estiver em cima; rpg-35: roda de bobinho com três companheiros da Livia e placar até 5 gols; rpg-36: bote pelo R sem a bola e auto-bote com o R segurado) (`src/engine/rpg/constantes.ts`).

- **O motor do mundo** (`src/engine/rpg/`, barrel próprio em `engine/rpg/index.ts`) segue as regras
  técnicas abaixo: passo fixo, só aritmética básica (a diagonal usa `FATOR_DIAGONAL` escrito à
  mão, não `Math.sqrt`), estado puro. Barrel separado porque a Edge Function do ranking importa
  `src/engine/index.ts` só pelo nome do jogador. O ranking é do RPG, pelo menor tempo dos 26
  cartões (ver "Ranking e anti-fraude"); o ícone 🏆 da home liga em `RANKING_NA_HOME`.
- **Mundo plano em metros**: x para a direita da rua, z para a frente da câmera, sem altura no
  motor. `altura`, `visual`, `variante` e `giro` dos elementos são dados de desenho que o motor
  ignora. Mapa em `src/engine/rpg/cenas.ts`: `solidos` (retângulos que bloqueiam), `portas`
  (zonas com `destino`), `npcs` (bloqueiam num quadrado de `RAIO_NPC`) e `decoracoes` (chão).
- **Entrada por tick** (`Entrada`): `dx`/`dz` em −1, 0 ou 1 já em eixos do mundo, `correr`
  enquanto o botão » (ou Shift) está segurado, e `interagir`/`voltar`/`socar`/`chutar` só no tick
  em que o botão desceu (soco: botão do punho ou F/J; chute: botão da bola ou R); `segurarChute`
  enquanto o R ou o botão da bola está segurado (enche a potência; soltar chuta), e entrou no fim
  da `Entrada`; `clicarLivia`
  é o toque ou clique do ponteiro em cima da Livia, que a tela resolve projetando o boneco dela. Velocidades (`VEL_ANDAR`, `VEL_CORRER`) e cadência
  do passo (`PASSO_ANDANDO`, `PASSO_CORRENDO`, somadas em `jogador.fasePasso`) ficam em
  `constantes.ts`; o desenho só lê `fasePasso` e `correndo`. O d-pad é da tela: "cima" é andar
  para −x e −z, e quem converte é `direcaoNoMundo` (`src/features/rpg/direcao.ts`), não o motor.
- **Teclas do computador** moram em `src/features/rpg/teclas.ts` (`TECLAS`, `TECLAS_DIRECAO`):
  o `useControlesRpg` lê o teclado por elas e o HUD escreve as teclas **dentro** dos botões de
  toque, no lugar da letra, do símbolo e do ícone: "Espaço" e "E" no A, "Esc" e "Q" no B, "F" e
  "J" no soco, "Shift" no », "R" no chute (segurado, como o botão da bola), "Esc" na pausa, "C" na troca de personagem, "W ↑",
  "A ←", "S ↓" e "D →" no lugar das setas do direcional, e "Espaço" no aviso de ação. Duas teclas
  vão uma por linha, menores (`--texto-tecla-botao-duas`). Com teclas, a arte do slot do botão
  também sai, porque ela traz a letra do toque desenhada. O `aria-keyshortcuts` lista todas as
  teclas. Tecla nova entra só em `teclas.ts`; o nome do Espaço é traduzido (`rpg.teclas.espaco`).
  **Só com teclado** (`useTemTeclado`): começa ligado com hover e ponteiro fino (mouse, trackpad),
  qualquer tecla liga e um toque na tela desliga. **Sem teclado (celular), os botões continuam
  com a letra, o símbolo ou o ícone de sempre**: botão sem nada não diz o que faz.
- **HUD com cara de game** (`tela-rpg.css`, `BotaoToque`, `DirecionalToque`): toda peça do HUD
 (placa da cena, contador de cartões, botões do topo, prompt de ação, avisos e diálogo) usa o
 mesmo painel: degradê escuro, moldura dourada com contorno escuro por fora, brilho em cima e
 sombra por dentro embaixo; texto em `--fonte-display` com contorno (`--sombra-texto-hud`, um
 `text-shadow` em oito direções, porque `-webkit-text-stroke` come a letra por dentro). Cores e
 medidas são tokens `--cor-hud-*`, `--borda-hud`, `--profundidade-botao` e `--contorno-texto`;
 `--sombra-texto-hud` é declarada de novo na `.moldura-tela` porque o `var()` dentro de um token
 se resolve onde ele é declarado. Botão tem espessura embaixo (`--profundidade-botao`) e afunda
 quando apertado, **pelo toque ou pela tecla**: `useTeclasApertadas` (só desenho, não age; o
 `useControlesRpg` continua sendo quem age) segue as teclas seguradas por `oQueATeclaAperta`
 (`teclas.ts`) e passa `apertadoFora`/`ligadosFora` aos componentes. O prompt de ação fica acima
 da fileira de botões, e não colado no fundo, para não encostar no » nem no A. O contador pula
 e solta um "+1" pelo aviso do achado (`aviso.achou`), não pelo número: o HUD monta de novo
 quando o quadro fecha, e pular de novo ali seria cartão que não existe. Slot de arte do HUD
 continua tirando o painel (`--arte`). Não há componente de HUD de jogo no Orquestra.
 **O HUD tem escala própria, menor** (bloco `.moldura-tela .tela-rpg__hud` em `tokens.css`,
 uns dois terços da das telas): espaços, textos, borda, botões e direcional são redefinidos ali,
 e a pausa, a troca de personagem e a modal ficam com a escala normal. Num HUD grande, a
 moldura dourada tampava a rua. Texto e botões têm piso em px (`--texto-hud-minimo`,
 `--botao-acao-minimo`…), porque no celular deitado `--px` é ~0,54. O botão desenhado pode ser
 menor que o dedo, mas a área de toque não: um `::after` invisível cresce até `--toque-minimo`
 (44 px), descontada a borda.
 **As telas fora do jogo usam o mesmo visual, na escala normal**: a home (o Jogar embaixo do logo,
 sem a ajuda das teclas, o ⚙ e o compartilhar), a janela de configurações (com o switch: trilho afundado e pino
 claro com espessura, que afunda ao apertar), a seleção de personagens e o menu da pausa. Peças
 compartilhadas em `global.css`: `.painel-hud` (o painel), `.texto-hud` (fonte display com
 contorno) e o modificador `.botao--hud` do `.botao` (secundário no painel, `--primario` laranja;
 espessura de `--profundidade-botao` que some no `:active`). Tudo com os tokens `--cor-hud-*`; a
 escala reduzida continua só dentro de `.tela-rpg__hud`. A folha da tela pode carregar antes ou
 depois do `global.css` (o RPG é chunk à parte), então override de cor ou fundo dessas peças
 usa classe dupla (`.texto-hud.tela-home__dica`).
- **Compartilhar** (`src/features/compartilhar/`): o ícone embaixo do ⚙ da home abre uma janela
 com o QR Code do jogo de um lado e "Jogue e divirta-se" (`compartilhar.mensagem`) do outro. O
 QR é gerado no aparelho pelo `uqr` (versão pinada, sem rede: roda offline), com correção M e
 margem clara de quatro módulos (`MARGEM_QR`), preto no branco puro (`--cor-qr-*`), para a câmera
 ler de longe. O endereço é a origem do site em runtime (`enderecoDoJogo`); localhost, `file:` e
 a origem do sabor `local` da casca (`appassets.androidplatform.net`) só abrem neste aparelho e
 caem no `ENDERECO_PUBLICO`. `tests/compartilhar.test.ts` decodifica o QR (jsQR) e confere a URL.
- **Elenco jogável** (`ELENCO` em `src/engine/rpg/elenco.ts`): depois do Jogar, a `TelaSelecao`
  (`src/features/rpg/screens/TelaSelecao/`) mostra um card por personagem e o escolhido em 3D num
  palco (`cena3d/vitrine.ts`); o id vai para `criarMundo(semente, personagem)` e fica em
  `estado.personagem`. Hoje: **Rici** (tudo preto, tatuagens nos braços) e **Garba** (careca,
  barba, óculos, camiseta vinho da Vans, jeans claro, relógio; foto em
  `media/referencias/personagem-garba.jpg` na store) e **Rogério** (cabelo curto grisalho, barba
  por fazer, óculos transparentes, camiseta preta com estampa de chamas laranja e azul-petróleo,
  jeans escuro, relógio, tatuagem pequena no braço direito; foto em
  `media/referencias/personagem-rogerio.png`) e **Fernanda** (cabelo até o ombro, castanho-claro
  com mechas loiras; regata branca com babado de renda no decote e na barra; calça azul-marinho;
  brincos; foto em `media/referencias/personagem-fernanda.png`) e **Dea** (Andrea Borba,
  responsável pelo B2B do go!PAN: cabelo longo e liso, loiro com raiz castanha; sorriso largo;
  jaqueta utilitária verde-oliva aberta sobre blusa branca; unhas vermelhas; foto em
  `media/referencias/personagem-dea.png`) e **Roman** (responsável pelo B2C de Veículos: cabelo
  curto castanho-escuro, camisa social azul-clara de manga longa com botões e logo pequeno no
  peito, calça escura; foto em `media/referencias/personagem-roman.png`) e mais 13 pessoas do
  time tiradas das fotos do Figma (**Nath, Day, Bruno, Wesley, Bob, Ju, Fábio, Pedro, Allexis,
  Thamis, Renan, Fernando e Barranqueiro**; foto de cada uma em
  `media/referencias/personagem-<id>.png`). Os textos dessas 13 vêm do Figma, reescritos só onde
  passavam do limite. Depois entrou a **Camille** (cabelo preto, liso, abaixo do ombro e
  repartido ao meio; batom vermelho; brincos dourados; blazer marrom-acinzentado aberto sobre
  blusa preta; foto em `media/referencias/personagem-camille.png`) e, da foto em grupo
  `media/referencias/personagens-igor-paraguay-renan-denise.png`, **Igor, Paraguay, Denise e
  Renan Martins**. O Renan Martins (`renan_martins`) é outra pessoa, não o `renan` do Figma: o
  card mostra o sobrenome para não confundir os dois. O **Filipe Neves** (`filipe`; foto em
  `media/referencias/personagem-felipe-neves.png`) usa boné escuro com um escudo pequeno só de
  cores (`bone.marca`), barba, regata preta com os braços tatuados, bermuda de moletom bege com
  cordão (`cordao`), meia preta alta (`meiao`), tênis cinza e relógio. Do frame "Time Roxa" do Figma
  (node 567:8086) entraram **Thais, Elian, Marcos, Leandro e Roxa** (fotos em
  `media/referencias/personagem-<id>.png`); o Figma não traz título para o Roxa, e o dele
  ("Guardião da Cultura de UX") saiu da descrição. Depois entrou a **Thaís (Thata)** (Thaís Luz, id `thais_luz`, porque `thais` já é a
  Thais Diniz do Time Roxa; foto em `media/referencias/personagem-thais_luz.png`): cabelo longo
  loiro ondulado, regata branca com o logo do peito só como bloco de cor (`logoPeito`), legging
  vinho, sorriso e pulseira rosa (`pulseira`). Estampa com personagem licenciado vira padrão de
  cores (`estampaChamas`), nunca cópia da arte. Personagem novo é só dado: linha no `ELENCO`,
  `APARENCIAS.<visual>` em `paleta.ts` (careca, barba, barba rala, óculos, estampa de texto ou de
  chamas, solado, relógio, tatuagem pequena, cabelo até o ombro com mechas, cabelo longo com
  raiz de outra cor e risca ao meio, regata, babado, jaqueta aberta, camisa social, unhas, sorriso, brincos, manga
  curta, bermuda, tatuagem na perna, cachecol, lentes escuras, boné (com marca em bloco de cor), batom, olhos amendoados, cabelo cacheado, barba grisalha, jaqueta puffer, vestido longo, cordão da bermuda, gola de camisa por cima do suéter (`golaCamisa`), jaqueta xadrez fechada com zíper (`xadrez`), logo do peito em bloco de cor (`logoPeito`) e pulseira (`pulseira`) são campos opcionais da
  `Aparencia`), `rpg.elenco.<id>.nome`, `.titulo` e `.descricao`
  nos três idiomas e, se quiser, um retrato em `arte/retratos/<id>` (sem ele, o card mostra um
  retrato desenhado em 3D). O card mostra só o nome; o título e a descrição ficam no bloco do
  escolhido, embaixo dos cards. **A grade abre com Rici, Garba, Fernanda, Fábio e Roxa** e **fecha com Nath,
  Day, Fernando, Barranqueiro, Marcos e Leandro** (`ULTIMOS_NA_SELECAO`: eram as duas últimas
  colunas da grade de 10 e foram para o lado da Thaís (Thata) na última linha); os outros seguem a
  ordem do `ELENCO` (`ELENCO_NA_SELECAO` em `src/features/rpg/ordemDaSelecao.ts`). Pessoa nova no
  fim do `ELENCO` entra antes desses seis. A
  ordem é só de exibição: mudar a do `ELENCO` mudaria o sorteio de onde cada um anda e o golden
  master. O card escolhido sobe um pouco e ganha contorno azul (`--cor-selecao-escolhido`).
  O botão de confirmar diz só "Selecionar" (`selecao.confirmar`), também na troca no meio da
  partida, e o Voltar é a seta ← do HUD no canto de cima à esquerda (`aria-label` em
  `selecao.voltar`).
  **Os cards são uma grade de `COLUNAS` (8) por linha**
  (`TelaSelecao.tsx`), nos dois terços da direita da tela: ← → andam um card, ↑ ↓ andam uma linha
  (com volta), e o toque escolhe. Com 31 pessoas são quatro linhas (8, 8, 8 e 7), que cabem sem rolar; se a grade
  passar da altura, ela rola na vertical (toque arrasta) e o teclado traz o escolhido para a vista,
  rolando só a grade. O retrato do card é 8 : 5 (com 4 : 3, a quarta linha passava da altura e a
  grade rolava) e o nome usa `--texto-card-personagem`: o nome mais longo hoje, "Barranqueiro",
  cabe no card, por cima do padding lateral. Nome com
  sobrenome ("Renan Martins") quebra no espaço em até duas linhas; palavra não se quebra no meio. Os textos ficam no i18n e não no
  `ELENCO` porque o motor não tem idioma. Limite: título até 30 caracteres e descrição até 210,
  medidos em 16:9 no bloco do escolhido, que mostra até três linhas; `tests/rpg.elenco.test.ts` confere isso, a paleta e os nomes
  de todo o elenco. Os textos do time inteiro estão prontos em
  `docs/textos-selecao-personagens.md` na store (dado interno: vale o Cloudflare Access).
- **O elenco no fundo da home** (`FundoElenco` em `src/features/home/FundoElenco/`, cena em
 `cena3d/elencoNaHome.ts`): todo o `ELENCO` andando à toa atrás do logo, sem chão nem cenário,
 na câmera isométrica do jogo, com a opacidade do token `--opacidade-fundo-elenco` (0,3) no
 canvas inteiro e `pointer-events: none`. É só desenho: o sorteio de alvo, velocidade e espera é
 o hash `ruido` com uma semente de `crypto` por carga. O módulo é importado dinâmico, porque o
 three.js vem no pedaço do RPG; importado estático, iria para o pacote da primeira tela. Custo:
 o boneco completo tem ~30 malhas, e o elenco inteiro dava ~940 draw calls por quadro;
 `mesclarPecas` junta as caixas de cor lisa de cada parte que se mexe (corpo, pernas, braços)
 numa malha com cor no vértice, e ficam ~190. Os bonecos montam aos poucos (4 ms por quadro), os
 shaders compilam por `compileAsync` (o primeiro render travava ~75 ms) e o canvas só aparece,
 com fade, depois disso. Para na aba oculta e, ao sair da home, libera a GPU e perde o contexto
 (`forceContextLoss`): a seleção abre outro logo depois.
- **Quem não foi escolhido anda pelo mapa** como figurante (`Figurante.elenco` com o id), com a
  aparência fixa dele. A cena de cada um é **sorteada pelo `estado.rng` no começo da partida**
  (`espalharElenco`, entre as `CENAS_DO_ELENCO`: as que têm grupo de pedestres) e fica a mesma até
  o fim, em `estado.elencoNoMapa`; a posição é sorteada de novo a cada entrada na cena, como a dos
  outros figurantes. Sorteio e não cena fixa: cada partida esconde a pessoa num lugar diferente, e
  a semente continua repetindo tudo. **O `elencoNoMapa` tem a cena de todo mundo que anda,
  inclusive de quem está jogando** (é para onde ele vai se deixar de ser o jogador; quem monta os
  figurantes pula o jogador): o sorteio não depende da escolha e gasta sempre um número do rng
  por pessoa que anda (27 hoje).
  **Quatro não andam: Garba, Fábio, Fernanda e Roxa** (`POSTOS_DO_ELENCO` em `elenco.ts`). Fora
  do jogador, cada um fica **parado** num lugar fixo ao lado do quadro "Entregas 2026" do ambiente
  dele: Garba na loja de veículos, Fábio no escritório do BTG, Fernanda no escritório do PAN e
  Roxa no feirão Mobiauto. Parado, e não andando em volta do quadro: andando, cedo ou tarde tapava
  o quadro ou a porta, e precisaria de sorteio. Não entram no `elencoNoMapa` nem no sorteio, e o
  posto não gasta o rng (há teste). O lugar fica do lado do quadro em que a câmera (1, 1, 1) não
  põe o boneco na frente dele (o horizontal da tela é x − z), fora dos móveis e longe da porta
  (`tests/rpg.postos.test.ts` confere os três). O figurante tem `posto` (`{ x, z, dirX, dirZ }`,
  null para quem anda) e entra por último na cena, sem sorteio; o passo dele é o
  `passoPostos` (`src/engine/rpg/postos.ts`), não o `passoFigurantes`: parado e virado como o
  posto manda, apanha do soco e, de pé, volta para o posto andando pela grade do Michael
  (`miraNaGrade`), desviando dos móveis. Etiqueta com o nome igual à de quem anda. Anda a pé no primeiro grupo de pedestres da cena, não
  conversa, apanha do soco como qualquer pedestre e não esconde cartão: os cartões são sorteados
  antes, então trocar de personagem não muda onde eles estão (há teste). No desenho, figurante do
  elenco usa o modelo completo, não o `leve`, para ser reconhecível.
 **Etiqueta com o nome**: chegando a menos de `DIST_ETIQUETA` (2,5 m, centro a centro) de um
 figurante do elenco, aparece acima da cabeça dele uma etiqueta com `rpg.elenco.<id>.nome`, no
 painel do HUD (moldura dourada, ponta para baixo), com fade in; afastando, fade out. Só apaga
 passada a folga (`FOLGA_ETIQUETA`, 0,4 m), senão piscava com o figurante andando na borda. **É
 só desenho**: o renderizador mede a distância nas posições interpoladas, projeta o alto da
 cabeça (`ALTURA_ETIQUETA`) e publica a lista em `etiquetasDoElenco()`; quem põe na tela é
 `criarEtiquetasDoElenco` (`src/features/rpg/etiquetasDoElenco.ts`), mexendo direto no DOM a
 cada quadro (posição por `--x`/`--y`), para o React não renderizar 60 vezes por segundo. O fade
 é a transição do CSS ao ligar `--perto`. A camada fica dentro do HUD (some com o quadro aberto,
 escala do HUD) e atrás das outras peças. Duas etiquetas que se cobririam empilham: a de quem
 está mais atrás na tela sobe. Vale nas cenas internas e na troca de personagem (o figurante
 muda de id e de nome); na corrida não há etiqueta.
- **Trocar de personagem no meio da partida**: botão no topo do HUD, à esquerda do II (tecla C),
  abre a `TelaSelecao` como sobreposição (`troca`), com o mundo pausado. Confirmar chama
  `trocarPersonagem(estado, id)` (`mundo.ts`), fora do passo: muda só `estado.personagem` e
  `jogador.visual`; cena, posição, direção, cartões, tick, balões e o resto ficam (há teste). **O
  antigo e o novo trocam de lugar no mapa, sem sorteio**: entre dois que andam, as cenas deles
  trocam no `elencoNoMapa` (o antigo passa a andar onde o novo andava), e se o novo estava nesta
  cena o antigo assume o figurante dele ali mesmo, na mesma posição (o figurante muda de id,
  `elenco_<antigo>`). **Com quem tem posto, o mapa não muda**: virando o jogador, ele sai do
  posto; deixando de ser, volta para lá. Nesta cena, o boneco do novo vira o do antigo se o antigo
  é daqui (o do posto passa a andar; o que andava vira o do posto e volta andando para lá); se o
  antigo não é daqui, o boneco sai; se não havia boneco e o antigo é daqui, ele aparece no posto
  (ou, se anda, onde o jogador está). Sem rng para a troca não mexer no resto da partida; ida e
  volta devolve o mundo de antes, em todas as combinações (`tests/rpg.postos.test.ts`). O renderizador refaz o boneco do
  jogador quando `jogador.visual` muda e tira da cena o figurante cujo id sumiu. **O novo chega
 por teletransporte** (`cena3d/teleporte.ts`, ~0,9 s): feixe de luz com degradê, dois anéis no
 chão, faíscas subindo em espiral e o boneco crescendo de baixo para cima (escala do `corpo`, com
 um leve passar do tamanho). É só desenho, em tempo real e disparado pela mudança de
 `jogador.visual`: não mexe no motor nem no golden master. Faíscas sorteadas pelo hash `ruido`
 (`cena3d/ruido.ts`, o mesmo do confete) com o tick como semente, sem `Math.random`; cores em
 `COR_TELEPORTE`; tudo na `fabricaJogador`; sem luz nova, porque luz a mais recompila os shaders
 da cena inteira. O som (`'teleporte'` em `efeitosSonoros.ts`, um oscilador subindo) toca quando
 `trocarPersonagem` confirma a troca.
- **O jogador** tem um anel laranja no chão (`COR_ANEL_JOGADOR`): o preto chapado do Rici some no
  asfalto e no meio dos figurantes. `tatuagem` (cor da tinta) liga o braço de manga curta em
  `personagem.ts`.
- **Figurantes** (`src/engine/rpg/figurantes.ts`): gente e patinetes elétricos andando à toa, sem
  conversa. Cada cena declara grupos (`figurantes`: quantidade, área, aparências, `veiculo`); quem
  está no estado (`estado.figurantes`) é só a cena atual, sorteada de novo a cada troca de cena.
  Sorteio só pelo `estado.rng` (o `rng.ts` do motor, semente `SEMENTE_PADRAO` ou a de
  `criarMundo(semente)`; o jogo passa uma semente nova de `crypto` a cada carga): é o único import de fora da pasta que `tests/fronteiras.test.ts` aceita.
  Figurante bate em sólido e NPC, mas **atravessa o jogador e os outros figurantes**: assim nunca
  tampa porta nem prende ninguém, e o caminho do jogador é o mesmo com ou sem pedestres (há teste).
  **Exceção: patinete andando atropela.** Encostou no jogador (de pé, sem diálogo, fora da
  invulnerabilidade), `jogador.tombo` começa a contar: cai (`TICKS_CAINDO`), fica no chão
  (`TICKS_NO_CHAO`) e levanta (`TICKS_LEVANTANDO`), com a entrada ignorada o tempo todo e um
  arrasto que freia no sentido do patinete (`EMPURRAO_PATINETE`, `TICKS_ARRASTO`). De pé, ganha
  `TICKS_INVULNERAVEL` (o anel pisca) para não cair em cadeia; o piloto para e balança
  (`figurante.susto`). Patinete parado não derruba e nunca bloqueia. A pose sai de `tombo` no
  desenho (`animarTombo` em `personagem.ts`), interpolada pelo `alfa`.
  A linha do tempo do tombo (`src/engine/rpg/tombo.ts`) é uma só para jogador, figurante e NPC.
  Preso atrás de um móvel, desiste e sorteia outro alvo. Grupo com `travessia` (as duas faixas de
  pedestre da rua) não anda à toa: vai sempre para a calçada do outro lado
  (`pontoDoOutroLado`) e espera lá de 3 a 8 s (`ESPERA_TRAVESSIA_*`); andando à toa no asfalto, o
  pedestre parava o trânsito sem fim. Carro também bloqueia figurante. Velocidades, paradas e raio em
  `constantes.ts`. No desenho, figurante é o personagem `leve` (7 caixas, sem sombra no mapa), para
  a rua com 15 deles caber no celular.
- **Soco** (`passoSoco`/`golpear` em `mundo.ts`): o jogador para, puxa o braço e acerta no tick
  `TICKS_SOCO_IMPACTO`, recolhendo até `TICKS_SOCO` (0,3 s); outro soco só depois de
  `TICKS_RECARGA_SOCO`, acertando ou não. Pega o mais perto, de pé, a até `ALCANCE_SOCO` do centro
  do jogador num leque de 120° à frente: pedestre, piloto de patinete (cai da prancha e o patinete
  tomba e para), NPC, a Livia, um goleiro ou um companheiro da Livia. Quem cai segue a linha do tempo do tombo e ignora socos até levantar.
  Figurante é arrastado no sentido do soco; NPC cai no lugar (não tem posição no estado: a lista
  `estado.npcsDerrubados` guarda só o tombo, e o quadrado de colisão fica onde estava), não
  conversa no chão e levanta para a pose do mapa. Trocar de cena levanta todo mundo.
  **Com diálogo aberto não se soca** (a tecla é ignorada e a recarga não corre): fechar a conversa
  com um soco no meio da fala deixaria o NPC falando no chão; quem quer bater, fecha com B antes.
- **Cartões Ultra Blue** (`src/engine/rpg/cartoes.ts`): `TOTAL_CARTOES` (26) escondidos, no
  máximo um por esconderijo. Esconderijo (`ESCONDERIJOS`, chave `cena:id`, porque há ids
  repetidos entre cenas) é todo sólido que não é prédio, nem o muro do beco, nem o vidro da sala de
  reunião do PAN, nem quadro de entregas ou a parede do feirão, nem a mesa da caneta, e todo NPC,
  das seis cenas: 146 hoje (lixeiras, bancos, árvores e placa da praça e a Baleia entraram no
  rpg-18; a torre de vidro e o MASP, pilares e hall, são prédio). **Carro não esconde cartão:** mora no estado e anda. **Figurante não esconde cartão:** os da cena são sorteados de novo a cada troca,
  e o cartão sumiria com quem o levava. `criarMundo` esconde os cartões pelo `estado.rng` antes de
  sortear os figurantes; a `TelaRpg` passa uma semente nova (`crypto.getRandomValues`, no
  `controladorRpg`) a cada carga, e o motor segue determinístico para a mesma semente.
  **O A revista**: objeto sem diálogo e ainda não revistado vira alvo `revistar` ("Procurar o
  cartão"); NPC e objeto com diálogo são revistados **no mesmo toque** que abre a conversa (o
  aviso do cartão aparece em cima, a fala embaixo). Revistado não dá outro cartão, e o objeto sem
  diálogo deixa de ser alvo. Objeto de revistar perde para porta, conversa e diálogo ao alcance
  (a recepcionista atrás do balcão continua atendendo; o balcão se revista pela ponta).
  `tests/rpg.cartoes.test.ts` confere que todo esconderijo tem um lugar alcançável de onde o A o
  pega: esconderijo novo atrás de móvel acusa ali. **Tempo** = `cartoes.concluidoEm`, o tick do
  último achado, contado desde `criarMundo`: pausa e segundo plano não rodam tick, então não
  contam; a tela formata HH:MM:SS (`formatarTempo`, `src/features/rpg/tempo.ts`). A UI reage a
  `cartoes.ultimaRevista` (aviso com o cartão girando, ou "Nada aqui." sem diálogo) e a
  `concluidoEm` (pausa o mundo e mostra o objetivo concluído, e envia a partida para o ranking com o nome da tela do nome). O cartão 3D sai do esconderijo
  girando (`cena3d/cartao.ts`); frente pelo slot `hud/cartao-ultrablue`, cores em `COR_CARTAO`.
  Os textos impressos no cartão (`MARCAS_DO_CARTAO`) são marca, não copy: não se traduzem.
- **Caneta de Mounjaro** (`MESA_DA_CANETA` em `cenas.ts`: a `bancada_pan_0`, primeira fileira do
  `escritorio_pan`, à esquerda, a da planta mais perto do janelão). A bancada tem `variante:
  'rosquinha'`, e o modelo põe uma rosquinha vinho na frente da planta (`rosquinha` em
  `modelos.ts`, cores `rosquinha*` no `COR_OBJETO`); é só desenho. **Revistar essa mesa, e só
  ela, acha a caneta, nunca cartão**: ela sai dos `ESCONDERIJOS` (`ehMesaDaCaneta`), para o mesmo
  A não disputar caneta e cartão, e por isso o sorteio dos cartões mudou no rpg-23. O alvo é o
  `revistar` de sempre ("Procurar o cartão"). O A grava `estado.caneta` (o tick do achado) e põe
  `jogador.fino` em `TICKS_CANETA` (240 ticks, 4 s), que desconta um por tick em qualquer
  situação (caído, no diálogo, no quadro), e não gasta o `estado.rng`. **Pode ser achada de novo,
  toda vez, depois de o efeito acabar**: com `fino > 0` a mesa não é alvo; no tick em que zera, volta
  a ser. Trocar de personagem fino continua fino (o `fino` é do jogador, não do boneco). Só
  desenho: a colisão do jogador não muda. **O afinar é do desenho** (`cena3d/fino.ts`,
  `escalaDoFino`): a escala do `corpo` sai de `estado.tick − estado.caneta − 1 + alfa`, com uma
  mola amortecida (`Math.exp`/`cos`, permitidos fora do motor) que leva a largura a `LARGURA_FINO`
  (0,12) por potência, e não por reta, para nunca passar de zero quando a mola passa do alvo; o
  boneco estica na altura enquanto afina. Passados os `TICKS_CANETA`, outra mola o devolve, alargando
  além do normal e achatando antes de assentar, e em 1,2 s volta à escala 1. A escala vai por cima
  da do teleporte (o renderizador zera, o teleporte escreve, a caneta multiplica). A caneta 3D
  (`cena3d/caneta.ts`, cores em `COR_CANETA`) sai de cima da rosquinha girando, como o cartão; a
  `TelaRpg` reage à mudança de `estado.caneta` com o efeito `'caneta'` e o aviso com a caneta
  balançando (`CanetaBalancando`, `src/features/rpg/caneta/`), o nome (`rpg.caneta.nome`) e a
  frase `rpg.caneta.encontrada` ("Você achou a caneta e perdeu 72kgs"), pelos 4 s do
  efeito. Regras em `tests/rpg.caneta.test.ts`.
- **Quadros "Entregas 2026"** (sólidos `quadro-entregas` com `interacao: { tipo: 'quadro' }`):
  um no escritório do BTG, um no do PAN (parede azul, girado), um na loja de veículos e um no
  feirão, preso na **parede do fundo do feirão** (`parede_feirao`, z 0 a 0,3, na borda do mapa;
  os carros ficam em z 1,8 e deixam um corredor até o quadro). Os quatro quadros têm slides do
  Figma; os do feirão são as entregas do Mobiauto. O letreiro acima do quadro é a
  placa `entregas` (copy `rpg.placas.entregas`), filho do modelo, então gira junto. O A abre
  `estado.quadro` (id do sólido): o jogador para, não revista, não soca e não é atropelado, e só
  o `voltar` fecha. **Quadro não é esconderijo**: abrir a modal e achar cartão no mesmo toque
  disputariam a tela, e fora dos esconderijos o sorteio dos cartões não mudou.
  A modal (`src/features/rpg/entregas/ModalEntregas.tsx`) cobre a `.tela-rpg` inteira e esconde o
  HUD; o texto de cada quadro mora em `rpg.entregas.quadros.<id>` (`local` e, se houver,
  `itens: [{ titulo, texto }]`). **Slides** (imagens 16:9) vêm por pasta, como os slots de arte:
  `src/features/rpg/arte/entregas/<id>/`, na ordem do nome do arquivo (`slidesDasEntregas.ts`,
  `import.meta.glob`), com texto alternativo em `rpg.entregas.quadros.<id>.slides.<nome>` nos três
  idiomas (`tests/rpg.entregas.test.ts` confere). A modal mostra os slides se houver; senão, os
  `itens`; senão, o aviso provisório. Quais quadros têm slides (frames do Figma) e quantos: `docs/ASSETS.md`, seção 7. O slide é uma cópia do frame: frame revisto no Figma se exporta de novo, e o arquivo troca de nome junto com o título, levando a chave do texto alternativo. Um slide por
  vez, na largura toda, com a imagem inteira (`contain`): trilha com rolagem horizontal e encaixe
  (arrastar no toque), setas na tela e ← → no teclado; o topo encolhe numa linha para a imagem
  crescer. **Lista vazia no JSON não serve**: vira `never[]` no tipo das chaves e o typecheck
  estoura (TS2589).
- **Balões** (`src/engine/rpg/baloes.ts`): fechar o quadro solta `BALOES_POR_FESTA` em volta do
  jogador, em lugar livre, e grava `estado.festa` (cena, posição, tick). **Moram no motor**, e não
  na UI, porque dependem do jogador a cada tick (o empurrão) e precisam repetir igual com a mesma
  semente: lugar, cor e altura saem do `estado.rng`, e a física é só `+ − × ÷`. Ficam no estado de
  todas as cenas (`estado.baloes`, com `cena`), no máximo `MAX_BALOES` (o mais antigo sai): na
  volta a uma cena, estão onde ficaram. Caem com gravidade fraca (`GRAVIDADE_BALAO`, com teto de
  queda) até o chão e param. O jogador andando empurra o balão que encosta abaixo de
  `ALTURA_EMPURRAO`: ganha velocidade no sentido do passo e um impulso para cima, flutua e desce de
  novo. O `y` do balão é a única altura do motor; no ar, ele ainda bate nos sólidos (uma caixa só,
  sem altura). Figurante não empurra e ninguém pisa no balão. O **confete é só desenho**
  (`cena3d/festa.ts`, sorteado por hash do tick da festa, sem `Math.random`): não muda nada no
  mundo, então não precisa repetir no motor.
- **Campo de futebol** no gramado em frente à avenida (`CAMPO` em `cenas.ts`: x 22 a 54, z 24 a
  42; a rua passou a ter 45 m de fundo para caber). O campo é decoração de chão (`visual: 'campo'`,
  marcações em `cena3d/campo.ts`) e não bloqueia nada; só colidem os dois gols, cada um com três
  sólidos fora das linhas: o fundo (`gol_<lado>`, `visual: 'gol'`, que desenha traves, travessão e
  rede) e as duas redes laterais (`rede-gol`, sem desenho próprio). Boca de `BOCA_GOL` e fundo de
  `FUNDO_GOL`. **Gol não é esconderijo** (`NAO_ESCONDE`): não entram na conta dos esconderijos nem no sorteio dos 26
  cartões no mesmo sorteio.
- **Bola** (`src/engine/rpg/bola.ts`, `estado.bola`): **mora no motor**, como os balões, porque o
  chute e a condução dependem do jogador a cada tick e o gol precisa repetir igual. Não sorteia
  nada (não gasta o `estado.rng`) e é só `+ − × ÷`: a distância ao jogador é a do maior eixo, sem
  raiz. No chão, rola num plano com atrito proporcional (`ATRITO_BOLA`) mais um freio constante
  (`FREIO_BOLA`): o freio para logo a bola lenta (conduzida e solta correndo, ela rola ~2,5 m) sem
  encurtar muito o chute. Quica nos sólidos e nas bordas do mapa (`QUIQUE_BOLA`), e quase nada
  dentro do gol (`QUIQUE_REDE`), senão batia na rede e saía.
  - **Altura** (`bola.y`, `bola.vy`, como o `y` do balão): no ar cai com `GRAVIDADE_BOLA` e freia
    pouco (`ATRITO_AR`); bate no chão e quica com `QUIQUE_CHAO` da velocidade vertical, perdendo
    também `ATRITO_QUIQUE` da horizontal; abaixo de `VY_MIN_QUIQUE`, assenta e volta a rolar com
    o freio do chão até parar. Os sólidos têm a `altura` do mapa (carro `ALTURA_CARRO`, NPC
    `ALTURA_NPC`): a bola no ar passa por cima do que for mais baixo que ela e quica no resto (a
    Baleia, atrás do gol direito, devolve o chute alto). Bola acima de `ALTURA_PE` não está ao
    alcance do pé (nem do jogador, nem da Livia). No desenho (`cena3d/bola3d.ts`) a bola sobe pelo
    `y` e deixa uma mancha no chão, que encolhe e clareia com a altura.
  - **Bola presa no pé**: andando, com a bola no chão (até `ALTURA_DOMINIO`) a até
    `ALCANCE_DOMINIO` e mais lenta que `VEL_MAX_DOMINIO` (chute passando não gruda), a bola vai
    para `DIST_PE` à frente do jogador **no sentido em que ele anda**: velocidade do passo mais um
    puxão para esse ponto (`PUXAO_PE`, no máximo `PUXAO_MAX` por tick em cada eixo, senão a virada
    disparava a bola e ela escapava). Virou de lado ou para trás, ela passa para a frente do pé no
    sentido novo em poucos ticks. Parou de andar, ela rola o que sobrou. O toque da Livia solta o
    pé por `TICKS_BOLA_SOLTA` (`bola.solta`): é assim que ela continua roubando.
  - **Chute com potência**: o R (ou o botão da bola) **descendo** com a bola a até `ALCANCE_CHUTE`
    começa a carga (`jogador.carga`, 1 a `TICKS_CARGA_CHUTE`, 1 s); **segurado**
    (`segurarChute`), ela sobe um por tick até o teto, com o jogador andando e conduzindo; **solto**,
    grava `jogador.potencia` (carga ÷ `TICKS_CARGA_CHUTE`) e começa o chute: o jogador para, vira
    para a bola se ela estiver atrás ou de lado (`mirarNaBola`) e acerta no tick
    `TICKS_CHUTE_IMPACTO`, até `TICKS_CHUTE` (`jogador.chute`, animação `animarChute` em
    `personagem.ts`). Caído, conversando, no quadro ou socando, a carga se perde. No impacto vale
    o `ALCANCE_IMPACTO_CHUTE`, maior, porque a bola conduzida ainda anda durante a puxada da perna.
    A força é `forcaDoChute(potencia)`: de `VEL_CHUTE_MIN` (o toque curto, rasteiro) a
    `VEL_CHUTE_MAX`, numa reta; acima de `POTENCIA_SUBIDA` a bola também sobe, até `VY_CHUTE_MAX`
    na carga cheia (~3 m de altura). Carga média entra por baixo do travessão; a cheia entra de
    até uns 8 m e, de uns 10 m ou mais, **passa por cima do gol**.
  - **Bote** (`jogador.bote`, `passoBote` em `mundo.ts`, desarme em `roda.ts`): o R **sem a bola
    no pé** (ou com ela em disputa: na roda, com a Livia atacando ou no chute dela; ver
    `bolaEmDisputa`) não carrega chute: estica a perna. O jogador vira para a bola, desliza
    `VEL_BOTE` por tick até `TICKS_BOTE_ESTICA` e, de `TICKS_BOTE_INICIO` a `TICKS_BOTE_FIM`, rouba a
    bola baixa em disputa a até `ALCANCE_BOTE` (0,95 m, maior que o `ALCANCE_ROUBO` da roda): no
    pé de quem segura, no passe (passado o `TICKS_PASSE_SOLTO`) e no pé da Livia correndo para o gol
    (o `solta` da condução dela não protege do bote). O roubo é o mesmo da roda (`roubar`: fecha a
    roda, "Roubou!", a Livia espera `TICKS_RECARGA_ROUBO`). Acaba em `TICKS_BOTE` e só se repete
    `TICKS_RECARGA_BOTE` depois; caído, conversando ou no quadro, o bote se perde; fora da rua, o R
    não faz nada. Desenho: `animarBote` em `personagem.ts` (carrinho curto: corpo para trás e
    abaixado, perna direita esticada rente ao chão).
  - **Auto-bote**: o R **segurado** sem a bola no pé leva o jogador correndo até ela (até
    `DIST_PERSEGUIR`, no sentido de oito direções de `sentidoDaBola`) e dá o bote sozinho sempre que
    a bola em disputa chega a `DIST_AUTO_BOTE`. **O direcional manda**: com ele, o jogador anda
    para onde o jogador quer (e ainda dá o bote ao chegar perto). Soltar o R para. Bola solta, sem
    disputa, no pé dele: para. O botão da bola do HUD faz o mesmo (o toque aperta e segura o R).
    Medido em 60 rodas: segurando o R parado, rouba em 80% antes dos dez toques, em 1,65 s em
    média; sem o R, parado, nunca. Atrás da Livia correndo para o gol, ~1 em 3. Regras em
    `tests/rpg.bote.test.ts`. Não há comando novo no replay: o `chutar` e o `segurarChute` já
    estavam no log.
  - **Travessão** (`ALTURA_TRAVESSAO`, a mesma `ALTURA_GOL` do desenho): a bola que cruza a linha
    de fundo com o topo acima dele **não é gol**: sai, segue voando, cai e quica, e volta ao centro
    depois de `TICKS_VOLTA_POR_CIMA`.
  - **HUD**: com a carga, aparece acima do botão da bola o painel "Potência" (`rpg.futebol.potencia`)
    com a barra (`.tela-rpg__potencia`, `--potencia` de 0 a 1, degradê `--cor-potencia-*` do verde
    ao vermelho) e, na carga cheia, o selo "MÁX!" (`rpg.futebol.potenciaMaxima`) e a barra
    piscando. **O botão da bola** (acima do », sem mexer no A, no soco nem no ») fica no HUD
 com o jogador no campo (com `MARGEM_CAMPO_CHUTE`, 3 m, em volta das linhas, que cobre os gols),
 com a bola a até `DIST_BOLA_CHUTE` (4 m, maior eixo) ou enquanto houver carga; some fora da rua,
 na corrida e no diálogo (`mostraBotaoDeChute`, `src/features/rpg/botaoChute.ts`, regras em
 `tests/rpg.botaoChute.test.ts`). Só com a bola ao alcance (1 m), ele piscava a cada roubada da
 Livia e quem corria atrás da bola não o via. Longe do alcance, apertar não chuta (o motor
 ignora). Com teclado mostra "R"; no toque, o ícone da bola. É só desenho. A potência entra na assinatura
    do HUD em passos de 1/20 (`potenciaDaCarga` em `controladorRpg.ts`), para o React não
    renderizar a cada tick. O toque no botão segura o chute por `chuteToque` no `useControlesRpg`;
    o R, pelas teclas seguradas. Pelo teclado num botão focado (click sem ponteiro), o botão
    aperta e solta na hora: toque curto.
  - A bola inteira além da linha, entre as traves e por baixo do travessão, é **gol**. **Cada time
  ataca um gol** (`GOL_QUE_O_JOGADOR_ATACA` e `GOL_QUE_A_LIVIA_ATACA` em `goleiros.ts`): o jogador
  ataca o **direito** (goleiro de verde) e a Livia, o **esquerdo** (goleiro de preto). O gol conta
  para quem ataca aquele gol: no direito, soma `bola.gols` e grava `estado.festa` (o mesmo confete
  dos balões); no esquerdo, soma `livia.gols`, sem confete. `ultimoGol` grava o `autor` (quem
  tocou por último de propósito, `bola.autor`: chute ou condução; defesa da Livia ou do goleiro não
  muda o autor) e `contra`: o jogador no gol esquerdo (ou a Livia no direito) é **gol contra**, e
  conta para o outro time. A bola volta ao centro depois de `TICKS_VOLTA_GOL`; saiu pelas linhas,
  volta depois de `TICKS_VOLTA_FORA`. A `TelaRpg` reage a `ultimoGol` com a mensagem
  `rpg.futebol.gol` ("Gooooooollllllllll"), `rpg.futebol.golLivia` ou, no gol contra do jogador,
  `rpg.futebol.golContra` ("Gol contra!! O que você está fazendo?", em vermelho, quebrando em
  linhas). Figurante não toca na bola. Todo gol também conta no placar da partida (ver "Placar
  Lívia x Você").
- **Livia** (`src/engine/rpg/livia.ts`, `estado.livia`): NPC do campo, **não é do elenco** (não
  entra no `ELENCO` nem na seleção, e não esconde cartão). Cabelo longo e liso, castanho-claro com
  as pontas mais claras, pele clara, uniforme do Palmeiras **só nas cores** (`APARENCIAS.livia`:
  camisa verde-escura com gola em V, calção branco, meião verde; `golaV` e `meiao` são campos da
  `Aparencia`), sem escudo nem marca; foto em `media/referencias/npc-livia.png` na store. **Mora
  no motor**, como a bola: rouba, conduz, chuta e defende a cada tick, e o lance precisa repetir
  igual. Não gasta o `estado.rng` (há teste) e é só `+ − × ÷` (distâncias pelo maior eixo ou pela
  `norma` octogonal). **Fica sempre dentro do campo**, a `RAIO_LIVIA` das linhas; o jogador a
  atravessa, como aos figurantes. Ordem em `passo`: Livia, roda de bobinho, goleiros e bola.
  - **Time do goleiro de verde**: defende sempre o gol direito (o que o jogador ataca) e ataca
    **só o esquerdo** (há teste: roubando perto do gol direito, ela leva a bola para o outro lado).
  - **Sem lance**, guarda: entre a bola e o gol direito, a `DIST_GUARDA` da bola; com a bola perto
    dele, fica na meta, `RECUO_LIVIA` (1,8 m) à frente da linha, à frente do goleiro (que fica a
    `RECUO_GOLEIRO`), no meio do caminho entre a bola e o centro do gol.
  - **Rouba** quando o jogador está a até `DIST_PRESSAO` da bola (vai pegar ou conduz) ou a bola
    solta passa a até `DIST_BOLA_SOLTA` dela: corre a `VEL_LIVIA` (mais que o andar, menos que o
    correr) para trás da bola. **No toque, abre a roda de bobinho** (ver "Roda de bobinho") e
    só parte para o gol depois de dez toques sem o jogador roubar; sem companheiro de pé, parte
    direto. Partindo, conduz a bola para o gol que ataca e, a até
    `DIST_CHUTE_LIVIA` da linha, chuta (`VEL_CHUTE_LIVIA`, para o canto longe do jogador,
    `MIRA_LIVIA`). Conduzindo andando, o jogador quase sempre perde a bola; correndo, ganha dela.
    Perde a posse com a bola a mais de `DIST_PERDEU`.
  - **Altura**: só toca e chuta bola até `ALTURA_PE`; defende bola até `ALTURA_DEFESA_LIVIA`
    (mais que isso passa por cima dela), e o chute que vai cruzar a linha por cima do travessão
    (previsto pela parábola: `y + vy·t − g·t²/2`, só `+ − × ÷`) ela nem tenta defender.
  - **Defende** o chute do jogador **para o gol direito** (o chute para o esquerdo, o gol que ela
    ataca, ela não defende; no máximo pega a bola no caminho): fica parada `TICKS_REACAO_LIVIA` (o tempo de reação) e
    depois corre para a linha do chute. Defesa é a bola encostar nela (`ALCANCE_DEFESA_LIVIA`)
    ainda rápida (`VEL_DEFESA_MIN`): volta com `REBOTE_LIVIA`, soma `livia.defesas` e grava
    `livia.ultimaDefesa`, que a `TelaRpg` mostra como `rpg.futebol.defesa`. Depois de chutar ou
    defender, espera `TICKS_RECARGA_LIVIA`. **É vencível**: o chute reto nela é defendido, o de
    perto na diagonal para o canto entra (há teste dos dois).
  - **Fala** pelo A de perto ou pelo toque nela de qualquer distância (`clicarLivia`;
    `tocouNaLivia` no renderizador, com cursor de mão em cima dela): as onze falas de
    `rpg.dialogos.livia`, em sequência, **iguais em pt, en e es** (nomes próprios e grito de
    torcida; há teste). Conversando, ela para e vira para o jogador.
  - **Soco**: cai como um NPC, pela linha do tempo do tombo, e no chão não rouba, não defende e
    não conversa; solta a bola. Gol feito com ela no chão vale.
  - Com o jogador fora da rua, ela não joga. Os testes de futebol (`tests/rpg.futebol.test.ts`)
    a tiram do lance com recarga infinita e esvaziam `estado.goleiros`, para medir a bola
    sozinha; as regras dela ficam em `tests/rpg.livia.test.ts` (sem goleiros e sem companheiros,
    `estado.companheiros = []`, para ela partir direto para o gol), e o golden master do mundo
    tem um lance dela (rouba, faz a roda de bobinho, chuta no goleiro de preto, que defende ou
    leva o gol conforme o sorteio da semente, e conversa pelo clique).
- **Roda de bobinho** (`src/engine/rpg/roda.ts`, `estado.roda` e `estado.companheiros`): a Livia
  e três companheiros trocam passes com o jogador no meio, de "bobinho". **Mora no motor**, como a
  bola: os passes são a bola rolando de verdade, e o replay refaz a roda igual. Não gasta o
  `estado.rng` (há teste) e é só `+ − × ÷` (direção do passe pela `norma` octogonal).
  - **Companheiros** (`VISUAIS_COMPANHEIROS`, `APARENCIAS.companheiro_livia_<1..3>`): nas cores da
    Livia (camisa verde-escura com gola em V, calção branco, meião verde), sem escudo nem marca,
    com cabelos diferentes para se distinguir. **Não são do elenco**, não conversam, não viram alvo
    do A e não escondem cartão; o jogador os atravessa. Fora da roda (`apoio`), ficam em volta da
    Livia, dentro do campo, e não tocam na bola. No desenho, modelo completo, como os goleiros.
  - **Abre** no toque da Livia na bola, com ela sem lance de gol e pelo menos um companheiro de
    pé (`podeFazerRoda`). Losango de `RAIO_RODA` (3,5 m: vizinhos a ~4,9 m, opostos a 7 m) com o
    centro ao lado da Livia, preso a `RAIO_RODA + MARGEM_RODA` das linhas; cada um vai para a vaga
    mais perto, a Livia primeiro.
  - **Passe**: quem tem a bola segura `TICKS_SEGURAR_RODA` (0,75 s), ou só `TICKS_MIN_SEGURAR`
    com o jogador a até `DIST_PRESSAO_RODA`, e passa a `VEL_PASSE` (18 m/s), rasteiro. Escolhe
    quem já está na vaga (`DIST_PRONTO`), nunca devolve para quem acabou de passar, e prefere a
    linha mais longe do jogador e o receptor mais longe dele. Cada passe recebido é um toque
    (`roda.toques`); a bola sai do pé solta por `TICKS_PASSE_SOLTO`, para quem passa não grudar
    nela de novo.
  - **Roubo**: o jogador de pé a até `ALCANCE_ROUBO` (0,6 m, maior eixo) da bola baixa, passado o
    `TICKS_PASSE_SOLTO`: corta o passe ou toma do pé de quem segura. Fecha a roda, soma
    `roda.roubadas`, grava `roda.ultimaRoubada` (a `TelaRpg` mostra `rpg.futebol.roubou`), a bola
    fica parada com ele e a Livia espera `TICKS_RECARGA_ROUBO` (1,5 s) antes de tentar de novo.
    Medido com bots em 40 partidas: correndo atrás da bola, rouba ~45%; correndo para quem vai
    receber, ~65%; andando ou parado, nunca. Com o bote (o R), o alcance cresce, e o R segurado
    rouba sozinho em ~80% das rodas (ver "Bote").
  - **Dez toques** (`TOQUES_RODA`) sem roubo: o passe vai para a Livia, que fecha a roda e parte
    para o gol esquerdo como antes. Os goleiros não mudam.
  - **Soco** num companheiro: cai pela linha do tempo do tombo, como um figurante, e solta a
    bola; quem tinha que receber passa a ser o mais perto de pé. A roda também fecha com o
    jogador fora da rua ou com a bola esperando voltar ao centro.
  - **HUD**: com a roda aberta, embaixo do placar, o contador `rpg.futebol.toques` ("Toques
    5/10") com barra (`--toques`). A assinatura do HUD inclui toques, roubada, placar e fim.
  - Regras em `tests/rpg.bobinho.test.ts` (passe de verdade, roubo no passe e no pé, gol depois
    dos dez toques, vencível pelo bot que corre e invencível parado, soco, rng intocado, replay).
- **Placar Lívia x Você** (`estado.placar`, `marcarNoPlacar` em `bola.ts`): cada gol soma para
  quem ataca aquele gol (gol contra conta para o outro time, como em `ultimoGol`). **Quem chega a
  `GOLS_PARA_VENCER` (5) primeiro vence**: grava `placar.fim` (tick, vencedor e o placar final),
  soma `vitorias` ou `derrotas` e a bola espera `TICKS_FIM_DE_JOGO` (4 s) em vez de
  `TICKS_VOLTA_GOL`; na vitória, confete (`estado.festa`) em volta do jogador. Quando a bola volta
  ao centro, o placar zera. **Mora no motor**: o fim de jogo muda quando a bola volta, e o replay
  precisa repetir igual. No HUD, no alto ao centro, "Lívia 2 x 3 Você" (`rpg.futebol.placar`; o
  nome **Lívia**, com acento, é o mesmo nos três idiomas, há teste), enquanto `placarNaTela`: na
  rua, fora da corrida, com o jogador dentro do campo, a roda aberta, a Livia atacando, o placar
  diferente de zero ou o fim de jogo na tela. O fim mostra `rpg.futebol.vitoria` ou
  `rpg.futebol.derrota`. Regras em `tests/rpg.bobinho.test.ts`.
- **Goleiros** (`src/engine/rpg/goleiros.ts`, `estado.goleiros`, um por gol): **não são do elenco**,
  não conversam, não viram alvo do A e não escondem cartão. O do gol direito (que o jogador ataca)
  é do time da Livia e veste as cores dela (`APARENCIAS.goleiro_verde`: camisa verde-escura com
  gola em V, calção branco, meião verde, sem escudo nem marca); o do esquerdo é "do jogador", de
  roupa de goleiro toda preta e manga comprida (`APARENCIAS.goleiro_preto`). Ficam `RECUO_GOLEIRO`
  à frente da linha, entre as traves (sem sair da boca), acompanhando a bola em z a `VEL_GOLEIRO`:
  com a bola vindo, para onde ela cruza a linha; senão, no meio do caminho entre ela e o centro do
  gol; com a bola esperando voltar ao centro, no centro do gol.
  - **Defesa: 50%, sorteada no `estado.rng`.** No tick em que a bola passa a vir para dentro do gol
    pela frente do goleiro (entre ele e o fundo da rede, entre as traves e, pela reta e pela
    parábola, por baixo do travessão; `ameaca`), ele sorteia `proximo(estado.rng) <
    CHANCE_DEFESA_GOLEIRO`. Defendeu: a bola volta para o campo pela frente dele (`REBOTE_GOLEIRO`,
    no mínimo `VEL_MIN_REBOTE_GOLEIRO`, solta do pé por `TICKS_BOLA_SOLTA`), soma `defesas`,
    grava `ultimaDefesa` (a `TelaRpg` mostra `rpg.futebol.defesaGoleiro`) e o autor não muda. Não
    defendeu: soma `vazados`, mergulha para o lado errado (`mergulho`) e a bola segue. Um sorteio
    por lance: enquanto ela continua vindo, não sorteia de novo; chute para fora, por cima ou que
    não vem para o gol não sorteia. Vale para o jogador, para a Livia e para a bola conduzida.
    Depois de defender ou sofrer, fica `TICKS_MERGULHO_GOLEIRO` no chão do mergulho (só não anda;
    ainda sorteia).
  - **Impacto no sorteio**: cada lance no gol gasta **um** número do `estado.rng`. Cartões e a
    cena do elenco saem no `criarMundo`, antes de qualquer chute, e não mudam; o que muda é o que
    o rng sorteia depois (figurantes andando e nas próximas cenas, lugar dos balões). O replay
    refaz os mesmos chutes na mesma ordem, então o servidor chega no mesmo mundo.
  - Rodam depois da Livia e antes da bola em `passo`; o sorteio (`defesaDosGoleiros`) roda dentro
    de `passoBola`, depois de a bola andar e antes de contar o gol, para o chute rápido não entrar
    sem passar por ele.
  - **Soco**: caem pela linha do tempo do tombo (o arrasto não os leva para longe do gol) e **no
    chão não defendem nem sorteiam**: gol com o goleiro caído vale. De pé, voltam para a frente do
    gol.
  - **Bola parada** entre o goleiro e a linha: ele a tira para o campo, sem sorteio e sem contar
    defesa. Bola parada no campo, ele só acompanha.
  - **Com a Livia e o jogador**: os dois os atravessam, como aos figurantes, e eles não tocam na
    bola fora da defesa e da reposição. A Livia defende antes deles (o chute passa primeiro por
    ela), e a meta dela fica à frente do goleiro, sem sobrepor.
  - Regras em `tests/rpg.goleiros.test.ts`: taxa perto de 50% em 600 chutes e em 40 sementes, um
    número do rng por lance e nenhum no chute para fora, é vencível (cada semente tem defesa e
    gol), os chutes da Livia, gol contra, soco, bola parada, bola esperando e determinismo.
- **Michael** (`src/engine/rpg/michael.ts`, `estado.michael`): NPC homenagem ao Michael Jackson,
  a **dica secreta dos cartões**. **Não é do elenco** (como a Livia): não se escolhe, não conversa,
  não esconde cartão; o A nele é só o grito. Nome na copy: `rpg.nomes.michael` ("Michael").
  Aparece só na cena do jogador e vai de esconderijo **com cartão** em esconderijo com cartão
  daquela cena (`estado.cartoes.escondidos`, na ordem de `ESCONDERIJOS`, inclusive os já achados):
  para **afastado**, a `DIST_PARADA_MICHAEL` do objeto (4 × `LARGURA_BONECO`: 3,32 m da borda
  dele à borda do objeto, o boneco tem 0,83 m de braço a braço), para não entregar onde está o
  cartão; fica `TICKS_PARADA_MICHAEL` (240 ticks, 4 s) olhando o objeto e segue para o próximo, em volta para sempre. **Na rua corre**
  (`VEL_MICHAEL_CORRENDO`, a do jogador correndo), de jaqueta vermelha aberta e calça vermelha;
  **dentro, anda** (`VEL_MICHAEL_ANDANDO`), de roupa preta. `michael.visual` sai da cena
  (`michael_rua`/`michael` em `APARENCIAS`): cabelo preto até o ombro, só cores e formas, sem logo
  nem arte de ninguém. **Cena sem cartão: ele não aparece** (`michael.cena = null`). A cada entrada
  numa cena (`entrarMichael`, também no `criarMundo`), começa parado no primeiro ponto.
  - **Mora no motor**, como a Livia: anda a cada tick e o replay do ranking refaz tudo. Não gasta o
    `estado.rng` (há teste) e é só `+ − × ÷`. O caminho sai de uma **grade fixa por cena**
    (`CELULA_MICHAEL`, 0,2 m), calculada uma vez a partir do mapa (célula livre para o raio dele e
    alcançável de onde o jogador entra na cena), e de um campo de custo por parada (Dijkstra com
    baldes; a faixa dos carros custa `CUSTO_FAIXA_MICHAEL`, para ele atravessar a avenida em vez de
    correr por ela). A grade da rua custa ~30 ms, uma vez por carga (no servidor também).
  - Atravessa o jogador e os figurantes; bate nos sólidos e nos carros, que **param por ele** como
    por um pedestre. Travado `TICKS_TRAVADO_MICHAEL` querendo andar (um carro parado de frente),
    anda de lado por `TICKS_DESVIO_MICHAEL`.
  - **Parada** (`paradaDoEsconderijo`, calculada uma vez por esconderijo): a célula da grade
    alcançável e fora do asfalto (decorações `asfalto` da cena) mais perto de `DIST_PARADA_MICHAEL`
    sem ficar mais perto que isso; onde não cabe, a mais longe que houver. Hoje cabe nos 146,
    inclusive nos interiores (há teste: de 3,32 a 3,35 m, nunca no asfalto).
  - **Soco**: cai pela linha do tempo do tombo, como um figurante, e de pé retoma a volta de onde
    estava.
  - **Grito pelo A** (Espaço ou E no teclado), não pelo ponteiro: com ele de pé ao alcance, o
    Michael vira alvo do A (`tipo: 'michael'`, aviso `rpg.acao.michael`, "Chamar o Michael").
    **Alcance generoso**, porque ele corre: `ALCANCE_MICHAEL` (1,8 m da borda do jogador à dele, o
    dobro do A normal). **Prioridade**: porta, conversa, quadro e corrida ganham dele; contra o
    revistar, fica o mais perto (empate é do revistar). O A grava `michael.gritoEm`, sem revistar
    nada; a `TelaRpg` toca o grito (`tocarGritoDoMichael`) e mostra o balão `rpg.michael.grito`
    ("Hee-hee!"), uma etiqueta do elenco com o grito no lugar do nome. Não tem clique nem cursor
    de mão (a Livia continua com os dois). O código `clicarMichael` do replay ficou no fim de
    `COMANDOS_RPG` **sem efeito** desde o rpg-30, só para os códigos não mudarem de sentido.
  - **O grito é slot de som** (`src/features/som/arquivos/michael-grito.(mp3|ogg|wav|webm)`,
    `import.meta.glob` em `efeitosSonoros.ts`): com o arquivo, toca o arquivo pelo `AudioContext`
    único (decodificado ao abrir o jogo); sem ele, um falsete sintetizado em duas sílabas. Hoje o
    slot tem o `michael-grito.mp3` que o André mandou e autorizou (jogo interno): 0,9 s, mono,
    96 kbps, 11 KB, com o silêncio do começo cortado. Arquivo novo no slot só com direito de uso.
    Tabela em `docs/ASSETS.md`, seção 8.
  - Regras em `tests/rpg.michael.test.ts` (volta por todos os pontos com cartão, parada de 240
    ticks, roupa e passo por cena, rng intocado, soco, toque no replay, carro que para).
- **Carros** (`src/engine/rpg/carros.ts`, `estado.carros`): **moram no motor**, porque param
  pelo jogador a cada tick e o trânsito precisa repetir igual. Seis carros fixos (cor e posição de
  saída em `criarCarros`), três por faixa (`FAIXAS_CARROS` em `cenas.ts`: z 11,6 indo para −x, z 14,6
  indo para +x); não sorteiam nada (não gastam o `estado.rng`) e é só `+ − × ÷`. Andam a `VEL_CARRO`
  (25 km/h) e, passados `MARGEM_FORA` além da borda, reaparecem do outro lado (esperam, parados, se a
  entrada estiver ocupada). Rodam também com o jogador dentro de um prédio. **Carro não atropela:
  para.** Olha só para a frente do para-choque, na faixa dele mais `MARGEM_FAIXA` de cada lado (quem
  está na beira, entrando, conta): jogador, pedestre e Michael (só com o jogador na rua), a bola e o
  carro da frente. A partir de `DIST_FREIO` freia aos poucos (`freando` acende a luz de freio no desenho),
  para a `DIST_PARADA` e só volta a andar quando o caminho abre, acelerando por `ACEL_CARRO`. Quem
  está ao lado da carroceria não para o carro: senão dois se travavam para sempre. A carroceria é um
  **sólido que anda**: bloqueia jogador, figurante e bola (que quica nela), e como o carro nunca
  anda para dentro de ninguém, ninguém fica preso dentro dele (há teste com muitas travessias).
  Freou pelo jogador vindo a mais de metade da velocidade: grava `estado.buzina` (o tick), no
  máximo uma a cada `TICKS_ENTRE_BUZINAS`; a `TelaRpg` toca o efeito `'buzina'`. Desenho em
  `renderizador.ts` (`desenharCarros`, interpolado por `xAnterior`), com o modelo `carro` de
  `modelos.ts`. Regras em `tests/rpg.carros.test.ts`.
- **Mobiliário de rua e Praça da Baleia** (`cenas.ts`): lixeiras laranja (`lixeira`, variante
  `rua`), bancos e estações de patinete (`estacao-patinetes`, com patinetes parados) nas duas
  calçadas, todos fora do asfalto (há teste). Duas faixas de pedestre (x 31,5 e 67,5). A praça
  (`PRACA`: x 58 a 80, z 21 a 43) fica do outro lado da avenida, em frente ao feirão, colada no
  campo: entre o fundo do gol direito e a praça sobra um corredor de 2,5 m (há teste), para a bola
  e o jogador chegarem atrás da rede. Tudo nela é posto relativo a `PRACA.x`: piso de pedra clara com faixas escuras, gramados, árvores, bancos, lixeiras, a placa
  `placa-praca` (nome em `rpg.placas.praca`) e o monumento `baleia` (aço facetado, cabeça no chão,
  corpo em arco, cauda alta; tirado de `media/referencias/monumento-baleia.png` na store; com um
  gorro de Papai Noel no alto da cabeça, `gorroDaBaleia` em `modelos.ts`, só desenho), que se
  olha com o A (`rpg.dialogos.baleia`) e esconde cartão como qualquer objeto com diálogo.
- **MASP** ao lado do feirão (`MASP` em `cenas.ts`, foto em `media/referencias/predio-masp.png` na
  store): caixa de vidro azul suspensa por dois pórticos vermelhos, com **vão livre por onde se
  anda**. Na colisão só contam os quatro pilares (`pilar-masp`) e o hall do fundo (`masp-hall`, z 0
  a 3,8); a caixa e as vigas são `suspensos` da cena (`Suspenso`: retângulo com `y` e `altura`), só
  desenho, que o motor ignora. O hall fechado no fundo existe também para a caixa não esconder o
  jogador: com a câmera em (1, 1, 1), quem passa por baixo dali para a frente continua à vista.
  Pilares e hall estão em `NAO_ESCONDE`: são o prédio.
- **Manifestantes do MASP** (`src/engine/rpg/manifestantes.ts`, `estado.manifestantes`): seis
  pessoas paradas na frente do vão livre (`MANIFESTACAO.casas` em `cenas.ts`), cada uma com um
  cartaz. Com o jogador dentro de `MANIFESTACAO.area` (`estado.protesto`), cada uma vai para a sua
  vaga numa roda em volta dele (`RODA`, seis pontos a ~1,3 m escritos à mão, sem trigonometria) e o
  segue a `VEL_MANIFESTANTE` (um pouco menos que o andar: correndo, ele os deixa); fora da área,
  voltam para a casa a `VEL_MANIFESTANTE_VOLTA`. **Moram no motor**, como os carros, porque seguem
  o jogador a cada tick, e **não gastam o `estado.rng`**: nada é sorteado (casa, aparência e
  cartaz são fixos por id), então cartões, figurantes e o resto da partida saem iguais com ou sem
  eles (há teste). **Não prendem o jogador:** ele os atravessa, como aos figurantes; eles batem nos
  sólidos e nos carros. O alvo fica preso no `limite` (a borda de z para antes do asfalto: nunca
  entram na faixa dos carros) e, atrás da linha da calçada, no `vao` (na frente do hall);
  `MANIFESTACAO.paredes` são paredes só deles, que fecham os corredores das pontas do vão e o
  feirão, onde ficavam presos. Travado num poste ou pilar (o passo reto não sai do lugar), anda de
  lado por `TICKS_DESVIO_MANIFESTANTE`. Não conversam, não apanham, não viram alvo do A e não
  escondem cartão. **Cartaz é só desenho** (`desenharManifestantes` no renderizador): braços para
  cima, cabo e papelão de frente para a câmera (não gira com o corpo, para a frase ser lida),
  balançando pelo pé do cabo com `Math.sin` do tempo (mais forte com o protesto). As frases moram
  em `rpg.manifestantes.placas` (lista, na ordem do índice `placa`), nos três idiomas, e vão para
  a textura por `TextosDaCena.cartazes` (`cartazProcedural`, até três linhas); cores em
  `COR_CARTAZ`. Frase de cartaz é piada com o mundo do jogo (café, reunião, fila do banco,
  patinete, crachá): nada político, partidário ou ofensivo.
- **Quarteirão** (`QUARTEIRAO` em `cenas.ts`): três ruas novas fecham, com a avenida, a volta
 em torno do campo e da Praça da Baleia: a da esquerda (x 12 a 18), a da direita (x 84 a 90) e a
 de baixo (z 46 a 52), todas com 6 m de asfalto e calçada de 2,5 m, com carros (`FAIXAS_CARROS`
 ganhou as faixas delas) e faixas de pedestre com travessia em `x` ou `z`. **Prédios só "em
 cima"** (`prediosDaQuadra`, sorteio fixo por LCG escrito à mão, sem `estado.rng`): na câmera
 (1, 1, 1), o que fica além da rua da esquerda (−x) aparece no alto da tela, atrás da pista;
 prédio além da rua de baixo (+z) ou da direita (+x) ficaria na frente da câmera e taparia a
 corrida, então ali não há (há teste). Prédio da quadra é prédio: não esconde cartão.
- **Corrida de patinetes** (`src/engine/rpg/corrida.ts`, `estado.corrida`): o A numa estação de
 patinetes (`interacao: { tipo: 'corrida' }`, aviso `rpg.acao.corrida`) leva o jogador e
 `RIVAIS_CORRIDA` (10) pessoas do elenco ao `GRID` na avenida, o jogador em
 `LUGAR_DO_JOGADOR_NO_GRID`; contagem de `TICKS_LARGADA` (3 s, "3, 2, 1, Vai!") e
 `VOLTAS_CORRIDA` (3) voltas de ~216 m pelos checkpoints da `PISTA`, em ordem (pular checkpoint
 não conta; a volta fecha na linha de chegada quadriculada, `LINHA_DE_CHEGADA`). **Mora no
 motor**, como os carros: rivais desviam do trânsito a cada tick e o resultado precisa repetir
 igual. **Não gasta o `estado.rng`** (há teste): quem corre são os 10 do `ELENCO` depois do
 escolhido, a partir de uma posição que muda com o tick da largada; cada corrida traz outro
 pelotão sem sortear. Quem do elenco está correndo some do mapa a pé até a corrida acabar.
 - **Patinete do jogador**: o direcional guia (já em eixos do mundo), acelera até
 `VEL_PATINETE_CORRIDA` (8,5 m/s) e freia solto. **Turbo** no Shift ou no » (o botão de correr
 vira turbo na corrida): `FATOR_TURBO` por `TICKS_TURBO` (2,5 s) e recarga de
 `TICKS_RECARGA_TURBO` (15 s) contada depois de acabar; o HUD mostra o medidor (`--turbo`).
 - **Queda**: bater num carro ou num pedestre de pé derruba do patinete pela linha do tempo do
 tombo (o pedestre cai junto) e, ao levantar, renasce no centro do último checkpoint, virado
 para a pista, com a invulnerabilidade de depois do tombo; embaixo de um carro, tenta a linha do
 outro lado da pista e o centro do checkpoint, e só então espera o carro passar. Esperar só não
 bastava: o jogador parado na faixa depois da chegada segura os carros, e o carro parado em cima
 do ponto de renascer prendia o rival no chão para sempre (apareceu na semente 2 do teste da
 corrida inteira). **Raspão de lado não derruba**: andando reto, a caixa do teste de batida é
 `RASPAO_CORRIDA` mais estreita na largura e a colisão normal segura o encostado; de frente,
 vale a caixa inteira. Corredores se atravessam, como figurantes.
 - **Rivais**: velocidade própria (`VEL_RIVAIS`, um pouco abaixo do jogador) e turbo nas retas
 livres (`RETA_PARA_TURBO`). Miram o próximo checkpoint deslocados na normal do **trecho**
 (do checkpoint anterior), não da esquina, senão subiam na calçada. Olham `VISAO_RIVAL` à
 frente, desviam para o lado com mais espaço (`LIMITE_LATERAL`) e freiam
 (`FATOR_FREIO_DESVIO`, `FATOR_FREIO_PERTO` a menos de `DIST_FREIO_PERTO`); presos, voltam a
 linha para o centro. Também caem e renascem.
 - **Fim**: a chegada do jogador grava `estado.festa` na linha de chegada (o confete dos
 balões) e abre o resultado; a classificação (`classificacaoFinal`) segue atualizada enquanto
 os rivais chegam, com a posição do jogador já fixa. A ou B fecham e o jogador desce do
 patinete onde parou, depois da linha. O II da pausa tem "Sair da corrida" (`abandonarCorrida`), na fileira dos botões, entre Continuar e Menu. Na corrida, a troca
 de personagem, o soco e o chute ficam fora; a câmera abre (`ALTURA_VISIVEL_CORRIDA`) e olha à
 frente do patinete e, no resultado, para a linha de chegada, com o pódio
 (`src/features/rpg/corrida/ResultadoCorrida.tsx`) na metade direita. Desenho em
 `cena3d/corrida3d.ts` (patinetes, chama do turbo, marcador do próximo checkpoint); sons
 `'contagem'`, `'largada'`, `'turbo'` e `'queda'`. Regras em `tests/rpg.corrida.test.ts`, e o
 golden master do mundo tem uma corrida inteira.
- **Colisão** um eixo de cada vez (desliza na parede; se sair de um sólido para dentro de outro,
  aquele eixo fica onde estava). **Interação**: o A vale para o elemento mais
  perto dentro de `ALCANCE_INTERACAO`, medido da borda do jogador à borda do elemento; o motor
  publica esse alvo em `estado.alvo` e o HUD mostra o aviso. Diálogo aberto trava o andar; A
  passa a fala, B fecha. Fora do diálogo, o B abre o menu (pausa), e isso é da tela, não do motor.
- **Falas** em `rpg.dialogos.<id>` como lista, e o mapa diz quantas são (`linhas`):
  `tests/rpg.mundo.test.ts` confere os dois nos três idiomas. `tests/i18n.test.ts` trata lista
  como chaves `0`, `1`…, então fala a menos num idioma acusa.
- **Golden master** do mundo em `tests/rpg.mundo.test.ts` (um passeio fixo por todas as cenas e
  outro da calçada ao gol, conduzindo e chutando, sem a Livia no lance e com o goleiro de verde
  sorteando pela semente; os dois atravessam a avenida, então o trânsito entra no resultado): muda só junto com `VERSAO_MUNDO` nova. As
  regras da bola ficam em `tests/rpg.futebol.test.ts`; as da carga, da altura, do quique e da
  bola presa no pé, em `tests/rpg.chute.test.ts`.
- **Replay do ranking** (`src/engine/rpg/replay.ts`): o log é `[tick, código]` (ou `[tick,
  código, personagem]` na troca) e guarda **só mudanças**: direção, correr e segurar o chute valem
  até mudar; botão (A, B, soco, chute, toque na Livia) só naquele tick; troca de personagem e
  sair da corrida, que acontecem fora do passo, entram no log com o tick de antes do passo e são
  aplicadas antes dele. **Código novo entra no fim de `COMANDOS_RPG`.** Quem grava é o
  `controladorRpg` (`criarGravadorRpg`), e o `trocarPersonagem`/`abandonarCorrida` dele só grava
  quando a troca aconteceu. Coisa nova que mexa no estado fora do `passoMundo` precisa entrar no
  log, senão o servidor chega em outro mundo. `validarLogRpg` lança `LogInvalidoRpg` (tick fora de
  ordem ou de faixa, código desconhecido, dois do mesmo tipo no tick, personagem que não existe);
  `simularMundo` refaz a partida e devolve `concluidoEm`, e o replay para no tick depois do último
  comando (o último cartão sai de um A), então log que não conclui não gasta o servidor até
  `TICKS_MAX_RPG` (2 h). **Golden master do replay** em `tests/rpg.replay.test.ts`, com o log fixo
  `tests/fixtures/replay-rpg.json` gerado pelo bot (`scripts/botRpg.ts`, que acha os 26 cartões
  olhando onde estão): mundo novo = `node scripts/fixture-replay-rpg.ts` e snapshot novo.
- **Custo do passo**: o servidor refaz cada tick, a ~15–25 µs na rua. A colisão
  (`colisao.ts`) guarda os bloqueios por cena só com os quatro campos (objetos de formatos
  diferentes deixavam o V8 ~5× mais lento) e, em cada eixo, só testa o que cruza a faixa do outro;
  os candidatos do A são descartados pelo alcance antes de montar objeto. Tudo com as mesmas contas
  na mesma ordem: o golden master do mundo não mudou. Otimização no motor tem que manter isso.
- **Desenho 3D** (`src/features/rpg/cena3d/`): câmera ortográfica isométrica de verdade (direção
  1, 1, 1), seguindo o jogador; interiores com as paredes da frente baixas para a câmera ver a
  sala. Cada `visual` do mapa tem um construtor em `modelos.ts`; visual sem construtor vira caixa
  cinza. Tudo que a troca de cena aloca na GPU passa pela `Fabrica` e é liberado junto.
- **Arte data-driven:** todas as cores em `src/features/rpg/visual/paleta.ts`. Imagens entram por
  slot: arquivo com o nome certo em `src/features/rpg/arte/<pasta>/` substitui o provisório, sem
  código (`import.meta.glob` em `slotsDeArte.ts`). Lista de slots, proporções e transparência:
  `docs/ASSETS.md`. Slot novo entra lá e no `slotsDeArte`/`arteDoHud`. As texturas do three.js
  carregam depois da cena aparecer (o provisório aparece primeiro); quando a arte pesar, passar
  por uma carga antes do Jogar, como a do canvas 2D.

### Regras técnicas (valem para qualquer jogo em cima do template)

- **Passo fixo de 60 ticks/s.** `passo(estado, acao)` avança exatamente um tick; o motor nunca
  recebe "tempo decorrido". A UI acumula o tempo real e chama `passo` quantas vezes precisar
  (`src/features/jogo/controladorJogo.ts`), e o desenho interpola entre o tick anterior e o atual.
- **Só aritmética básica na simulação** (`+ − × ÷`, `Math.floor/min/max/imul`). `Math.pow`, `exp`
  e trigonometria podem dar resultados diferentes entre motores JS, e o servidor precisa chegar
  no mesmo número que o celular. Animação e desenho podem usar o que quiserem: ficam na UI.
- **Aleatoriedade só em `src/engine/rng.ts`** (mulberry32, inteiros de 32 bits). O estado do rng
  mora dentro do `EstadoPartida`, que é dado puro: `structuredClone` copia a partida inteira (o
  bot de simulação depende disso). `Math.random()` fora do rng é proibido. Para ids,
  `crypto.getRandomValues()`.
- **Ranking por replay:** o cliente envia seed + log de decisões (`ComandoLog`: `[tick, código]`,
  o código é o índice da ação em `ACOES`), nunca o placar. `simularPartida(seed, log)` refaz a
  partida inteira e é a mesma função no navegador e na Edge Function. Log fora de ordem, tick
  repetido ou código desconhecido lança `LogInvalido`. Partidas acima de `TICKS_MAX` (30 min) são
  inválidas. **Ação nova entra no fim de `ACOES`**, nunca no meio: o código de um log antigo
  passaria a significar outra ação.
- **Motor puro:** não importa UI, DS, `data/`, `features/`; não toca em `localStorage`, `window`,
  `document`, `fetch` ou relógio. Imports internos com extensão `.ts` explícita (Node e Deno rodam
  direto). `tests/fronteiras.test.ts` trava isso.
- **Dependência numa direção só:** `screens → features → data → engine`. `components/` é folha.
- **Consumo pelo barrel** (`src/engine/index.ts`); só `scripts/` e `tests/` importam por dentro.

### Balanceamento e testes

- Toda constante de balanceamento mora em `src/engine/constantes.ts`. Mudou uma → sobe
  `VERSAO_REGRAS`, roda a simulação e mostra o antes/depois no PR.
- `tests/motor.golden.test.ts` é **contrato**: seed fixa entra, resultado fixo sai. Snapshot que
  quebra num refactor significa refactor errado. Só se atualiza quando mudar o jogo é o objetivo
  declarado, junto com `VERSAO_REGRAS` nova (`npx vitest run -u`). Jogo novo começa apagando
  `tests/__snapshots__/` e gerando os seus.
- `tests/pista.sim.test.ts` garante que a pista é passável: o bot sobrevive 60 s em várias seeds.
  Falhou = o gerador montou um trecho impossível.
- **Balanceamento se valida com simulação em volume**, não com uma partida no navegador:
  `npm run sim:partidas -- --partidas 30 --minutos 5`. O bot (`scripts/bot.ts`) olha o futuro e
  joga melhor que qualquer pessoa: é o teto de habilidade, não o jogador médio. A simulação também
  reproduz cada log com `simularPartida` e acusa divergência de determinismo.
- Referência `exemplo-1` (10 partidas do bot, 3 min cada): 10 de 10 no limite, 1.703 m.

---

## Arte do canvas

- **Tudo que o canvas desenha é decodificado antes da partida**, como `ImageBitmap`
  (`carregarArte` em `src/features/jogo/arte/carregarArte.ts`). A carga começa na primeira tela, a
  `TelaCarregamento` (`src/features/carregamento/screens/`), um **load fake** sem marca: a barra
  enche por tempo (`DURACAO_MS`, 2 s), não pelo que baixou, porque a arte decodifica quase na hora
  e a tela só piscaria. Sem a carga `liberada`, a barra para em 95% e espera (depois de 15 s a
  carga libera de qualquer jeito e o canvas desenha o vetor de reserva); cheia, segue para o nome do
  jogador (depois do pedido de girar, se houver) e dali para a home.
  A home continua conferindo `liberada` no Jogar. A antiga abertura animada da GAS Games saiu do
  jogo. A splash da casca Android ainda usa a cor clara dela (`#F8F7FA` em `res/values/cores.xml`):
  trocar pela do carregamento é versão nova da casca. Motivo: um `<img>` só é decodificado no
  primeiro `drawImage`, dentro do quadro. Medido no desktop: até 22 ms por imagem (um quadro tem
  16,7 ms). `img.decode()` **não** resolve para canvas (mesmo custo); `createImageBitmap` resolve
  (0,6 ms). Imagem nova do canvas entra na lista de `carregarArteDoJogo`, nunca por `new Image()`
  solto. SVG não passa por `createImageBitmap` em todo navegador e cai no `<img>` de reserva: para
  arte pesada, use WebP/PNG.
- **Custo do quadro no celular** (`src/features/jogo/densidade.ts`): o canvas não passa de
  densidade 2 (`DENSIDADE_MAX`); com 3, eram ~2340 × 1080 pixels por quadro sem detalhe a ganhar.
  A arte é decodificada já no tamanho que a tela mostra (`fracaoDaArteNaTela`, mais `escalaUtil`
  para folhas com resolução sobrando) e nunca acima de 4096 px de lado, o limite de textura de
  muita GPU Android. Por isso **quem desenha mede pelo tamanho real da imagem**: proporção, ou
  `desenharQuadroDaFolha` para folhas de quadros. Recortar pelas medidas do arquivo pega o quadro
  errado.
- Efeito que precisa de máscara ou degradê sobre parte da tela passa por um canvas à parte só na
  faixa do efeito: com o canvas do tamanho da tela, limpar, mascarar e copiar a tela inteira várias
  vezes por quadro derrubou o Hora do Banho no celular.

---

## Música e efeitos

- Web Audio, não `<audio loop>`: o elemento deixa um buraco a cada volta. Um `AudioContext` só
  para música e efeitos (`src/features/som/contextoAudio.ts`). O navegador só libera som depois de
  um gesto, então todo toque ou tecla tenta destravar (o iOS volta a suspender o áudio depois de
  uma ligação). O contexto dorme só com o jogo em segundo plano; música desligada é volume zero,
  não contexto suspenso, senão os efeitos ficariam mudos junto.
- `tocadorMusica.ts` aceita trilha gravada (`url` + `inicio`/`fim`) ou sintetizada. O exemplo usa
  arpejos sintetizados (`trilhasExemplo.ts`) para não carregar mp3. **Gravação de verdade quase
  nunca é loop:** o loop é um trecho de compasso a compasso (`inicio`/`fim`), e a emenda é feita
  ao decodificar, cruzando o começo com o que vinha depois do `fim`. Trilha regravada = medir
  `inicio`/`fim` de novo; valores velhos numa gravação nova dão um tropeço a cada volta.
- **Slot de som**: como os de arte, arquivo com o nome certo em `src/features/som/arquivos/`
  substitui o som sintetizado, sem código (`import.meta.glob`). Hoje só o grito do Michael
  (`michael-grito`, `docs/ASSETS.md` seção 8). O precache da PWA leva mp3, ogg, wav e webm.
- A pausa e o fim de partida só abafam a trilha (`abafarMusica`). Efeitos (`efeitosSonoros.ts`)
  saem do que o motor já fez (moeda contada, saída do chão), não do toque, e não seguem o switch
  da música.
- Chave de API de geração de música/som (se houver) mora em `.env.local` e só o script usa. O
  jogo nunca chama a API: toca os arquivos gerados.

---

## Save do jogador

[Onde mora o save: `localStorage`, conta, ambos.]

Toda chave do aparelho usa o prefixo `ID_JOGO` (`src/configuracao.ts`): recorde em
`<ID_JOGO>:recorde`, música em `<ID_JOGO>:musica` (`'0'` desliga; ausente ou qualquer outro
valor conta como ligada), último nome digitado em `<ID_JOGO>:nome` (só sugestão na tela do nome, nunca preenche sozinho), e o IndexedDB do id anônimo se
chama `<ID_JOGO>`. Troque o `ID_JOGO` **antes** do primeiro deploy: depois, trocar é perder o
save de quem já joga (regra 6 abaixo). Quem toca a música assina `assinarMusica` para reagir ao
switch na hora.

Se houver save local versionado (`VERSAO_ATUAL` + migrations encadeadas `migrarV<n>ParaV<n+1>`):

1. Mudou o formato do estado salvo → incrementa a versão e escreve a migration com defaults neutros.
2. **Nunca mude o formato sem migration.** Alguém está no meio de uma partida agora.
3. **Migration por motivo, não por lote.** Não pegue carona numa migration que existe por outro
   motivo. E não reserve número de versão com antecedência: ele envelhece.
4. Guarda de versão futura (save mais novo que o jogo → trata como inexistente) existe porque
   rollback de deploy é real. Não remova.
5. Validação de forma depois das migrations: campo obrigatório ausente → `null`, como save
   corrompido, em vez de crashar numa tela aleatória.
6. Renomear chave do `localStorage` só por uma função compartilhada que lê a antiga, grava a nova
   e remove a antiga.

---

## Supabase: migrations

### Toda migration aplicada precisa do arquivo no mesmo PR

`apply_migration` (MCP) grava no banco mas **não escreve arquivo no repo**. Aplicar sem versionar
faz banco e repositório divergirem em silêncio. Toda sessão que aplicar migration ou rodar DDL
termina comparando `list_migrations` contra a pasta:

```bash
# versões só no banco — qualquer linha impressa aqui é arquivo faltando
comm -23 <(echo "$VERSOES_DO_list_migrations" | sort) <(ls supabase/migrations | sed -E 's/^([0-9]{14})_.*/\1/' | sort)
```

O nome do arquivo é `<version>_<name>.sql` com a versão **exata** do ledger
(`supabase_migrations.schema_migrations`). Timestamp inventado é pior que arquivo ausente: o
`db push` tenta reaplicar.

A migration do ranking do RPG (`20261203211837_ranking_rpg.sql`) substituiu a do template, que
nunca foi aplicada em projeto nenhum. Depois do primeiro `db push`, só migration nova.

### Migration vai pro ar pelo CLI, não pelo MCP

`apply_migration` grava a versão da hora do apply, não a do nome do arquivo, e cada migration
pedia um segundo PR só pra renomear. `supabase db push` grava a versão do nome do arquivo.

**O Claude:** escreve a migration com `date -u +%Y%m%d%H%M%S` (maior que a última versão do
ledger) e põe no corpo do PR, como tarefa manual do André:

```powershell
npx supabase@[versão] db push --db-url $env:SUPABASE_DB_URL --dry-run
npx supabase@[versão] db push --db-url $env:SUPABASE_DB_URL
```

O `--dry-run` tem que listar **exatamente** as migrations do PR. Lista a mais = arquivo sem
versão no ledger: pare e pergunte. `SUPABASE_DB_URL` vive só na sessão do terminal, nunca no repo.

No zsh do Mac a variável é `$SUPABASE_DB_URL`, não `$env:SUPABASE_DB_URL` (isso é PowerShell). A
versão atual do CLI pede `--remote` para mirar o projeto linkado (`supabase db push --remote`).

### Na rede corporativa, o `db push` não passa: SQL Editor + ledger à mão

No Mac do André, na rede corporativa, `supabase db push --remote` falha com timeout ou
`ECONNREFUSED` no pooler (`aws-0-us-west-2.pooler.supabase.com`, portas 5432 e 6543): a rede
bloqueia a porta do Postgres. Não é senha nem URL errada; trocar de porta não resolve. Caminho que
funcionou em 04/12/2026:

1. Copiar o arquivo da migration (`pbcopy < supabase/migrations/<arquivo>.sql`), colar no SQL
 Editor do painel e rodar.
2. Registrar a versão no ledger, no mesmo SQL Editor, com a versão **exata** do nome do arquivo
 (sem isso, o próximo `db push` tenta reaplicar):

```sql
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (
  version text not null primary key, statements text[], name text
);
insert into supabase_migrations.schema_migrations (version, name)
values ('<versão>', '<nome>');
```

A `20261203211837_ranking_rpg` foi aplicada assim no projeto `zzjqrfcrshijaevqsmgl`. Fora da rede
corporativa, o `db push` continua sendo o caminho.

### DDL por `execute_sql` é invisível

O setdiff compara versões; DDL rodado direto por `execute_sql` não registra versão nenhuma e
passa limpo. **Use `apply_migration`/arquivo para qualquer DDL.** A checagem que pega DDL
escapado é reconstruir: criar uma **branch do Supabase** (reaplica a pasta num banco vazio) e
comparar `information_schema.columns` contra produção. Faça isso cedo e de vez em quando: no
THE IMMORTAL, a pasta "reconstruía o schema" no papel e falhou em 54 de 87 migrations quando
alguém finalmente testou.

---

## Supabase: Edge Functions

- **Edge Function é exceção.** Só vira function o que exige dado que o cliente não pode ter, ou
  o que precisa ser verdade sem confiar no cliente (validação, rate limit, recompensa). O resto
  roda no navegador: latência, offline e custo dependem disso.
- **Function também consome schema.** Ao dropar tabela/coluna, procure nas functions também.
- **JWT do chamador: use `auth.getUser(token)`, nunca `global.headers` do `createClient`.** O
  supabase-js já semeia `Authorization` com a chave anon; um `authorization` minúsculo vira um
  segundo header, os valores são concatenados e o Auth server recusa tudo com
  `401 no_authorization`, sem log de usuário. Parece "sessão expirada" e não é.
- **`verify_jwt` é decisão de produto e só sobrevive no repo.** A ferramenta de deploy tem
  default `true`: redeploy sem o valor certo troca a autenticação em silêncio. **Todo `index.ts`
  declara no cabeçalho o `verify_jwt` esperado.** Funções chamadas por cron, pelo Google (SSV) ou
  sem sessão rodam com `false` e se defendem por assinatura, segredo no Vault ou rate limit.

| Função | `verify_jwt` | Defesa |
| --- | --- | --- |
| `registrar-partida` | `false` | Sem login: refaz a partida do RPG com o motor (semente + personagem + log), nunca aceita o tempo; rate limit por IP (`contar_envio_ip`, 300 partidas/min e 3000 etapas/min, constantes em `validar.ts`). Turnstile pendente. |

- **Toda sessão que deployar function termina comparando produção contra o repo:**

```bash
# slugs em produção sem pasta no repo — qualquer linha impressa aqui é função órfã
comm -23 <(echo "$SLUGS_DO_list_edge_functions" | sort) <(ls supabase/functions | sort)
```

- **Versão do supabase-js pinada no specifier do import** (`jsr:@supabase/supabase-js@x.y.z`),
  nunca `@2` solto: cada deploy resolveria uma versão diferente sem ninguém decidir. `deno.lock`
  não resolve, porque não sobe no deploy.
- Segredos (`service_role`, tokens de API) só como secret de function ou no Vault. Nunca em
  migration, nunca no bundle.

---

## Custo de IA (se houver IA em runtime)

- Teto de chamadas por sessão/partida definido em PRD, não por evento.
- Prompt caching obrigatório no contexto estável.
- Todo caminho com fallback estático: API fora do ar não pode travar o jogo.
- IA nunca influencia o resultado do motor; ela descreve.
- Nunca no precache do service worker. Chave nunca no bundle.

---

## Ranking e anti-fraude

- O payload carrega **decisões, nunca resultados**. O servidor recalcula rodando o mesmo motor.
- Versões separadas: formato do payload, dados de referência, e regras (`VERSAO_REGRAS`).
  Rejeição por versão ≠ rejeição por fraude: códigos de erro distintos, contados separados.
- Id anônimo gerado no cliente é só agrupamento, nunca segurança. Defesa real: rate limit por IP
  + captcha (ex.: Turnstile) no servidor.
- Tabela de ranking não legível direto pelo cliente: leitura só por RPC `security definer`.
- **Quem joga** (`TelaNome`, `src/features/jogador/screens/`): logo depois do carregamento (e do
  pedido de girar: em pé, a moldura 16:9 é uma faixa e o campo ficaria minúsculo), a pessoa
  digita o nome dela, que é o do ranking, não o do personagem. **O campo começa vazio a cada
  carga**: num evento, o aparelho passa de mão em mão, e entrar no ranking com o nome de outra
  pessoa seria fácil sem perceber. O último nome aparece como botão "Usar <nome>", que só
  preenche o campo. Enter ou Confirmar; nome por `normalizarNome`/`nomeValido`. O nome fica no
  estado do `App` e vai para a `TelaRpg`; a home mostra "Jogando como <nome>" com "Trocar
  jogador", que reabre a tela como camada do voltar nativo. No fim, a partida sai sozinha com
  esse nome ("Salvando no ranking como <nome>…"), sem pedir de novo; erro mostra "Tentar de novo".
- **Ranking do RPG:** `public.ranking` guarda uma linha por jogador com a partida em que ele achou
  os 26 cartões no **menor tempo** (`ticks`, empate para quem chegou primeiro), mais semente +
  personagem + log para auditoria. **O servidor refaz em etapas**: a Edge Function tem teto de 2 s
  de CPU por chamada, e uma partida de 30 min passa disso. Cada chamada roda até `ORCAMENTO_MS`
  (1 s); se não acabou, guarda o replay em `replays_pendentes` (texto de `serializarReplayRpg`, que
  guarda −0 e infinitos, que o JSON perderia) e responde 202 com o id, e o aparelho chama de novo
  com `{ continuar: id }` até a resposta final (o formulário mostra "Conferindo a partida… N%").
  Pendente com mais de 1 h expira (410). **Rate limit por IP** (`contar_envio_ip`, janela do
  minuto; `ENVIOS_POR_MINUTO` e `ETAPAS_POR_MINUTO` em `registrar-partida/validar.ts`): 300
  partidas novas e 3000 etapas por minuto. O time (~100 pessoas) joga no mesmo Wi-Fi, atrás de um
  IP só, e muitos terminam no mesmo minuto: 300 é o time três vezes. Uma etapa refaz uns 5 min de
  jogo no pior caso (50 µs por tick), então a partida de 30 min pede ~5 etapas além do envio e a
  de 2 h, ~21; 10 por partida cobre as 300 de até ~1 h. Passou do teto, 429 (`limite`) até virar
  o minuto. Com o limite numa constante da function, mudar o número é redeploy, sem migration. O
  jogo de exemplo saiu do ranking. **Jogador = id do
  aparelho + nome normalizado**, sem diferença de maiúsculas (índice único em `(jogador_id,
  lower(nome))`): "Ana" e "ANA" no mesmo aparelho são uma linha, "Ana" e "Bia" são duas, e só
  o id juntaria todo mundo do evento numa linha. O id é anônimo, no
  **IndexedDB**, não no `localStorage`: o backup da casca Android leva o `localStorage` da WebView
  para o aparelho novo, e o id clonado faria dois aparelhos gravarem como o mesmo jogador. O
  cliente lê pela RPC `ranking_top` (sem `jogador_id`: com ele, qualquer um gravaria no lugar de
  outro) e grava só pela Edge Function `registrar-partida`, que chama `registrar_partida` com
  `service_role`. A regra do nome (`normalizarNome`/`nomeValido`) mora no motor para valer igual
  no navegador e na function. Sem `VITE_SUPABASE_URL` no build, o painel do ranking avisa que
  está fora do ar e o jogo segue. Versão do mundo velha é `versao_mundo` (409), não fraude.
  `tests/ranking.test.ts` roda a pasta de migrations num Postgres em memória (PGlite): ordem pelo
  menor tempo, só a melhor partida por aparelho + nome, pessoas diferentes no mesmo aparelho
  em linhas separadas, e o `anon` sem acesso fora da RPC.
- **Pendentes:** seed emitida pelo servidor (hoje o cliente sorteia), Turnstile, filtro de nome
  ofensivo, e o que fazer com o ranking quando `VERSAO_MUNDO` mudar (hoje mistura versões). O bot
  mostra que achar os 26 sabendo onde estão leva ~75 s: dá para alguém ler a semente do aparelho e
  fazer um tempo impossível, com replay válido. Só a seed emitida pelo servidor fecha isso.

---

## Lojas e anúncios

O jogo é web; as lojas recebem cascas finas. Mudança no jogo vai pro ar com o deploy do site.
Versão nova de loja só quando a casca muda (ícone, permissões, SDK nativo). Detalhes e checklist:
`android/README.md` e `LICOES-LOJAS-E-ANUNCIOS.md`.

1. **A casca anuncia o que sabe fazer.** Quando houver ponte JS↔nativo, uma chamada tipo
   `versaoCasca()` devolve a lista de `capacidades`. Sem a ponte, ou sem a capacidade na lista, o
   site assume casca antiga ou navegador. Nunca presuma a capacidade.
2. **Recompensa só no servidor (SSV).** Nonce criado pelo site, AdMob chama a Edge Function, que
   confere a assinatura do Google. Nada é concedido no aparelho.
3. **Bloco de anúncio novo = PR que adiciona o ID na lista da função SSV, antes de publicar a
   casca.** Bloco fora da lista é ignorado em silêncio: o jogador assiste e não ganha. ID de bloco
   é constante no código (não é segredo), não variável de ambiente. Todo callback ignorado é
   logado com o motivo.
4. **Intersticial premiado exige tela de aviso antes**, com opção de recusar. Trocar de formato
   = trocar também os IDs de teste do Debug.
5. **Frequência de intersticial conta por partida/sessão**, não por ação que pode ficar mais rápida.
   Primeira partida do aparelho sem anúncio.
6. **iOS: `WKAppBoundDomains` bloqueia o SDK do AdMob.** Tirar a lista libera o anúncio e mata o
   cache offline no WKWebView. Decisão a tomar e registrar aqui: [decisão].
7. **Android: dentro da WebView só roda a origem do jogo** (`BuildConfig.ORIGENS_PERMITIDAS`,
   lida pelo `ClienteWeb`). Link para fora abre em Custom Tab. Domínio novo entra na lista
   **antes** de o site mudar de endereço, senão o app abre o próprio jogo numa aba externa.
8. Consentimento: UMP antes do primeiro anúncio onde a lei exigir; no iOS também ATT. Item no
   Perfil reabre o formulário.
9. Build Release das cascas falha se faltar secret de anúncio: nunca publicar com ID de teste.
10. Chave de upload Android em dois cofres fora do repo. Play App Signing ligado. `assetlinks.json`
    só se houver App Links verificados, e então com as duas impressões digitais.

---

## Comandos

```bash
npm run dev
npm run lint            # oxlint
npm run typecheck
npm run test            # golden master e regras do motor, ranking, locales, fronteiras
npm run test:all
npm run build
npm run sim:partidas -- --partidas 30 --minutos 5
```

**Antes de abrir qualquer PR:**
```bash
npm run lint && npm run typecheck && npm run test:all && npm run build
```

**Testes contra fixtures não provam que o banco funciona.** Mantenha smokes que batem no Postgres
real com a chave publishable (a mesma do navegador), fora da suíte padrão. São o único jeito de
pegar uma RLS que fecha demais. E um smoke que codifica o mundo antes da mudança não é portão:
reescreva a asserção para valer nos dois regimes.

---

## Segurança

- `.env` e `.mcp.json` no `.gitignore`. Versionado só `.env.example` (e, se precisar, um
  `.env.production` com **apenas** URL e chave publishable).
- A chave do frontend é a publishable. A proteção real é RLS.
- **Tabela nova nasce com RLS.** `WITH CHECK (true)` em INSERT é ausência de política.
- **Tabela gravável nasce com zero política de INSERT/UPDATE para o cliente.** Quem escreve é
  Edge Function com `service_role`. Nunca "abre e aperta depois".
- **Sempre `with (security_invoker = true)` em todo `create or replace view`.** O replace descarta
  a opção sem aviso e a view passa a atravessar a RLS. Selo `UNRESTRICTED` no painel = alarme.
- Rodar o advisor de segurança do Supabase depois de cada migration.

**Família de erro a reconhecer:** proteção que parece instalada e não protege (`security_invoker`
perdido, `config.toml` que o deploy nunca lê, `deno.lock` que não sobe). É pior que ausência de
proteção, porque ninguém procura mais.

---

## Internacionalização

Português, inglês e espanhol (pt/en/es) desde a primeira tela. Fallback: português.

- Nenhum texto de UI literal no JSX nem em `features/`. Copy em `src/locales/{..}/<ns>.json`.
- O idioma-fonte gera o tipo das chaves: chave inexistente não compila. `tests/i18n.test.ts`
  confere que toda chave existe em todos os idiomas, com as mesmas variáveis.
- O motor não tem idioma. Traduz na exibição, não no dado gravado.
- Número e ordinal por `toLocaleString(localeAtual())`; contagem por plural do i18next
  (`{ count }`, com `_zero` quando o zero existe).

---

## Estilo

- CSS via tokens (`tokens.css`, ou do DS quando existir). Sem hex, px de espaçamento ou font-size
  soltos. Token novo nasce no arquivo de tokens. Cores do canvas ficam na paleta do desenho
  (`desenharCena.ts`), não no CSS.
- Sem `style={{...}}` para valor de design. Exceção: valor calculado em runtime, passado como
  custom property (`style={{ '--progresso': v }}`) com a regra no `.css`.
- Toda tela em `features/*/screens/` tem pasta própria com `Tela.tsx` + `tela.css`.
- Componente que conhece conceito do domínio pertence a `features/`, não a `components/`.
- Bottom sheet, não navegação cheia, para detalhe no meio do fluxo.
- **Sem router, troca de tela precisa resetar o scroll** (hook no componente que decide a tela).
- **O jogo é sempre desenhado na proporção de tela de computador (16:9, referência 1280 × 720).**
  `App.tsx` envolve tudo na `.moldura-tela` (`global.css`), o maior retângulo nessa proporção que
  cabe na janela; o resto vira faixa (*letterbox*). A moldura define `--altura-tela` e `--px` (um
  pixel da tela de referência) e recalcula a partir dele os tokens de tamanho (espaços, textos,
  raios, HUD: `tokens.css`, bloco `.moldura-tela`): numa janela 1920 × 1080 tudo fica 1,5×, sem
  mudar o desenho. Por isso tamanho novo é token em `--px`, nunca `px` ou `rem` solto. Toda tela
  mede o resto pelo próprio contêiner (`cqh`/`cqw`, `clientWidth`). O canvas 3D do RPG segue o
  tamanho real do contêiner (`ResizeObserver`), com densidade até `DENSIDADE_MAX`, e a câmera
  ortográfica tira a largura da proporção real (`ALTURA_VISIVEL` em metros na vertical). Tela nova não usa `vw`/`vh`, `window.inner*` nem
  `position: fixed`: tudo isso escapa da moldura. Jogo em pé troca a proporção ali e a orientação
  no manifesto (`vite.config.ts`) e na casca (`AndroidManifest.xml`).
- **Altura de tela é `var(--altura-tela, 100svh)`**, não `100svh` puro: somado ao padding de
  safe-area, o documento fica maior que a tela no iPhone. No desktop o erro não aparece.

---

## Voltar nativo

Sem router e sem nada empurrado na History API, o voltar do celular **fecha o app**, inclusive
com um bottom sheet aberto. Desde a primeira tela:

- `useVoltarNativoEmCamadas` (`src/features/navegacao/`), com **pilha única no módulo**, não por
  instância: um voltar é entregue só a quem está no topo.
- O botão de voltar **em tela** chama `history.back()`, não o callback de fechar direto.
- Toda tela ou camada nova que abre por cima de outra entra na tabela abaixo.

| Camada | Como |
| --- | --- |
| Seleção de personagens e jogo, abertos pela home (`App.tsx`) | Uma camada só (`useVoltarNativoEmCamadas` com `selecao` ou `jogo`): confirmar troca a tela sem empurrar entrada. O Voltar e o B/Esc da seleção e o botão Menu da pausa e do fim chamam `history.back()` e voltam para a home |
| Janela de configurações (ícone da home) | `useVoltarNativoEmCamadas`; o X, o Esc e o toque no véu chamam `history.back()` |
| Janela de compartilhar (ícone da home, embaixo do ⚙) | `useVoltarNativoEmCamadas`; o X, o Esc e o toque no véu chamam `history.back()` |
| Trocar jogador (home) | `useVoltarNativoEmCamadas` (`App.tsx`) enquanto a tela do nome está aberta por cima da home; o voltar desiste e fica o nome de antes. Confirmar troca o nome e fecha a camada. A primeira tela do nome, depois do carregamento, não é camada: não há para onde voltar |
| Painel do ranking (ícone da home) | `useVoltarNativoEmCamadas`; o próprio ícone fecha com `history.back()` |
| Trocar de personagem (botão do topo do HUD ou C, `TelaRpg`) | `useVoltarNativoEmCamadas` enquanto a seleção está aberta por cima do jogo; o Voltar e o B/Esc da seleção chamam `history.back()` e voltam ao jogo sem trocar. Confirmar fecha a camada e continua o jogo |
| Pausa do RPG (`TelaRpg`; B, Esc ou o botão II) | **pendente:** como a do exemplo, o voltar do celular sai para a home em vez de fechar só a pausa |
| Modal Entregas 2026 (quadro de avisos, `TelaRpg`) | `useVoltarNativoEmCamadas`; o X, o B e o Esc chamam `history.back()`. O fechar envia `voltar` ao motor (solta os balões) e a modal só some quando o tick roda; até lá, outro B é ignorado para não tirar a camada do jogo |
| Resultado da corrida de patinetes (`TelaRpg`) | `useVoltarNativoEmCamadas` enquanto o pódio está aberto; o botão "Voltar a explorar", o A e o B chamam `history.back()`, e o fechar envia `voltar` ao motor (o jogador desce do patinete). A pausa durante a corrida segue a pendência da pausa do RPG |
| Objetivo concluído do RPG (os 26 cartões) | **pendente:** como a pausa, o voltar do celular sai para a home; "Continuar explorando" fecha só a mensagem |
| Pausa e fim de partida (sobreposições da `TelaJogo`) | **pendente:** o voltar sai do jogo para a home, em vez de fechar só a sobreposição |

Nada disso aparece em lint, typecheck ou CI, nem no desktop. Só no celular, na PWA instalada.
Verificação manual: abrir a camada, ler `history.length`, chamar `history.back()`.

---

## Merge, deploy e produção são do André — nunca do Claude

O Claude abre PR e para ali. Vale em qualquer ferramenta (git, `gh`, MCP do GitHub, MCP do
Supabase, `wrangler`, API do Cloudflare). No THE IMMORTAL, sessões do Claude mergearam PRs
sozinhas (uma 2 minutos depois de aberta, antes do CI) e aplicaram migrations em produção antes
do merge. Nada disso derruba CI, por isso vira regra escrita.

1. **Nunca mergear PR**, nem com auto-merge. Permissão não passa de uma sessão para outra.
2. **Nunca fazer deploy manual.** O único caminho é merge na `main` → build automático.
3. **Nada em produção no Supabase antes do merge**, e só com pedido explícito na sessão. A
   aplicação vai no corpo do PR como tarefa manual, com o passo a passo.
4. **Nunca commitar na `main`** nem `push --force` em branch com PR aberto.
5. **Não reaproveitar branch de PR já mergeado** (squash não leva os commits; dá conflito).
6. Commit e PR não anunciam produção como fato consumado.

Se uma tarefa parecer exigir quebrar uma destas regras, pare e pergunte.

---

## Ao trabalhar neste repo

- PRDs em `PRD/` são a fonte da verdade de produto. Leia o relevante antes de implementar. No
  template a pasta só tem o índice: o jogo novo escreve os seus.
- PRDs também são registro histórico: instrução de conexão dentro de um PRD é superada por este
  arquivo. Documento obsoleto leva aviso no topo; o corpo não é reescrito.
- Mudança que afeta balanceamento: rode a simulação e mostre o antes/depois.
- Na dúvida entre duas arquiteturas, escolha a que mantém o motor puro.
- Toda lição que custou um ciclo de depuração vira parágrafo neste arquivo, com o porquê.
