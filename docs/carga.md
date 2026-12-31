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

## O que o escritório (v2) acrescenta

Data: 2026-12-30. **Não houve teste de carga com o flag ligado.** Não existe script de carga no repositório (a rodada acima foi manual, com `ab`), e o site no ar roda com `HELLO_ESCRITORIO` desligado, então um `ab` contra produção mediria só a versão 1. O que segue é medido **localmente**, no ambiente de testes (SQLite em memória, jogador com as seis fases fechadas, que é o estado mais pesado da prop), e o que é conta de projeto vem marcado como tal.

### Medido: a página da fase (`GET /fase/N`), flag desligado e ligado

| Fase | HTML desligado | HTML ligado | Diferença | Consultas (desl. → lig.) |
|---|---|---|---|---|
| 1 (1985) | 50 060 B | 57 214 B | +7 154 B | 54 → 57 |
| 2 (1989) | 50 354 B | 58 855 B | +8 501 B | 55 → 58 |
| 3 (2000) | 47 216 B | 55 966 B | +8 750 B | 55 → 58 |
| 4 (2005) | 49 974 B | 57 233 B | +7 259 B | 55 → 58 |
| 5 (2015) | 46 477 B | 55 674 B | +9 197 B | 55 → 58 |
| 6 (2026) | 54 473 B | 63 489 B | +9 016 B | 55 → 58 |

- **Props maiores:** o escritório entra como uma prop `escritorio` de 7 a 9 KB sem compressão (cenário, objetos, NPCs e o estado do jogador). A página cresce de 14% a 19%. É a maior mudança por requisição, e vale em toda visita a `/fase/N`.
- **Consultas:** +3 por visita à fase (estado do jogador: marcos, conquistas e lembranças). O teto testado é +4 (`EscritorioNaFaseTest` e `EstadoDoEscritorioTest`). Os números absolutos acima são do ambiente de testes, que conta consultas da sessão e do jogo; o que vale é a diferença.
- **Arte do cenário:** os seis cenários são pacotes carregados sob demanda (`registro.ts`, um `import()` por época), então o JavaScript do escritório só baixa quem abre a fase com o flag ligado.

### Marcos em lote: o que a requisição nova custa

`POST /escritorio/{fase}/marcos` é a única rota nova de escrita. Pelo desenho (`docs/v2/arquitetura.md`):

- no máximo **1 pedido a cada 20 s** por jogador na fase e **1 ao sair** (lote de até 20 ids, repetido conta uma visita só);
- teto do servidor: 60 por minuto por jogador e 180 por IP, com 429 depois;
- cada pedido faz poucas escritas pequenas em `marcos_escritorio` (insert ignorando duplicata e soma de visitas) e a avaliação das conquistas, que lê `marcos_escritorio`, `progressos` e `conquistas`.

Conta de projeto, **não medida**: um jogador que fica 10 minutos numa fase manda no máximo 30 pedidos (3 por minuto, bem abaixo do teto de 60). Cada pedido mantém o Neon acordado, e o teto de 100 horas de computação por mês é o limite que importa, porque o `POST` impede que o banco durma entre pedidos. Se o número de horas apertar, o ajuste é aumentar o intervalo de 20 s (mudança no navegador, sem tocar no servidor).

**Pendência que muda esta conta:** hoje o navegador **não envia** esses pedidos (`enviarMarcos`, em `resources/js/conquistas/avisos.ts`, não é chamado por nenhum componente). Com o flag ligado como está, o escritório acrescenta **zero** pedidos de marcos e só as consultas e os bytes da tabela acima. Quando o envio for ligado, a conta do parágrafo anterior passa a valer e este teste precisa ser refeito.

### Como medir com o flag ligado, quando fizer sentido

1. Suba o jogo localmente (ou um serviço de teste no Render, nunca o banco de produção) com `HELLO_ESCRITORIO=true`.
2. Repita o `ab` da primeira seção em `/fase/1` com um cookie de sessão de visitante (a rota exige jogador) e compare com o mesmo comando com o flag desligado.
3. Com o envio de marcos ligado no navegador, simule 5 jogadores com 1 pedido a cada 20 s por 5 minutos e olhe `/status` (o tempo de resposta) e as horas de computação no painel do Neon.

Um cenário de script só vale a pena se o repositório ganhar um script de carga; hoje a medição é manual.
