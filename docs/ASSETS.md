# Arte do RPG isométrico — o que desenhar no ChatGPT

O protótipo roda sem nenhuma imagem: prédios, chão, placas e HUD saem de cores e desenhos
provisórios feitos em código. Cada imagem desta lista **substitui** um desses provisórios. Não há
código para mudar: basta salvar o arquivo com o nome exato na pasta indicada e rodar o jogo de
novo (`npm run dev` recarrega sozinho; o build de produção pega na próxima publicação).

```
src/features/rpg/arte/
├─ texturas/   chão e paredes (repetem como azulejo)
├─ fachadas/   frente dos prédios da rua
├─ placas/     letreiros em cima das portas
├─ portas/     portas da rua
├─ hud/        botões, direcional, caixa de diálogo
├─ retratos/   foto de cada personagem no card da seleção
└─ entregas/   slides da modal "Entregas 2026", uma subpasta por quadro
```

Regras que valem para tudo:

- **Formato:** `.webp` (preferido, menor), `.png` ou `.jpg`. Se houver dois com o mesmo nome, vale
  o `.webp`.
- **Nome:** exatamente o da tabela, em minúsculas e com hífen. Nome errado = o jogo ignora em
  silêncio e continua com o provisório.
- **Tamanho máximo:** 4096 px de lado (limite de textura de muito celular Android). Os tamanhos
  sugeridos abaixo já cabem com folga.
- **Proporção importa mais que o tamanho:** a imagem é esticada para a peça. Proporção diferente
  da tabela sai achatada ou espichada.
- **Transparência:** só onde a tabela diz "sim" (PNG ou WebP com alfa). Nas outras, fundo
  opaco.
- **Palavras não são traduzidas dentro de imagem:** tudo que for texto de verdade o jogo escreve
  por cima, em pt/en/es.
- Personagens, carros e móveis são modelos 3D low-poly feitos em código, não imagens. As cores
  deles ficam em `src/features/rpg/visual/paleta.ts` (roupa de cada NPC, cor de cada carro,
  madeira, estofado etc.) e mudam ali.

---

## 1. Fachadas (`fachadas/`)

A frente de cada prédio da rua, de frente, **sem perspectiva** (como uma foto tirada reto de
frente), do chão até o topo da parede. A câmera vê a fachada inclinada; a imagem vai plana. **Não
desenhe a porta nem a placa**: são peças separadas, coladas na frente da fachada, no meio do
térreo. Deixe ali parede lisa ou vitrine.

| Arquivo | Prédio | Proporção (L × A) | Tamanho sugerido | Transparência |
| --- | --- | --- | --- | --- |
| `pan` | Banco PAN, à esquerda do BTG (azul e ciano, porta de vidro) | 0,95 : 1 (10,5 × 11 m) | 1024 × 1072 | não |
| `banco` | Banco BTG Pactual (porta azul) | 1 : 1 (10 × 10 m) | 1024 × 1024 | não |
| `concessionaria` | Loja de veículos (vitrine) | 2,15 : 1 (14 × 6,5 m) | 1792 × 832 | não |
| `residencial` | Prédio residencial à esquerda | 0,61 : 1 (5,5 × 9 m) | 704 × 1152 | não |
| `comercial` | Prédio comercial à direita | 0,96 : 1 (11,5 × 12 m) | 1472 × 1536 | não |
| `torre` | A torre de vidro na ponta da rua, depois do MASP | 0,84 : 1 (13,5 × 16 m) | 1344 × 1600 | não |

As laterais e o telhado continuam com a cor da paleta (`COR_PREDIO` e `COR_TELHADO`).

Prompt de exemplo:
> Fachada frontal de um prédio de banco de 3 andares, azul-marinho e vidro, vista totalmente de frente, sem
> perspectiva e sem céu, estilo cartoon low-poly com cores chapadas, janelas azuis em grade,
> térreo com parede lisa no centro (sem porta e sem letreiro). Imagem quadrada, a parede ocupa a
> imagem inteira.

## 2. Placas (`placas/`)

