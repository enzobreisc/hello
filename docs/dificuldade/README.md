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
