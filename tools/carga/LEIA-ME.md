# Teste de carga do hello.\*

Roteiro para descobrir quantas tentativas simultâneas o plano gratuito aguenta (`docs/estrutura.md`, seção "Teste de carga", ENZ-151). Ele fica em `tools/carga/carga.mjs`.

## O que ele faz

- Cada **visitante virtual** (VU) cria um visitante, abre uma fase e envia tentativas com a solução de referência de `docs/tarefas.v2.json` (campo `solucao`).
- Tarefas de asm (fase 1, cinco tarefas) e uma tarefa de SQL (`sql-4` por padrão, a mais pesada: 5 processos de compra, 20 compras, 5 conexões). A fração de SQL é configurável.
- A rampa é uma lista de etapas `VUs x segundos`. Mede p50, p95, contagem por resultado e taxa de falha, por tipo de pedido e por etapa.
- Node puro, sem `npm install` e sem dependências pagas. Não usa k6: ele não está instalado nesta máquina e o Node do projeto basta. Não conecta em banco: fala só HTTP.

## Antes de rodar

**O alvo é o servidor de QA, não o jogo de desenvolvimento nem produção.**

- Suba o servidor de QA: `php artisan qa:servidor --porta=8010` (ligado ao banco `hello_qa`, ver `docs/qa.md`). O `qa:servidor` recusa qualquer banco que não termine em `_qa`.
- O roteiro recusa alvos que não sejam `localhost` sem a flag `--permitir-remoto`. Ele não tem como saber qual banco está por trás do servidor: essa garantia é de quem sobe o servidor.
- `php artisan qa:banco` **apaga e recria** `hello_qa` (é `migrate:fresh`). Rode antes de uma rodada que deve começar limpa. Nunca rode com outra sessão usando `hello_qa`.
- Uma rodada cria visitantes, tentativas e esquemas de verdade no banco descartável. Se o alvo for remoto (Render), leia a seção "Rodar contra o Render" antes.

## Como rodar (local)

```bash
# uma vez: dependências e front (o Inertia precisa de public/build)
composer install
npm ci && npx vite build

# antes de cada rodada que deve começar do zero
php artisan qa:banco

# servidor de QA: PHP_CLI_SERVER_WORKERS controla quantos pedidos ele atende ao mesmo tempo
PHP_CLI_SERVER_WORKERS=8 php artisan qa:servidor --porta=8010

# a rodada (outro terminal)
node tools/carga/carga.mjs --rampa "1x20,5x30,10x30" --saida /caminho/fora/do/repo/rodada.json
```

Opções (`node tools/carga/carga.mjs --ajuda`):

| Opção | Padrão | O que faz |
| --- | --- | --- |
| `--alvo` | `http://127.0.0.1:8010` | URL do servidor |
| `--rampa` | `1x20,3x20,5x20` | Etapas `VUs x segundos`, por exemplo `1x20,5x30,10x30` |
| `--fracao-sql` | `0.5` | Fração das tentativas que vão para a fase de SQL |
| `--tarefa-sql` | `sql-4` | Tarefa de SQL usada |
| `--espera-ms` | `3000` | Espera média entre as iterações de um visitante (varia de 50 % a 150 %) |
| `--visitantes-por-minuto` | `25` | Ritmo de criação de visitantes |
| `--ip-por-usuario` | automático | `sim` manda um `X-Forwarded-For` diferente por VU (automático em localhost, nunca contra o Render) |
| `--timeout-ms` | `90000` | Tempo máximo por pedido |
| `--saida` | nenhum | Grava o resumo em JSON (fora do repositório) |
| `--permitir-remoto` | não | Necessário para qualquer alvo que não seja localhost |

Cada VU abre uma fase, envia uma tentativa e espera. Um 429 faz o VU esperar o `Retry-After` (até 30 s), como um cliente real faria.

## Limite por IP e como o teste o contorna