Letreiro em cima da porta. **O texto da imagem não é traduzido**: placa com palavra aparece igual
em pt, en e es. Para o jogo multilíngue, prefira logotipo/marca (ex.: "Horizonte", um carro
estilizado) a palavras como "VEÍCULOS". Sem a imagem, o jogo escreve a palavra traduzida (o banco
mostra "BTG Pactual" em texto branco sobre marinho). O logo oficial do BTG Pactual entra como
`placas/banco.png`, com fundo transparente.

| Arquivo | Onde | Proporção | Tamanho sugerido | Transparência |
| --- | --- | --- | --- | --- |
| `banco` | Acima da porta do banco **e** na parede do fundo da agência (logo BTG Pactual) | 4 : 1 (4,4 × 1,1 m na rua, 3,2 × 0,8 m na agência) | 1024 × 256 | sim (recorte da placa) |
| `pan` | Acima da porta do Banco PAN **e** na parede do fundo da agência PAN (logo PAN) | 4 : 1 (4,4 × 1,1 m na rua, 3,2 × 0,8 m na agência) | 1024 × 256 | sim (recorte da placa) |
| `concessionaria` | Acima da porta da loja | 4 : 1 (6,4 × 1,6 m) | 1024 × 256 | sim |
| `mobiauto` | Portal do feirão de seminovos, no fim da rua (logo Mobiauto, azul) | 4,6 : 1 (6 × 1,3 m) | 1200 × 260 | sim |
| `rua` | Placa de rua "Av. Faria Lista" no primeiro poste | 4,5 : 1 (1,9 × 0,42 m) | 900 × 200 | sim |
| `praca` | Placa de pedra "Praça da Baleia" na entrada da praça (texto na face da frente) | 4,5 : 1 (2,5 × 0,56 m) | 900 × 200 | sim |
| `entregas` | Letreiro "Entregas 2026" acima dos quatro quadros de aviso (escritórios BTG e PAN, loja, feirão) | 4 : 1 (2 a 2,4 × 0,5 m) | 1024 × 256 | sim |

O portal do feirão e a placa de rua são *letreiros* (`letreiros` em `cenas.ts`): painel solto em
cima de postes, com o mesmo slot de `placas/` e o mesmo texto provisório quando não há imagem.

## 3. Portas (`portas/`)

A folha da porta, de frente. O batente colorido em volta já existe no jogo.

| Arquivo | Proporção | Tamanho sugerido | Transparência |
| --- | --- | --- | --- |
| `porta-banco` | 0,52 : 1 (1,2 × 2,3 m) | 520 × 1000 | sim, se tiver vidro |
| `porta-pan` | 0,52 : 1 (1,2 × 2,3 m) | 520 × 1000 | sim, se tiver vidro |
| `porta-interna` (porta do fundo das agências para o escritório) | 0,62 : 1 (1,4 × 2,25 m) | 620 × 1000 | não |
| `porta-concessionaria` | 0,7 : 1 (1,6 × 2,3 m) | 700 × 1000 | sim, se tiver vidro |

## 4. Texturas de chão e parede (`texturas/`)

