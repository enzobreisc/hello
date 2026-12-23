# Direção v2: como a tarefa chega e como o jogo é visto

As telas do protótipo eram uma inspiração. Daqui em diante, o que vale é este documento. Ele muda três coisas e fixa o que não pode destoar.

## 1. Perspectiva: da plateia para a mesa

Hoje o jogador assiste a cenas e depois abre uma tela de editor. A partir de agora ele **está na mesa do dev**. A vista principal de cada época é o quarto ou a sala de trabalho (os SVGs `design/svg/quarto-*.svg`), com o PC da época, e **tudo chega pelo meio que existia naquele ano**. A tarefa deixa de ser um enunciado solto e vira uma **demanda recebida**, com remetente, tom, anexos e urgência. As cenas de viagem continuam sendo o clímax teatral (estilo Dave the Diver, personagens falando); a rotina entre elas é a mesa.

## 2. Canais por época (nomes inventados, sem marcas reais)

Nenhuma marca, logotipo ou interface copiada. Cada canal é desenhado do zero com a identidade do jogo, inspirado no tipo de ferramenta da época.

| Época | Canal principal | Como a demanda chega | Objetos de cena |
| --- | --- | --- | --- |
| 1985 | Memorando impresso em formulário contínuo, bilhete adesivo, telefone | Papel timbrado do CPD que chega na mesa; listagem com carimbo de urgência; o chefe liga e a fala aparece na tela | Impressora matricial, fita, caderno, caneca, calendário |
| 1989 | (versão 2) memorando, correio de BBS, fax | idem, com BBS | |
| 2000 | (versão 2, canal pronto) Carteiro (e-mail com assunto, prioridade e anexo), Psiu (mensageiro) e a sala #agencia (bate-papo), em janelas com bisel no monitor bege | O cliente escreve e-mail formal; a chefe cobra no Psiu; o mentor grita na sala quando "entrou alguém" | Modem de 56 mil que pisca RD e SD, telefone fixo, gabinete torre, pizza fria, CDs, post-it com o pedido |
| 2005 | Cliente de e-mail + mensageiro instantâneo (janelas, status, "chamar atenção") | E-mail com assunto, anexos e cópia; conversa no mensageiro com o gerente e colegas | Monitor de tubo ou LCD recém-comprado, CD-R, post-its, ventilador |
| 2015 | (versão 2) chat de equipe, e-mail, quadro de tarefas | | |
| 2026 | Chat de equipe com canais e fios, celular (conversa curta e áudio transcrito), e-mail resumido, avisos do agente | Menção no canal, mensagem no celular fora do horário, incidente com alerta | Notebook, segundo monitor, fones, planta, café |

Cada **tarefa** vira uma conversa; cada **etapa** (são 3) vira uma nova mensagem que escala o pedido ("deu certo, mas o cliente pediu mais uma coisa"); o **desafio de fase** chega como situação urgente (reunião, ligação, alerta). Ao concluir, chega a resposta do remetente (elogio, bronca simpática, nova cobrança). As respostas do jogador (opcionais) mudam o tom, nunca o resultado.

## 3. História

Um fio único atravessa as épocas, em tom Dave the Diver: humor, bordões, momentos sinceros. O Hello (o PC falante) é o guia recorrente. O jogador é um(a) dev ao longo de décadas, com nome editável. Cada época tem **um chefe, um colega rival-amigo, um cliente impossível e um mentor**, todos fictícios, inspirados em papéis reais do Brasil da época. Pessoas reais só como assunto, com cartão "Quem foi" e fonte. Ferramentas, preços, gírias e objetos precisam existir no ano.

## 4. O que não pode destoar (regras estéticas)

- Fontes e cores só dos tokens (`design/tokens.css`, `design/tokens.json`); cada época usa a paleta e a tipografia dela. Nada de cinza genérico, sombra padrão de biblioteca ou gradiente roxo.
- Cada canal parece um objeto **da época**, não um mock moderno com adesivo antigo: resolução, serrilhado, bordas, ícones e ritmo de animação coerentes (1985 é fósforo e papel; 2005 é janela com relevo e degradê; 2026 é limpo, denso e com microinterações).
- Uma só escala de espaçamento e de raio por época. Texto em pt-BR, tom do personagem. Contraste AA mínimo.
- Movimento com propósito (chegada de mensagem, digitando, carimbo); respeita `prefers-reduced-motion`. Sem som sem gesto, sempre com mudo, e um único controle de áudio (`resources/js/cutscenes/comum/som.ts`).
- Tela cheia, sem barras de controle fixas. Controles mínimos no canto.
- Cada worker verifica no navegador (sempre mudo) e compara com os vizinhos antes de entregar. Use a skill `frontend-design`.

## 5. Contratos

- Mensagens: `docs/mensagens/<id-da-tarefa>.json` e `docs/mensagens/abertura.json`, tipos em `resources/js/canais/tipos.ts`.
- Cada época implementa o componente `Canal` (mesmo contrato), em `resources/js/canais/<ano>/`.
- Integração na fase: a lista de demandas e a mensagem da etapa atual alimentam o painel de enunciado; o resto da página (editor, testes, pistas, modos) continua.
