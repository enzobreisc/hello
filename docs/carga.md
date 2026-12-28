# Teste de carga leve (só leitura)

Data: 2026-12-28 (início às 22:34 UTC).
Alvo: https://hello-mlfb.onrender.com
Ferramenta: ApacheBench 2.3 (`/usr/sbin/ab`).

## Comando

```sh
ab -n 200 -c 5 -s 30 https://hello-mlfb.onrender.com/<rota>
```

Só GET, uma execução por rota, em sequência, com pausa de 5 s entre elas. Não houve POST, login, SQL nem chamada de IA.

## Resultados por rota

| Rota | Estado | req/s | p50 | p95 | Falhas |
|---|---|---|---|---|---|
| `/saude` | completa, 200 de 200 | 8,00 | 204 ms | 1197 ms | 0 |
| `/` | abortada após 94 de 200 | — | — | — | sem resumo do ab |
| `/spec` | abortada após 197 de 200 | — | — | — | sem resumo do ab |
| `/status` | não executada | — | — | — | — |
| `/ranking` | não executada | — | — | — | — |

Motivo das paradas: o ab saiu com `apr_pollset_poll: The timeout specified has expired (70007)` e com `SSL read failed (5)` ou `SSL handshake failed (5)`. Foram dois abortos seguidos, então a carga parou conforme o combinado. Uma única sonda GET em `/saude`, feita depois, respondeu 204 em 0,21 s.

## Tempo da 1ª requisição

`curl -w %{time_total}` em `/saude`: 0,201 s (204). O serviço já estava acordado, então isto não mede o acordar a frio.

## Leitura honesta

1. O plano grátis do Render dorme o serviço após inatividade. Esta medição não pegou um acordar a frio, então o tempo de acordar continua sem número.
2. Em `/saude`, sem nenhuma falha a 8 req/s com concorrência 5, o p95 ficou em 1,2 s e o pior tempo em 2,0 s. Isso sugere latência variável no plano grátis, mas não identifica a causa.
3. `/` e `/spec` abortaram por timeout no cliente, e não há como saber daqui se a causa é o servidor ou a rede local. Hipótese, não medida: o gargalo provável está no web service de CPU limitada e na conexão com o Neon, e isso precisa de um teste separado para confirmar.