Limites de pedidos por minuto (`app/Jornada/Http/LimitesDeUso.php`): tentativa 30 por jogador e 120 por IP; criar visitante 30 por IP. Um único IP de teste bateria nesses limites em segundos, então o roteiro precisa de um IP por visitante virtual.

**Só no localhost, sem mudar o app:** o roteiro envia `X-Forwarded-For: 10.200.x.y`, com um valor por VU. Como `bootstrap/app.php` confia no proxy (`trustProxies('*')`), o Laravel usa o último IP da cadeia, e sem proxy na frente esse é o que o roteiro mandou. Prova feita nesta máquina: 35 criações de visitante do mesmo IP deram 29 com 302 e 6 com 429 (um pedido anterior desse mesmo IP já contava no minuto, então o teto de 30 foi atingido antes); 35 IPs distintos deram 35 com 302.

**Por que isso não afeta produção:** no Render, o proxy acrescenta o IP real do cliente **no fim** da cadeia. O teste «linha 8, cota por IP atrás do proxy» (`tests/Feature/Seguranca/TabelaDeSegurancaTest.php`) prova que um `X-Forwarded-For` forjado no começo não muda o balde. Por isso o roteiro não manda esse cabeçalho contra o Render: lá, o limite por IP é o real.

Nenhuma mudança de código no app foi feita para isso. O contorno é do cliente de teste e só funciona onde não há proxy. Consequência para o teste no Render: um IP de teste só consegue 120 tentativas por minuto e 30 visitantes por minuto. Um 429 nesse caso é um teto do desenho do teste, não do servidor, e a tabela deve dizer isso.

## Rodar contra o Render

Não há servidor de QA no Render. Antes de qualquer rodada remota:

1. O alvo precisa usar um banco de QA (um projeto do Neon separado, com nome terminado em `_qa`, ou o banco descartável de teste). **Não aponte para o banco do jogo.** Se a única opção for o banco do jogo, peça autorização explícita.
2. Use `--permitir-remoto` e não use `--ip-por-usuario sim`.
3. Aqueça o serviço antes (o plano grátis dorme após 15 min e leva cerca de 1 min para acordar): faça uma chamada a `/saude` e só depois comece a rampa. Esse tempo não entra nos números.
4. Crie visitantes com ritmo baixo (`--visitantes-por-minuto` de 30 ou menos) e não passe de 120 tentativas por minuto de um IP.
5. Anote o número de conexões do Neon no painel, no mesmo horário, se possível. Não há número fixo neste documento.

## Como interpretar

Por tipo de pedido:

- **p50 / p95**: latência em ms. Uma correção de SQL leva cerca de 7 a 8 s mesmo com um único visitante (a própria correção roda 20 compras em 5 processos); o que importa é quanto ela cresce com a rampa.
- **ok/aprovada**: resposta 200 ou 201 com a situação esperada. Para a tentativa de asm e de SQL, o esperado é aprovada.
- **reprovada**: a solução de referência não passou. Não é regra do jogo: é sinal de capacidade. O roteiro lista os testes que reprovaram e a mensagem que o jogador veria, na seção "Testes que reprovaram".
- **erro**: HTTP 200 com `situacao: erro`. Quase sempre é falha do banco descartável no meio da correção.
- **429**: limite de pedidos (por jogador ou por IP). Ver a seção acima.
- **503**: correção indisponível ou banco descartável fora do ar.
- **5xx**: falha real do servidor.
- **timeout/rede**: o pedido não voltou em `--timeout-ms` ou a conexão caiu.
- **outro**: qualquer outro código (419 de CSRF, 404 etc.). Quase sempre é do roteiro ou da configuração.
- **falha (taxa)**: `erro + 429 + 503 + 5xx + timeout/rede + outro`, em percentual do total. A reprovada não entra nessa conta; ela aparece à parte porque é um sinal, não uma falha de servidor. Trate-a no seu critério.

Por etapa: tentativas por segundo, p50/p95 e falhas em cada nível de VUs. O número de tentativas em uma etapa é o que o servidor **entregou**, não o que foi pedido.

