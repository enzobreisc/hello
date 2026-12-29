# Escritório de 2000 (PHP): telas

A agência de sites na casa velha, de madrugada. Cena em `cena.svg` (1280 x 800, estado 2/5), reaproveitada inline nos cinco HTML. Fichas e pontos: `docs/v2/escritorios/2000.md`. Guia de estilo: `../ESTILO.md`.

**Tarefa mostrada nas conversas:** `php-3` (Livro de visitas seguro), etapa 1, no **Psiu**. O calendário está em 2/5, então a tarefa em curso é a terceira. Mensagens reais de `docs/mensagens/php-3.json`: demanda da Kelly, resposta `php-3-demanda-r1`, réplica `php-3-demanda-r1-rep` e `php-3-e1` do Hello. A tela da porta usa a fala `s10` de `docs/dialogos/viagem3.json` e a lembrança de `php-5-fim`.

| Arquivo | Mostra |
| --- | --- |
| `cena.svg` | Cena sem interface, cada objeto tocável num `<g id="obj-...">` |
| `desktop-explorar.html` | Dev na mesa, três objetos realçados (PC, Carteiro, Psiu), "Aqui perto", tarefa em curso, 2/5 |
| `desktop-conversa.html` | Psiu da Kelly sobre a cena escurecida, 4 mensagens reais, respostas, "O que fazer" e "Ir para a tarefa" |
| `desktop-porta.html` | 5/5: porta aberta e acesa, crachá em cima da mesa, fala da Kelly, "Atravessar a porta → 2005" |
| `mobile-explorar.html` | Recorte de 390 x 440 seguindo o dev, "Aqui perto" com alvos de 44 px, atalho "Ir direto ao código" |
| `mobile-conversa.html` | Psiu em tela cheia, janela com bisel e título vinho |

## Objetos da cena e o que abrem

| Id no SVG | Objeto | Ponto | Abre |
| --- | --- | --- | --- |
| `obj-pc-dev` | CRT bege e torre da mesa do dev, post-it "um site com TUDO" | 1 | Editor PHP e navegador falso |
| `obj-carteiro` | PC da recepção | 2 | E-mails (Kelly, Dr. Fausto) |
| `obj-psiu` | Mesa da Kelly | 3 | Mensageiro (Kelly, Tico, Hello) |
| `obj-modem` (+ `obj-rubao-voz`) | Modem externo, LEDs RD e SD, balão "ENTROU ALGUÉM!" | 4 | Sala #agencia (Rubão só como voz) |
| `obj-fax` | Fax com papel "URGENTE" | 5 | Fax do Dr. Fausto (só `php-4`) |
| `obj-telefone` | Telefone de fio na prateleira, com CDs | 6 | Segredo "Pulso único" |
| `obj-apostila` | Estante com "Apostila de PHP", disquetes e CD-R "backup" | 7 | Guia de PHP |
| `obj-quadro` | Cortiça com cronograma, post-it "pra ontem" e calendário impresso | 8 | Progresso `feitas/5`; o endereço aparece no 5/5 |
| `obj-porta` | Porta da casa, trancada com "2/5" | 9 | `/viagem/3` com 5/5 |
| `obj-kelly`, `obj-tico` | NPCs de frente, com plaquinha | 10, 11 | Bordão e, havendo mensagem, a conversa |
| `obj-cracha` | Crachá "ANNA" (só no 5/5) | 13 | Lembrança, vai ao Final |
| `obj-pizza` | Caixa de pizza aberta na recepção | 14 | Segredo "Madrugada" |
| `obj-estabilizador` | Estabilizador com "NÃO DESLIGA" | cenário | |
| `obj-relogio`, `obj-placa`, `obj-janela` | Relógio (3h12), placa "Expediente", janela com grade e cortina | cenário | |

O Hello no Psiu (ponto 15) não tem objeto: é o contato dele na janela do Psiu e o balão do Passeio.

