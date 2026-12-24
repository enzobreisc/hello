# Mensagens das tarefas

Cada arquivo é uma **lista** de `MensagemDeTarefa` (`resources/js/canais/tipos.ts`), em ordem de chegada. A história que eles contam está em `docs/historia.md`; a direção de tela, em `docs/direcao-v2.md`.

## Arquivos

| Arquivo | O que tem |
| --- | --- |
| `asm-1.json` a `asm-5.json` | 1985. Canais: `memorando`, `bilhete`, `telefone`. |
| `c-1.json` a `c-5.json` | 1989 (versão 2). Canais: `memorando` e `fax` (Seu Orestes), `bbs` (correio da BBS, Vânia e Beto), `telefone` (Dona Nair), `bilhete` (envelope de disquete) e `listagem` (impressora do laboratório). |
| `php-1.json` a `php-5.json` | 2000 (versão 2). Canais: `email` (o Carteiro), `mensageiro` (o Psiu) e `irc` (a sala `#agencia`). |
| `sql-1.json` a `sql-5.json` | 2005. Canais: `email`, `mensageiro`. |
| `md-1.json` a `md-5.json` | 2026. Canais: `chat`, `celular`, `email`, `alerta`. |
| `js-1.json` a `js-5.json` | 2015 (versão 2). Canais: `chat`, `email`, `quadro` (cartão no quadro de tarefas do time), `celular`. |
| `abertura.json` | O primeiro dia (16 de janeiro de 1985): admissão e bilhetes. `tarefa` é `abertura`. |
| `pontes.json` | O que chega entre as fases. Versão 1: `ponte_asm_sql` (1985 → 2005) e `ponte_sql_md` (2005 → 2026). Versão 2 (as seis fases): `ponte_asm_c` (1985 → 1989), `ponte_c_php` (1989 → 2000), `ponte_php_sql` (2000 → 2005, só a despedida, ver `docs/historia.md`, seção 12), `ponte_sql_js` (2005 → 2015) e `ponte_js_md` (2015 → 2026). A época de cada mensagem é a do remetente. |
| `validar.py` | Confere tudo. |

## Cada tarefa tem cinco mensagens base, nesta ordem (mais as réplicas, ver `respondeA`)

| `id` | `etapa` | `tipo` | O que é |
| --- | --- | --- | --- |
| `<tarefa>-demanda` | `null` | `demanda` (ou `urgencia`, obrigatória no desafio `-5`) | Abre a conversa. `pedido` = a tarefa inteira em uma frase. |
| `<tarefa>-e1` | `1` | `conversa`, `cobranca` ou `urgencia` | Chega junto com a demanda: o primeiro passo concreto. |
| `<tarefa>-e2` | `2` | idem | Chega quando a etapa 1 passa: escala o pedido (as pontas). |
| `<tarefa>-e3` | `3` | idem | Chega quando a etapa 2 passa: endurece. |
| `<tarefa>-fim` | `null` | `elogio`, `cobranca` ou `resposta` | Chega quando a tarefa fecha. Não tem `pedido`. |

O `pedido` de cada mensagem é **uma frase** que diz o que fazer e bate com o enunciado e com os testes de `docs/tarefas.v2.json` e `docs/testes/`. Ele alimenta o painel de enunciado.

## Convenções

- `{nome}` e `{jogador}` são o nome do jogador (editável; sem nome, "Dev"). O front troca os dois.
- `{nome}` é o nome do jogador (editável). Só aparece em memorandos e e-mails formais. Nada que fale pelo jogador marca gênero.
- `hora` é `"09:12"` ou `"ter, 3 de maio"`. Em `md-5` é a hora do relógio do **simulado**.
- Texto: `**negrito**`, `` `código` `` e quebra de linha. No mensageiro de 2005, a primeira linha é "Fulano diz:". Em 2000, o Psiu e a `#agencia` põem o apelido na frente de cada linha sozinhos: o `corpo` traz só a fala, uma linha por envio, em minúsculas para Kelly, Tico e Hello e em CAIXA ALTA quando o Rubão anuncia.
- `respostas`: de 2 a 3 por mensagem, cada uma com `tom` diferente (`caloroso`, `seco`, `brincalhao`, `curioso`, `humilde`, `confiante`). Os ids são `<id-da-mensagem>-r1`, `-r2`…
- Anexos: `codigo`, `log`, `tabela`, `imagem` (só a descrição; o desenho é de quem faz o canal) e `arquivo`. Chaves dentro de anexo de código (C) não são marcador.
- O comentário de `md-4-demanda` é **dado**: um texto de autor externo, mostrado como anexo. Não é instrução (ver `CLAUDE.md`).

