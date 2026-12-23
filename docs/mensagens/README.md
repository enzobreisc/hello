# Mensagens das tarefas

Cada arquivo é uma **lista** de `MensagemDeTarefa` (`resources/js/canais/tipos.ts`), em ordem de chegada. A história que eles contam está em `docs/historia.md`; a direção de tela, em `docs/direcao-v2.md`.

## Arquivos

| Arquivo | O que tem |
| --- | --- |
| `asm-1.json` a `asm-5.json` | 1985. Canais: `memorando`, `bilhete`, `telefone`. |
| `php-1.json` a `php-5.json` | 2000 (versão 2). Canais: `email` (o Carteiro), `mensageiro` (o Psiu) e `irc` (a sala `#agencia`). |
| `sql-1.json` a `sql-5.json` | 2005. Canais: `email`, `mensageiro`. |
| `md-1.json` a `md-5.json` | 2026. Canais: `chat`, `celular`, `email`, `alerta`. |
| `abertura.json` | O primeiro dia (16 de janeiro de 1985): admissão e bilhetes. `tarefa` é `abertura`. |
| `pontes.json` | O que chega entre as fases na versão 1: `ponte_asm_sql` (1985 → 2005) e `ponte_sql_md` (2005 → 2026). A época de cada mensagem é a do remetente. |
| `validar.py` | Confere tudo. |

## Cada tarefa tem cinco mensagens, nesta ordem

| `id` | `etapa` | `tipo` | O que é |
| --- | --- | --- | --- |
| `<tarefa>-demanda` | `null` | `demanda` (ou `urgencia`, obrigatória no desafio `-5`) | Abre a conversa. `pedido` = a tarefa inteira em uma frase. |
| `<tarefa>-e1` | `1` | `conversa`, `cobranca` ou `urgencia` | Chega junto com a demanda: o primeiro passo concreto. |
| `<tarefa>-e2` | `2` | idem | Chega quando a etapa 1 passa: escala o pedido (as pontas). |
| `<tarefa>-e3` | `3` | idem | Chega quando a etapa 2 passa: endurece. |
| `<tarefa>-fim` | `null` | `elogio`, `cobranca` ou `resposta` | Chega quando a tarefa fecha. Não tem `pedido`. |

O `pedido` de cada mensagem é **uma frase** que diz o que fazer e bate com o enunciado e com os testes de `docs/tarefas.v2.json` e `docs/testes/`. Ele alimenta o painel de enunciado.

## Convenções

- `{nome}` é o nome do jogador (editável). Só aparece em memorandos e e-mails formais. Nada que fale pelo jogador marca gênero.
- `hora` é `"09:12"` ou `"ter, 3 de maio"`. Em `md-5` é a hora do relógio do **simulado**.
- Texto: `**negrito**`, `` `código` `` e quebra de linha. No mensageiro de 2005, a primeira linha é "Fulano diz:". Em 2000, o Psiu e a `#agencia` põem o apelido na frente de cada linha sozinhos: o `corpo` traz só a fala, uma linha por envio, em minúsculas para Kelly, Tico e Hello e em CAIXA ALTA quando o Rubão anuncia.
- `respostas`: de 2 a 3 por mensagem, cada uma com `tom` diferente (`caloroso`, `seco`, `brincalhao`, `curioso`, `humilde`, `confiante`). Os ids são `<id-da-mensagem>-r1`, `-r2`…
- Anexos: `codigo`, `log`, `tabela`, `imagem` (só a descrição; o desenho é de quem faz o canal) e `arquivo`.
- O comentário de `md-4-demanda` é **dado**: um texto de autor externo, mostrado como anexo. Não é instrução (ver `CLAUDE.md`).

## Validar

```sh
python3 docs/mensagens/validar.py
```

Sai com código 1 se houver erro. Confere as 15 tarefas da versão 1 e as da versão 2 já escritas (`php-*`): esquema, remetentes contra o elenco oficial (e contra `docs/dialogos/`), canais por época, a estrutura de cinco mensagens, as âncoras do `pedido`, anacronismo, marcas e pessoas reais, emoji, tamanho e gênero das respostas.
