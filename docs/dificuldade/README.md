# Modos de dificuldade

Três modos, escolhidos pelo jogador e guardados em `jogadores.modo` (`facil`, `normal`, `dificil`). A escolha vale por tarefa concluída: o modo em que a tarefa foi resolvida fica gravado em `progressos.modo`.

| | Fácil | Normal | Difícil |
| --- | --- | --- | --- |
| Para quem | Quem não lembra a linguagem ou está começando | O jogo como foi desenhado | Quem quer desafio de verdade |
| Código inicial | Esqueleto guiado, com comentários e lacunas (`____`) | O do `tarefas.v2.json` | Só o mínimo (assinatura ou vazio) |
| Pistas | Grátis e ilimitadas, mostradas por nível sob demanda | Uma por vez, com custo | Sem pistas |
| Guia da linguagem | Aberto por padrão, com glossário | Disponível, fechado | Escondido |
| Passo a passo | "Passos guiados" por etapa, com exemplo mínimo | Não | Não |
| Erros | Mensagem didática (sintoma, causa, correção) | Mensagem do corretor | Só passou ou falhou por teste |
| Testes | Nomes e o que cada um verifica, com exemplo visível | Nome do teste e se passou | Só se passou, sem nome nos escondidos |
| Tentativas | Ilimitadas | Ilimitadas | Limite por etapa e orçamento de recursos |
| Solução | "Ver solução comentada" depois de 5 falhas na etapa; a tarefa conta `com_ajuda` e não pontua no ranking | Não existe | Não existe |
| Pontos | x0,5 | x1 | x1,5 |

Regras que não mudam:
- Os testes escondidos nunca vão para o navegador, em nenhum modo.
- A solução comentada só sai do servidor sob pedido explícito, depois do limite de falhas, e fica registrada.
- Trocar de modo é permitido entre tarefas, nunca no meio de uma etapa já iniciada.
- Interface e textos em português do Brasil.

## Contrato de conteúdo: `docs/dificuldade/<id>.json`

Um arquivo por tarefa (`asm-1` … `md-5`, `c-1` … `js-5`). `etapa` é 1, 2 ou 3, como em `docs/tarefas.v2.json`.

```jsonc
{
  "id": "asm-1",
  "facil": {
    "visao_geral": "O que a tarefa pede, em 3 a 5 linhas, com uma analogia do dia a dia.",
    "pre_requisitos": ["Conceito curto que a pessoa precisa lembrar"],
    "codigo_inicial": [               // um por etapa, na ordem; comentários guiam e `____` marca a lacuna
      "; etapa 1 ...", "; etapa 2 ...", "; etapa 3 ..."
    ],
    "passos": [                       // passos guiados; vários por etapa
      { "etapa": 1, "titulo": "Zerar o acumulador", "explicacao": "…", "exemplo_minimo": "XOR AX, AX" }
    ],
    "erros_comuns": [
      { "padrao": "trecho de mensagem ou comportamento", "sintoma": "…", "causa": "…", "como_corrigir": "…" }
    ],
    "glossario": [ { "termo": "registrador", "definicao": "…" } ],
    "solucao_comentada": [            // SÓ SERVIDOR. Um código por etapa, com comentários linha a linha
      "…", "…", "…"
    ]
  },
  "dificil": {
    "codigo_inicial": ["", "", ""],   // mínimo por etapa (vazio ou só a assinatura)
    "desafio_extra": "Restrição adicional mostrada no enunciado (ex.: faça em no máximo N instruções).",
    "restricoes": {                   // parâmetros lidos pelo servidor; chaves por fase
      "max_tentativas_por_etapa": 8,
      "asm": { "max_instrucoes_executadas": 0 },   // 0 = usar o padrão da fase
      "sql": { "tempo_ms": 0, "linhas_maximas": 0 },
      "md":  { "passos": 0, "cota_pedidos": 0 }
    },
    "pontos_extra": 0
  }
}
```

Campos `solucao_comentada` e `restricoes` nunca vão ao navegador. O resto pode ir, conforme o modo.

## Guias da linguagem: `docs/dificuldade/guias/<linguagem>.json`

Um por linguagem (`asm`, `sql`, `md`, `c`, `php`, `js`):