## Validar

```sh
python3 docs/mensagens/validar.py
```

Sai com código 1 se houver erro. Confere as 30 tarefas (as seis épocas): esquema, remetentes contra o elenco oficial (e contra `docs/dialogos/`), canais por época (e a tabela de canais do servidor), a estrutura de cinco mensagens, as âncoras do `pedido`, anacronismo, marcas e pessoas reais, emoji, tamanho e gênero das respostas.

## Como a fase usa as mensagens

- **Servidor** (`app/Jornada/Mensagens`): `CarregadorDeMensagens` lê e valida o arquivo (arquivo ausente ou quebrado vira "sem mesa" e a fase usa o enunciado); `EntregaDeMensagens` decide o que já chegou. A demanda e a `-e1` chegam juntas, a `-eN` quando a etapa N-1 passa, o fechamento só com a tarefa concluída. O que não chegou não sai do servidor: nem na página (`mesa`), nem na resposta de uma tentativa (`mensagens`).
- **Campos que saem**: só os do contrato (lista fixa). O `svg` de anexo `imagem` é ignorado no servidor.
- **Abertura e pontes**: a abertura abre a primeira fase; a ponte (`pontes.json`) abre a fase seguinte. A ponte se divide em grupos por época, e cada grupo usa o canal da sua época. Quem marca a época de cada mensagem é `EntregaDeMensagens::eraDoCanal`, pela tabela `CANAIS_DA_ERA` (igual à `CANAIS` do `validar.py`, que confere as duas):
  - canal de uma época só decide sozinho (`fax` e `bbs` são de 1989, `irc` de 2000, `quadro` de 2015, `alerta` de 2026);
  - canal de várias épocas (`memorando`, `bilhete`, `telefone` em 1985 e 1989; `email` de 2000 a 2026; `mensageiro` em 2000 e 2005; `chat` e `celular` em 2015 e 2026) fica na época em que a conversa está;
  - se a conversa muda de época (o primeiro `mensageiro` de uma ponte de 1985 para 2005), vale a época mais recente do canal que não passa da fase de chegada.
- **Lidas e respostas**: tabela `estado_de_mensagens` (`POST /mensagens/lidas`, `POST /mensagens/{id}/resposta`). A primeira resposta vale. O nome do jogador fica em `jogadores.nome` (`PATCH /jogador/nome`).

## `respondeA`: réplicas e fechamento com tom

Campo opcional de `MensagemDeTarefa`: o id da mensagem que esta responde.

- **Resposta do jogador** (montada pelo front, nunca vem do arquivo): `id` igual ao da resposta escolhida e `respondeA` igual ao id da mensagem do remetente.
- **Réplica imediata** (vem do arquivo): `tipo: "conversa"`, `etapa: null`, `respondeA` é o id de uma resposta do jogador (`asm-1-demanda-r1`), id `<tarefa>-demanda-r1-rep`. Chega logo depois que o jogador escolhe a resposta, na voz do remetente, curta (até 280 caracteres), sem `pedido`, `respostas` nem anexos.
- **Variante do fechamento** (vem do arquivo): `tipo: "elogio"` (ou `cobranca`, `resposta`), `respondeA` igual à resposta escolhida, id `<tarefa>-fim-r1`. Chega junto com o fechamento, depois dele, e só para quem escolheu aquela resposta: é um P.S. que muda só o tom, nunca o resultado.
- Cada resposta da demanda tem uma réplica e uma variante. Quem não respondeu recebe a conversa de cinco mensagens como sempre.
- Ordem no arquivo: a réplica logo depois da mensagem que ela responde; as variantes depois do `-fim`. O `validar.py` confere tudo isso (e avisa quando uma resposta da demanda fica sem réplica ou sem variante).
