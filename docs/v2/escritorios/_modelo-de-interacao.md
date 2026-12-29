# Modelo de interação comum aos seis escritórios

Este arquivo vale para os seis escritórios (`1985.md` a `2026.md`). Ele define os tipos de ponto, as regras que nunca mudam e a notação dos wireframes. Cada escritório só diz o que é específico dele.

## Tipos de ponto (`tipo` no JSON de conteúdo)

| Tipo | O que faz | Abre o que já existe | Pode dar pontos? |
| --- | --- | --- | --- |
| `editor` | O PC do dev. Leva ao editor da tarefa atual | Layout da fase (`LayoutAssembly`, `LayoutC`...), sem recarregar a página | Não (só o envio da tentativa, como hoje) |
| `canal` | Objeto ligado a um canal da época: telefone, fax, bandeja, quadro, celular | `MesaDaEra` já aberta na conversa daquele remetente e canal | Não |
| `npc` | Pessoa parada ou andando em trilho fixo | Fala curta de texto fixo (bordão) e, se tiver mensagem pendente, abre a conversa | Não |
| `guia` | Estante, caderno, manual | `GuiaDaLinguagem` (`GET /guias/{linguagem}`), com as regras de modo de hoje (Difícil: 404) | Não |
| `saida` | Impressora, tela de resultado, objeto que mostra a saída da última execução | Mostra só o que o servidor já devolveu na resposta da tentativa | Não |
| `calendario` | Mostra o progresso `feitas/5` de forma diegética e é a porta da viagem | Leva a `/viagem/N` quando as 5 tarefas estão concluídas | Não |
| `lembranca` | Objeto que aparece ao fechar a época (folha do caderno, disquete, boleto) | Cartão de texto e entrada no Final | Não |
| `segredo` | Easter egg de época | Texto curto e conquista cosmética | Não |
| `passeio` | O Hello (ou outro guia) oferece o Passeio da tarefa | `GET /passeio/{tarefa}`, com o aviso "0 ponto" antes | Abre `com_ajuda` |

## Regras que não mudam

1. **O escritório nunca decide nada do jogo.** Nenhum objeto libera tarefa, etapa, pista, modo ou ponto. Tudo isso continua nas rotas de hoje (`tentativas`, `pistas`, `solucao`, `modo`).
2. **Pista não sai de NPC.** Pista custa pontos e tem regra por modo. A fala do NPC é cenário (bordão, reação ao resultado); a dica de verdade continua no botão de pistas.
3. **Nada escondido vai ao navegador.** O JSON do escritório não tem `solucao`, `fim`, testes nem restrições. A impressora e as telas de resultado só mostram o que a resposta da tentativa já traz.
4. **Sempre existe um atalho.** "Ir direto ao código" e "Ir direto à demanda" ficam a um toque em todo escritório, e a lista de objetos mostra tudo que a cena mostra. Ninguém fica preso a andar.
5. **Um objeto por canal e por remetente.** A mensagem de `docs/mensagens/<tarefa>.json` aparece no objeto do canal dela (`canal` + `de.id`). Não existe mensagem nova nem texto de tarefa novo: o escritório reorganiza o que já está escrito.
6. **Marca real não entra.** Cada nome na tela é inventado (Carteiro, Psiu, #agencia). Os nomes reais citados nos escritórios (micros, programas, mensageiros) são só inspiração e ficam fora do JSON.
7. **Anacronismo.** Todo objeto passa pela lista de `docs/dialogos/validar.py` e por uma conferência de fonte antes de entrar. Onde o plano não tem certeza, está escrito "a conferir".
8. **Texto de NPC é dado.** Não aceita HTML nem Markdown. O contrato recusa `<`, `>` e `javascript:`.

## Notação dos wireframes

- `[n]`: ponto de interação. Os números são fixos dentro do escritório e iguais nas tabelas.
- `<dev>`: o dev (sprite de `design/svg/dev-<ano>.svg`).
- `(x)`: NPC.
- `{ }`: área que só aparece depois de um marco (lembrança, porta aberta).
- `~~~`: elemento animado (some com `prefers-reduced-motion`).
- Wireframe de 1280 representa a cena de 1280 x 800 (a mesma proporção dos `quarto-*.svg`). Wireframe de 390 representa a tela do celular.
- Em toda tela de 390, a lista "Aqui perto" (botões de 44 px) é o plano B e o caminho padrão do leitor de tela.

## Como as tarefas chegam ao escritório (vale para as 30)

- Ao entrar na fase, o objeto da demanda da tarefa atual ganha uma marca de "novo" (ponto âmbar e `aria-label` com a contagem de não lidas). O jogador anda até lá ou usa o atalho.
- Ao concluir uma etapa, a mensagem seguinte chega no objeto do remetente dela, com o som da época (campainha, fax, bipe). Se o jogador estiver no editor, aparece o `AvisoDaMesa` de hoje, e "Ler" abre o escritório já parado naquele objeto.
- Ao concluir a quinta tarefa e ler o fechamento, o calendário (ou objeto equivalente) mostra 5/5 e a porta destrava.