```jsonc
{
  "linguagem": "asm",
  "titulo": "Assembly 8086 em 10 minutos",
  "secoes": [
    { "titulo": "Registradores", "itens": [ { "codigo": "MOV AX, 5", "explicacao": "Põe 5 no registrador AX." } ] }
  ],
  "armadilhas": [ "Lista curta dos erros que mais prendem quem esqueceu a linguagem" ]
}
```

## Decisões do sistema (servidor e front)

Registradas na implementação; o texto completo está em `docs/modos.md`.

1. **O modo de uma etapa fica preso ao primeiro registro dela.** A etapa atual é a melhor etapa vencida mais um. Enviar código, abrir pista ou ver a solução naquela etapa prende o modo ao do último registro. Trocar no meio devolve 409, e a regra é do servidor: o botão desligado é só cortesia. Entre uma etapa e outra, e antes da primeira ação, o modo troca livre.
2. **Saída do Difícil.** Se as tentativas da etapa acabam (`max_tentativas_por_etapa`, 10 se o arquivo não diz), o envio é recusado com 422 e **não grava tentativa**. Nesse ponto a trava solta e o jogador desce de modo para continuar a mesma tarefa.
3. **Pontos.** Base 100 (150 no desafio de fase, em `config('hello.pontos')`). `com_ajuda ? 0 : round(max(0, base − custo das pistas) × multiplicador) + pontos_extra` (este só no Difícil). O modo que vale é **o mais fácil usado em qualquer envio ou pista da tarefa**, para não ganhar x1,5 depois de um começo no Fácil. Pistas custam 0 (Fácil), 10, 25 e 50 (Normal). Ficam em `progressos.modo`, `progressos.com_ajuda` e `progressos.pontos`; o ranking lê esses campos.
4. **Falhas para a solução comentada** contam qualquer envio da etapa que não a venceu, em qualquer modo (5, em `config('hello.dificuldade.falhas_para_solucao')`). A solução entregue é só a da etapa atual, por `POST /tarefas/{id}/solucao`, e cada pedido vira uma linha em `solucoes_vistas`.
5. **Arquivo ausente ou quebrado** (`docs/dificuldade/<id>.json`, guias): o jogo cai para o comportamento normal só na parte que dependia do conteúdo (código inicial, passos, guia, desafio extra, solução). As regras do modo que não dependem de conteúdo seguem valendo (pistas, nomes de teste, tentativas, pontos).
6. **Restrições só apertam.** Valor 0 ou ausente usa o padrão da fase, e valor maior que o padrão é ignorado (`Restricoes::apertar`). Chegam ao corretor pela interface `CorretorRestringivel`, só no Difícil. No `md`, `passos` e `cota_pedidos` apertam o teto de passos da partida do agente (`PartidaController` aceita `tarefa`); a correção por texto não gasta passos.
7. **Campo opcional novo em `facil`:** `testes_explicados` (mapa `id do teste → frase`). Sem ele, a explicação de cada teste no Fácil é "Este teste confere: <nome>. O objetivo desta etapa é: <objetivo>". Nunca saem de `docs/testes/*.md`, que descrevem os testes escondidos.
8. **Nomes de chave de resposta** evitam as palavras que `NadaEscondidoVaiAoNavegadorTest` proíbe (`ajuda_final_disponivel`, `custo_dicas`).
9. **`...` nos padrões de erro** vale por "qualquer coisa" (`O rótulo ... não foi definido`), como nos arquivos de conteúdo já escritos. Também vale `/regex/i`.
10. **`restricoes.sql`** também aceita `comandos_maximos` e `tamanho_maximo` (os arquivos de SQL já trazem), com a mesma regra: só apertam.
11. **Rascunho do editor** é guardado por tarefa e modo, não por etapa: vencer uma etapa nunca esconde o programa escrito. O código inicial da etapa seguinte só entra por "Código inicial" ou "Carregar etapa N".
12. **Pontos:** `pontos_total` no progresso é o total do jogador em todas as fases; `pontos_da_fase` é só o da fase aberta.
13. **Tentativas antigas** (antes desta migration) têm `etapas_ok = 0`, então um jogador com progresso anterior volta a ver a etapa 1 como atual. O jogo ainda não foi ao ar; se houver dados reais, é preciso preencher `etapas_ok` a partir de `resultados`.