**Chão:** vista de cima, reto (sem perspectiva), quadrada e **sem emenda** (*seamless*/*tileable*:
a borda direita continua na esquerda, a de cima na de baixo). O jogo repete a imagem como azulejo;
a coluna "cobre" diz quantos metros do chão uma cópia ocupa (o personagem tem 1,8 m), para acertar
a escala do desenho (tamanho do ladrilho, da pedra, das folhas de grama).

| Arquivo | Onde | Cobre | Tamanho sugerido | Transparência |
| --- | --- | --- | --- | --- |
| `grama` | Canteiros e fundo da rua | 4 × 4 m | 512 × 512 | não |
| `calcada` | Calçadas | 2 × 2 m | 512 × 512 | não |
| `asfalto` | Rua (as faixas brancas são desenhadas por cima) | 4 × 4 m | 512 × 512 | não |
| `ciclofaixa` | Ciclofaixa vermelha da calçada de baixo (onde andam os patinetes) | 2 × 2 m | 512 × 512 | não |
| `piso-feirao` | Chão do feirão de seminovos (pátio de asfalto claro) | 4 × 4 m | 512 × 512 | não |
| `piso-agencia` | Chão da agência do banco | 2 × 2 m | 512 × 512 | não |
| `piso-escritorio` | Chão do escritório (baias) | 2 × 2 m | 512 × 512 | não |
| `piso-designers` | Área dos designers no escritório | 3 × 3 m | 512 × 512 | não |
| `tapete-gerente` | Tapete da mesa do gerente | 3 × 3 m | 512 × 512 | não |
| `piso-concessionaria` | Chão da loja | 3 × 3 m | 512 × 512 | não |
| `tapete` | Tapetes dos interiores | 3 × 3 m | 512 × 512 | não |
| `plataforma` | Base dos carros em exposição | 5 × 5 m | 512 × 512 | não |
| `piso-agencia-pan` | Chão da agência do Banco PAN | 2 × 2 m | 512 × 512 | não |
| `tapete-pan` | Tapetes ciano da agência PAN | 3 × 3 m | 512 × 512 | não |
| `carpete-pan` | Carpete cinza-escuro do escritório PAN | 2 × 2 m | 512 × 512 | não |
| `piso-reuniao` | Piso de madeira da sala de reunião do escritório PAN | 2 × 2 m | 512 × 512 | não |
| `piso-praca` | Piso de pedra clara da Praça da Baleia | 3 × 3 m | 512 × 512 | não |
| `piso-masp` | Concreto do vão livre do MASP | 2 × 2 m | 512 × 512 | não |
| `pedra-escura` | Faixas de pedra escura que cortam o piso da praça | 2 × 2 m | 512 × 512 | não |
| `gramado` | Gramados da praça (mais escuros que a `grama` do fundo) | 4 × 4 m | 512 × 512 | não |

**Paredes dos interiores:** uma imagem por sala, **esticada** em cada parede (não repete). A parede
do fundo é a mais visível.

| Arquivo | Sala | Proporção | Tamanho sugerido | Transparência |
| --- | --- | --- | --- | --- |
| `parede-agencia` | Agência (parede de 14 × 3 m) | 4,7 : 1 | 2240 × 480 | não |
| `parede-escritorio` | Escritório (parede de 20 × 3 m) | 6,7 : 1 | 2400 × 360 | não |
| `parede-concessionaria` | Loja (parede de 18 × 3 m) | 6 : 1 | 2400 × 400 | não |
| `parede-agencia_pan` | Agência PAN (parede de 14 × 3 m) | 4,7 : 1 | 2240 × 480 | não |
| `parede-escritorio_pan` | Escritório PAN (parede de 22 × 3 m; os janelões são peças à parte) | 7,3 : 1 | 2400 × 330 | não |

Sem imagem, cada sala tem as cores de `COR_PAREDE_INTERIOR` (`paleta.ts`): no PAN, a parede lateral
é azul e a do fundo, branca.

Prompt de exemplo:
> Textura seamless (sem emenda) de calçada de pedra portuguesa, vista exatamente de cima, sem
> sombra direcional, cores suaves, estilo cartoon. Quadrada, 512 × 512.

## 5. HUD (`hud/`)

Tudo com **fundo transparente**. Os botões levam o próprio símbolo desenhado ("A", "B", "II"):
com arte, o jogo mostra só a imagem. A caixa de diálogo e o balão vão **sem texto nenhum**: as
falas e os avisos são escritos por cima, traduzidos. Desenhe com margem de ~4% dentro da imagem,
para a sombra não ser cortada.

| Arquivo | O quê | Proporção | Tamanho sugerido | Na tela (referência 1280 × 720; 1,5× em 1920 × 1080) |
| --- | --- | --- | --- | --- |
| `direcional-base` | Base redonda do direcional (sem as setas) | 1 : 1 | 512 × 512 | 180 px |
| `direcional-seta` | **Uma** seta apontando para **cima** (o jogo gira para os outros lados e acende a apertada) | 1 : 1 | 128 × 128 | 50 px |
| `botao-a` | Botão A (interagir), solto | 1 : 1 | 256 × 256 | 88 px |
| `botao-a-apertado` | Botão A apertado (opcional) | 1 : 1 | 256 × 256 | 88 px |
| `botao-b` | Botão B (voltar/menu), solto | 1 : 1 | 256 × 256 | 88 px |
| `botao-b-apertado` | Botão B apertado (opcional) | 1 : 1 | 256 × 256 | 88 px |
| `botao-correr` | Botão de correr (segurar), solto | 1 : 1 | 256 × 256 | 88 px |
| `botao-correr-apertado` | Botão de correr segurado (opcional) | 1 : 1 | 256 × 256 | 88 px |
| `botao-soco` | Botão de soco, solto: punho fechado, sem letra (sem arte, é um círculo vermelho com o punho) | 1 : 1 | 256 × 256 | 88 px |
| `botao-soco-apertado` | Botão de soco apertado (opcional) | 1 : 1 | 256 × 256 | 88 px |
| `botao-pausa` | Botão de pausa (canto superior direito) | 1 : 1 | 128 × 128 | 60 px |
| `cartao-ultrablue` | **Frente** do cartão Ultra Blue, sem fundo em volta: metal azul escovado, logo BTG Pactual, chip, "Ultrablue" e Mastercard (referência: `media/referencias/cartao-ultrablue.png` na store). Vale para o aviso de achado, a tela de objetivo concluído e a face do cartão 3D. Sem arte, é o cartão desenhado em código | 85,6 : 54 (~1,59 : 1) | 1024 × 646, cantos arredondados transparentes | aviso: ~94 × 59 px; tela final: ~216 × 136 px |
| `caixa-dialogo` | Moldura da caixa de fala (o texto vai por cima, à esquerda) | ~4 : 1 | 1600 × 400 | ~700 × 175 px |
| `balao-acao` | Balão do aviso "A  Entrar: …" (pílula) | ~6 : 1 | 1200 × 200 | ~400 × 66 px |

A caixa de diálogo e o balão são **esticados** para a largura do texto: mantenha o miolo liso e
os enfeites nas bordas, e bordas finas (esticar engrossa borda desigual).

Prompt de exemplo:
> Botão redondo de videogame para celular, verde, com a letra A branca no centro, estilo cartoon
> com contorno escuro e leve brilho em cima, fundo transparente, sem sombra fora do círculo,
> 256 × 256.

---

## 6. Retratos da seleção de personagens (`retratos/`)

Opcional. Um arquivo por personagem do elenco (`ELENCO` em `src/engine/rpg/elenco.ts`), com o
**id** do personagem como nome. Sem arquivo, o card mostra um retrato desenhado em 3D na hora, com
o mesmo boneco do jogo. Fundo opaco (o card não tem cor atrás). Rosto e ombros, de frente ou de
três quartos, centralizados com folga em cima: o card mostra o centro num retângulo 4 : 3 (corta em cima e embaixo), então deixe rosto e ombros no meio.

| Arquivo | O quê | Proporção | Tamanho sugerido | Na tela (referência 1280 × 720) |
| --- | --- | --- | --- | --- |
| `rici` | Rici: cabelo preto, tudo preto, tatuagens nos braços | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `garba` | Garba: careca, barba castanha cheia, óculos de armação clara, camiseta vinho com "VANS" amarelo | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `rogerio` | Rogério: cabelo curto grisalho, barba por fazer, óculos transparentes, camiseta preta com estampa laranja e azul-petróleo (sem personagem licenciado) | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `fernanda` | Fernanda: cabelo até o ombro, castanho-claro com mechas loiras, regata branca com babado de renda, brincos pequenos | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `dea` | Dea: cabelo longo e liso, loiro com raiz castanha, sorriso largo, jaqueta verde-oliva aberta sobre blusa branca | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `roman` | Roman: cabelo curto castanho-escuro, camisa social azul-clara com botões e logo pequeno no peito | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `nath` | Nath: cabelo longo, liso e castanho-escuro, camisa verde de botão | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `day` | Day: cabelo acobreado até o ombro, camisa estampada aberta sobre blusa preta | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `bruno` | Bruno: cabelo e barba pretos, suéter polo cinza-escuro | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `wesley` | Wesley: barba, óculos pretos, blazer preto sobre camiseta cinza | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `bob` | Bob: barba ruiva cheia, sorriso, camisa social cinza-clara | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `ju` | Ju: cabelo longo castanho com pontas claras, regata preta, sorriso | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `fabio` | Fábio: olhos amendoados, óculos, jaqueta preta aberta, cachecol cinza-rosado | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `pedro` | Pedro: óculos escuros de lente azul, sorriso, camiseta marrom | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `allexis` | Allexis: olhos amendoados, cabelo preto, barba, camiseta branca | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `thamis` | Thamis: cabelo longo e preto, camiseta preta, batom escuro | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `renan` | Renan: barba castanha, camiseta preta, tatuagem pequena no braço | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `fernando` | Fernando: cabelo castanho-claro, suéter preto, sorriso | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `barranqueiro` | Barranqueiro: boné verde-acinzentado, barba grisalha rala, camiseta preta com estampa branca | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `camille` | Camille: cabelo preto, liso e repartido ao meio, batom vermelho, brincos dourados, blazer marrom-acinzentado aberto sobre blusa preta | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `igor` | Igor: cabelo preto curto e cacheado, barba cheia, jaqueta branca aberta sobre camiseta azul-clara | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `paraguay` | Paraguay: cabelo castanho-escuro, óculos, barba, jaqueta puffer preta | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `denise` | Denise: cabelo castanho longo com pontas claras, vestido longo vinho com decote em V | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `renan_martins` | Renan Martins: boné preto, óculos escuros, barba castanha grisalha, puffer cinza aberta sobre camiseta preta | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |
| `filipe` | Filipe Neves: boné escuro, barba, regata preta, braços tatuados, bermuda bege, meia preta alta | 4 : 5 | 512 × 640 | ~88 × 66 px (centro da imagem, 4 : 3) |

O boneco 3D de cada um (no palco da seleção e no mapa) continua em código: as cores e os detalhes
(careca, barba cheia ou rala, óculos, estampa da camiseta, solado, relógio, tatuagens, cabelo até o ombro ou longo (com ou sem risca ao meio), regata, babado, jaqueta aberta, camisa social, unhas, sorriso, brincos, manga curta, bermuda, tatuagem na perna, cachecol, lentes escuras, boné, batom, olhos amendoados, cabelo cacheado, barba grisalha, jaqueta puffer, vestido longo, cordão da bermuda, meião) ficam em `APARENCIAS.<id>` no
`paleta.ts`.

---

## 7. Slides da modal Entregas 2026 (`entregas/<id do quadro>/`)

Cada quadro de avisos abre a modal "Entregas 2026". Quadro com imagens na sua subpasta mostra os
slides, um por vez, em vez do aviso provisório. A ordem é a do nome do arquivo, então use os
prefixos `01-`, `02-` etc. Não há lista para editar: basta soltar o arquivo. **Todo slide precisa de texto
alternativo** em `rpg.entregas.quadros.<id>.slides.<nome sem extensão>`, nos três idiomas
(`tests/rpg.entregas.test.ts` confere os dois lados). O texto dentro da imagem não se traduz.

| Subpasta (id do quadro) | Onde | Proporção | Tamanho | Formato |
| --- | --- | --- | --- | --- |
| `quadro_entregas_loja` | Loja de veículos: `01-andrea-borba-gopan-b2b`, `02-roman-app-b2c` e `03-whatsapp-veiculos` (os três frames da seção "Entregas Garba" do Figma, na ordem dela; reexportados nas duas revisões de dezembro, com os mesmos títulos: a primeira tirou o Matheus Carvalho e somou números de impacto; a segunda trocou itens e números do go!PAN e do App e redesenhou a tela do notebook do go!PAN) | 16 : 9 | 2560 × 1440 | WebP, sem transparência |
| `quadro_entregas_btg` | Escritório do BTG: onze slides, `01-jeniffer-paiva-less` a `11-thais-luz-divida-ativa` (frames da seção "Entregas Fabio" do Figma, na ordem da grade, linha a linha; o frame do Visão 360° se chama "Pedro" no Figma e, como os outros dois "Pedro" da grade, sai esticado se exportado sozinho: recorte-o do export do frame que agrupa os slides) | 16 : 9 | 2560 × 1440 | WebP, sem transparência |
| `quadro_entregas_pan` | Escritório do PAN: seis slides, `01-consignado-privado-motor-2026` a `06-convenios-publicos-2027` (frames "Slide 1" a "Slide 6" da seção "Entregas Consig" do Figma, na ordem dos nomes, que é também a da grade) | 16 : 9 | 2560 × 1440 | WebP, sem transparência |
| `quadro_entregas_feirao` | Feirão Mobiauto: quatro slides, `01-leandro-pessoa-fisica`, `02-marcos-breno-integracoes-pj`, `03-elian-nascimento-mobigestor-pj` e `04-thais-diniz-pos-vendas-pj` (frames da seção 7 do Figma, na ordem dela) | 16 : 9 | 2560 × 1440 | WebP, sem transparência |

2560 × 1440 é o dobro da tela de referência: nítido na moldura até 1440p sem passar de 4096 px.
Exporte em PNG e converta para WebP (qualidade ~88). Os três frames da loja ficaram com 492,
540 e 638 KB; os onze do BTG somam 5 MB (de 415 a 505 KB cada); os seis do PAN, 4 MB (de 625 a
736 KB cada: o fundo granulado comprime pior). Tudo entra no precache da PWA, que
aceita até 3 MB por arquivo, então cada slide pesa no download da primeira abertura. A imagem é `<img>` na
modal e não passa pelo canvas, então não precisa entrar na carga de arte do Jogar.

Os quatro slides do feirão somam 1,7 MB (de 367 a 537 KB cada).

---

## 8. Som do grito do Michael (`src/features/som/arquivos/`)

Slot de **som**, não de imagem, e em outra pasta. Tocar no Michael (o NPC homenagem) dispara um
grito. Sem arquivo, o jogo sintetiza um falsete curto em duas sílabas ("ih hi!") no Web Audio.
Com o arquivo, toca o arquivo, pelo mesmo `AudioContext` da música e dos efeitos. Não há lista
para editar: o Vite acha o arquivo pelo nome (`import.meta.glob` em
`src/features/som/efeitosSonoros.ts`).

| Arquivo | Formato | Duração | Observação |
| --- | --- | --- | --- |
| `michael-grito.mp3` (ou `.ogg`, `.wav`, `.webm`) | MP3 é o mais compatível (Safari não toca `.ogg`) | até ~1 s | Corte o silêncio do começo, senão o grito sai atrasado do A. Normalize perto de −1 dBFS: o jogo toca a 60% do volume |

Com dois formatos, vale o primeiro desta ordem: mp3, ogg, wav, webm. O arquivo entra no precache
da PWA (roda offline) e no repositório, então **use só gravação que vocês têm direito de usar**.

Hoje o slot tem o `michael-grito.mp3` que o André mandou e autorizou para o jogo interno. Saiu
de um mp3 de 1,46 s e 23 KB: o meio segundo de silêncio do começo foi cortado, o pico ficou em
−0,6 dBFS e o arquivo, mono a 96 kbps, tem 0,9 s e 11 KB. Para trocar, substitua o arquivo com o
mesmo nome; para voltar ao falsete sintetizado, apague o arquivo.

---

## O que ainda não é imagem (próximos passos)

- **Personagens, carros e móveis** são modelos de caixas feitos em código
  (`src/features/rpg/cena3d/personagem.ts` e `modelos.ts`). Para trocar por arte, o caminho é um
  modelo 3D (`.glb`) por peça, não imagem 2D: fica para depois do protótipo. Isso inclui os
  figurantes, o patinete elétrico, a tenda e as bandeiras do feirão, os carros que andam na
  avenida (o mesmo modelo `carro` do feirão, com luz de freio), as lixeiras, os bancos, as estações
  de patinete o monumento Baleia (esferas facetadas de aço, cores em `COR_BALEIA`) e o MASP (pórticos
  vermelhos e caixa de vidro com caixilhos, cores em `COR_MASP`; não usa o slot de fachada). O cartão Ultra Blue 3D é uma
  placa fina (`cena3d/cartao.ts`) que só troca a face pela imagem do slot `hud/cartao-ultrablue`;
  o verso, a tarja e a borda são cores da paleta (`COR_CARTAO`). As cores dos figurantes
  (`figurante_1` a `figurante_8`) e do patinete ficam em `paleta.ts`.
- **Céu, luz e sombra** são cores e intensidades em `paleta.ts` (`COR_CEU`, `LUZ`).
- Ícones do app e da loja: `public/icones/` e `android/app/src/main/res/mipmap-*/` (ver `README.md`).