**O que é "tentativas simultâneas".** O roteiro é fechado: cada VU espera a resposta antes de mandar a próxima. Logo, o número de correções simultâneas é o de VUs multiplicado pela fração do tempo em que cada um está numa correção de SQL. Com 10 VUs, 50 % de SQL e cerca de 7,5 s por correção, a média fica perto de 5 correções de SQL ao mesmo tempo. A taxa de tentativas por segundo é consequência disso, não o alvo. Para concluir "X tentativas simultâneas", use o número de VUs da última etapa aceitável e diga qual critério usou (por exemplo, falha abaixo de 1 % e p95 de SQL abaixo do que você definir).

## Limites deste roteiro

- Não substitui medição no Render, no Neon nem no navegador real.
- Servidor de desenvolvimento local: `artisan serve` (servidor embutido do PHP), não nginx com PHP-FPM. Os números dizem respeito a ele.
- Client e servidor dividem a mesma máquina e a mesma CPU, e o banco é o PostgreSQL local.
- Só o modo Normal. Não testa a fase de IA (Groq), nem o pooler do Neon (o projeto usa conexão direta).
- Visitantes com a solução de referência: não mede tentativas erradas nem pistas.

## Resultados locais (máquina de desenvolvimento, não representa o Render)

Execução de 80 s (rampa `1x20,5x30,10x30`, 50 % asm e 50 % `sql-4`), contra `php artisan qa:servidor --porta=8010` com `PHP_CLI_SERVER_WORKERS=8`, banco `hello_qa` local (PostgreSQL 17, `max_connections` = 100). Três rodadas, sem mudar nada entre elas.

| Rodada | Pedido | n | p50 ms | p95 ms | aprovada | reprovada | falha (taxa) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | asm | 37 | 54 | 77 | 37 | 0 | 0,0 % |
| 1 | sql-4 | 34 | 7478 | 7703 | 26 | 8 | 0,0 % |
| 2 | asm | 29 | 51 | 74 | 29 | 0 | 0,0 % |
| 2 | sql-4 | 39 | 7516 | 7735 | 34 | 5 | 0,0 % |
| 3 | asm | 35 | 61 | 168 | 35 | 0 | 0,0 % |
| 3 | sql-4 | 34 | 7579 | 8805 | 34 | 0 | 0,0 % |

Os números de cada rodada estão na pasta de scratchpad da sessão, não no repositório.

- **Nenhum 429 e nenhum 503 em nenhuma rodada**, graças ao IP por VU.
- **Reprovadas de sql-4 em 2 das 3 rodadas** (8 e 5). Todas nos testes de compra, com a mensagem `O teste não pôde ser executado (SQLSTATE HY000)`. Isso indica que a correção falhou ao abrir uma conexão ou ao falar com o banco descartável, e não que a solução estivesse errada: a mesma solução passou 34 de 34 na rodada 3. Pico observado de conexões no PostgreSQL: 88 de 100 (somando outras sessões que usam o mesmo servidor). A causa não foi confirmada, porque o log do PostgreSQL está desligado nesta máquina. Investigar antes de publicar qualquer número de capacidade de SQL.
- Com 1 VU, uma correção de sql-4 leva cerca de 7,5 s: confere com os cerca de 8 s registrados em `docs/sql.md`.

## Tabela para preencher (Render, plano grátis)

Preencher depois do deploy, com os números reais. Não estimar. Uma linha por rodada.

| Data | Alvo (URL e banco de QA) | Rampa | VUs ativos no pico | Tentativas/s (pico) | asm p50 / p95 (ms) | sql-4 p50 / p95 (ms) | 429 (%) | 503 (%) | 5xx (%) | sql-4 reprovada (%) | Conexões Neon no pico | Observações |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  |  |  |  |  |  |  |  |  |  |  |  |

Depois de preencher: o número de tentativas simultâneas que o plano aguenta é o último VU da rampa com falha abaixo do critério escolhido, e o critério precisa ficar escrito junto. Só então o número vai para o README (seção de teste de carga, `docs/estrutura.md`).