## Falas dos NPCs (bordões já existentes)

- **Kelly:** "É pra ontem." Sobrancelha irônica, boca reta, lápis no coque.
- **Tico:** "Fica melhor com animação." Camiseta lima com estampa "NEW!", cabelo espetado.
- **Rubão:** só voz, no balão do modem: "ENTROU ALGUÉM!" (de `php-1-e3`).

## O que é inventado

- Nome do crachá: "ANNA" (o jogo grava o nome do jogador, escrito errado de propósito). O nome real vem da conta.
- Cores de roupa e cabelo de Kelly, Tico: só se sabe a cor de cada remetente (`#E57AC0`, `#D7E36A`).
- Placa "Expediente 9h–18h, na prática até o Fausto ligar", relógio em 3h12, "site: em breve", post-it "pra ontem" e "um site com TUDO", rótulo "NÃO DESLIGA", papel "URGENTE", "RECEPÇÃO", campainha da recepção, caixa "backup", pizza com a estampa "PIZZA".
- Endereço do calendário no 5/5: `rodovalho.example` (só um marcador; o jogo decide o texto).
- O caminhãozinho do calendário, o cronograma e o "DEZ · 2000". Nota: as tarefas têm datas de 14/8 a 18/12, e a tela mostra 16/10 (`php-3`).
- Cor extra do cenário: terracota `#B65A3A` (cortina, vaso do `quarto-2000.svg`), vermelho `#C2410C`, verde `#4F9A5C`, azul `#3D5A80`, laranja do balão do Rubão `#F2A65A` (cor dele em `php-1-e3`). O total passa de 9 cores de cena.
- Layout: o dev sentado fica **na frente** da mesa dele (como o sprite de `dev-2000.svg`, com cadeira); a cadeira vazia e o dev de pé aparecem só no 5/5.

## Precisa de fonte ("a conferir")

- Estabilizador, filtro de linha e modem externo como arranjo comum em agência pequena de São Paulo em 2000 (o plano diz "provável"). O filtro de linha não foi desenhado.
- Aviso "pulso único" (sem fonte do jogo; ficou como cenário, sem número, só a placa e o telefone).
- Fax e telefone fixo de fio na prateleira: plausíveis, sem fonte anexada.
- Janela com grade, taco e lambri: ambientação de casa velha de São Paulo, sem fonte.
- Calendário impresso de transportadora e cortiça com cronograma: costume de escritório, sem fonte.

## Dúvidas de direção para o dono

1. **Janelas com bisel dentro da moldura do jogo.** O Psiu e o Carteiro usam janelas de 2000 (bisel, título vinho) dentro de uma caixa de jogo (`.caixa`). Funciona nas telas, mas a caixa externa repete a barra de título. Ficar assim ou deixar só a janela da época?
2. **Densidade da cena.** Há mais de 20 objetos num quadro só. O recorte do celular mostra só a mesa do dev. Faltam o Psiu, o Carteiro e a porta fora da lista "Aqui perto". Aceitável, ou o recorte deve andar sozinho com o toque?
3. **Painel "Aqui perto" cobre a janela da direita e o alto da porta no desktop.** Vale mover para baixo, ou a cena deve ser menor que 1280 x 800?
4. **Dev de costas sentado na frente da mesa** (fiel ao sprite) ou o dev de frente para a mesa, de lado? O sprite atual só tem costas.
5. **Botão de som** fixo na barra, ícone riscado em âmbar: o âmbar também marca o que se toca. Trocar a cor do risco?
6. O nome "Psiu" e o nome do crachá ("ANNA") precisam da aprovação do dono.

## Como conferir

Cada HTML é um `<style>` e um `<div class="hv2 e2000-tela ...">` de tamanho fixo, sem `<script>`, sem link e sem imagem externa. Abra num documento qualquer com `margin:0`. Fontes (Space Grotesk, IBM Plex Mono) vêm do jogo; sem elas cai em fontes do sistema.
