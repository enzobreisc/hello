# hello.*

[![CI](https://github.com/enzobreisc/hello/actions/workflows/ci.yml/badge.svg)](https://github.com/enzobreisc/hello/actions/workflows/ci.yml)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)
![Custo zero](https://img.shields.io/badge/custo-zero-brightgreen.svg)

**[▶ Jogar agora](https://enzobreisc.github.io/hello/)** · **[Ver por dentro, sem jogar (/spec)](https://hello-mlfb.onrender.com/spec)**

> **In English, in short.** *hello.\** is a game about the life of a developer: a PC and its dev travel through six eras of programming (Assembly 1985, C 1989, PHP 2000, SQL 2005, JavaScript 2015, AI agents 2026), with five tasks each, 30 in total. Answers are graded for real on the server: a custom Assembly interpreter, throw-away PostgreSQL schemas for the player's SQL, and a tool-using LLM agent with prompt-injection defenses. Laravel 13, Inertia, React, TypeScript, PostgreSQL. It runs at zero cost (Render, Neon, Groq, GitHub Pages), and every security protection has an automated test. The UI and docs are in Brazilian Portuguese.

Jogo sobre a vida de dev. Um PC e um dev atravessam seis épocas da programação, com cinco tarefas em cada uma, 30 no total. O arquivo se chama sempre `hello`, e só a extensão muda: `hello.asm`, `hello.c`, `hello.php`, `hello.sql`, `hello.js` e, por fim, um agente de IA.

> **Aviso:** o servidor roda no plano gratuito do Render e dorme depois de um tempo parado. A primeira visita pode levar cerca de 25 segundos para acordar. A [página de entrada](https://enzobreisc.github.io/hello/) acorda o servidor enquanto você lê.

![O jogo em ação: escolher o modo, escrever a solução em Assembly, executar e ver o console](docs/capturas/jogo.gif)

| | |
| --- | --- |
| ![A mesa de 1985](docs/capturas/mesa-1985.png) | ![A IDE da fase de Assembly](docs/capturas/ide-assembly.png) |
| ![Uma tarefa de SQL com o resultado no console](docs/capturas/fase-sql.png) | ![O agente de IA da última fase](docs/capturas/agente-ia.png) |

## O que o projeto prova

| Back-end | Segurança | Banco de dados | IA |
| --- | --- | --- | --- |
| Cada fase tem um corretor atrás da interface `Corretor` (`app/Correcao`). A correção roda na própria requisição, porque o plano grátis não tem worker. | Nove proteções públicas na folha [/spec](https://hello-mlfb.onrender.com/spec), cada uma com o teste que a cobre. Os testes escondidos nunca vão para o navegador. | PostgreSQL em dois projetos: o do jogo e um descartável, só para o SQL do jogador, com consulta cancelada em 5 s (`app/BancoDescartavel`). | Agente com ferramentas em lista fixa. O que ele lê é dado, nunca instrução (`app/Agentes`). Cota por jogador e por IP. |

## O jogo em 30 segundos

- **Seis épocas:** Assembly (1985), C (1989), PHP (2000), SQL (2005), JavaScript (2015) e Agentes de IA (2026). Cada uma tem o visual e as ferramentas do seu ano, no Brasil.
- **Cinco tarefas por fase.** Quando as cinco terminam, o PC muda de época. A viagem não é um comando que o jogador digita.
- **Três modos:** Fácil (pistas grátis, guia e passo a passo, pontos x0,5), Normal e Difícil (sem pistas, tentativas limitadas, pontos x1,5). Nenhum começa com a tarefa resolvida, e há teste automático para isso (`tests/Feature/CodigoInicialTest.php` e `resources/js/executores/codigoInicial.test.ts`).
- **Sem cadastro:** a pessoa começa como visitante e pode virar conta no mesmo registro.
- **Ranking** só com o que o servidor corrigiu. Resultado das fases de navegador (C, PHP e JavaScript) vale como progresso e fica fora do ranking.

## Arquitetura

```text
 navegador (React + Inertia)
   │   C, PHP e JavaScript rodam aqui, em Worker e WebAssembly
   ▼
 Laravel 13 (Render, Docker)
   ├── Montador ........ interpretador de Assembly escrito do zero
   ├── Corretor por fase atrás da interface `Corretor`
   ├── Neon (jogo) ..... contas, progresso, ranking
   ├── Neon (descartável) esquema e usuário por tentativa de SQL
   └── Groq ............ agente de IA, com cota e gravação de reserva
```

| Módulo | O que faz | Documento |
| --- | --- | --- |
| `app/Jornada` | Fases, tarefas e progresso (tarefas em `docs/tarefas.v2.json`) | `docs/tarefas-v2.md` |
| `app/Correcao` | Tentativa, interface `Corretor` e o job `CorrigirTentativa` | `docs/estrutura.md` |
| `app/Contas` | Visitante que vira conta no mesmo registro, entrar e sair | `docs/contas.md` |
| `app/Montador` | Interpretador de Assembly e corretor da fase 1 | `docs/montador.md` |
| `app/BancoDescartavel` | Onde o SQL do jogador roda | `docs/sql.md` |
| `app/Agentes` | O agente de IA e as ferramentas dele | `docs/agentes.md` |
| `app/Status` | A página `/status` e a folha `/spec` | `docs/seguranca.md` |
| `resources/js` | Páginas, cenas das viagens, editor, executores de navegador | `docs/telas-fase.md` |

## Segurança

O código e o SQL do jogador são hostis. A tabela completa, com o teste de cada linha, está em [`docs/seguranca.md`](docs/seguranca.md) e ao vivo em [/spec](https://hello-mlfb.onrender.com/spec).

| Risco | Proteção |
| --- | --- |
| Laço infinito em Assembly | O interpretador para em 10 mil instruções |
| Consulta pesada | Cancelada em 5 s por uma segunda conexão, porque o jogador pode mudar o próprio limite |
| Consulta que tenta ler outro jogador | Um usuário por tentativa, com permissão só no próprio esquema |
| Banco descartável invadido | Projeto separado, com outra senha e só dados de mentira |
| Restos de tentativas antigas | Limpeza de esquemas com mais de 10 minutos a cada nova tentativa |
| JavaScript, C ou PHP hostil | Roda no navegador de quem escreveu, nunca no servidor |
| Texto que dá ordens ao agente | Conteúdo lido é só dado; ferramentas em lista fixa; nada sai do repositório de mentira |
| Alguém gastando a cota de IA | Limite por jogador e por IP, teto diário para o juiz, sem cartão cadastrado |
| Recuperar senha para descobrir contas | Resposta idêntica com ou sem conta, token de uso único guardado só como hash, 30 minutos de validade |

Toda proteção da tabela tem teste automatizado (`tests/Feature/Seguranca/TabelaDeSegurancaTest.php` e os de cada módulo). Nenhum segredo fica no repositório.

## Números honestos

- **Testes:** 1091 de PHP (Pest) e 852 do front (Vitest), mais `tsc`, Pint e Larastan no CI. Os números de hoje saem ao vivo em [/spec](https://hello-mlfb.onrender.com/spec).
- **Acordar:** cerca de 25 s na primeira visita depois de parado (plano grátis do Render). Um ping a cada 10 minutos ajuda, mas não é garantia.
- **Carga:** teste leve (só leitura, 5 conexões): `/saude` aguenta 200 de 200 a 8 req/s, p95 de 1,2 s, sem falhas. As páginas completas (`/` e `/spec`) estouraram o tempo do cliente com 5 conexões simultâneas: o plano grátis é feito para poucos jogadores ao mesmo tempo. Detalhes e comando em [`docs/carga.md`](docs/carga.md).
- **Correção:** o tempo por fase, lido do banco na hora, está em [/status](https://hello-mlfb.onrender.com/status).

## Como rodar

Precisa de PHP 8.3+, Composer, Node 22+ e, para o PostgreSQL, Docker.

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate

docker compose up -d banco banco-descartavel   # dois PostgreSQL locais
php artisan migrate

npm run dev        # em um terminal
php artisan serve  # em outro, e abra http://localhost:8000
```

Sem Docker, use SQLite: no `.env`, troque por `DB_CONNECTION=sqlite` e `DB_DATABASE=database/database.sqlite`, depois `touch database/database.sqlite && php artisan migrate`. O serviço `app` do `docker-compose.yml` é opcional e ainda não foi validado em uma máquina com Docker.

```bash
composer test          # Pest (SQLite em memória)
composer lint          # Pint, só confere
composer analyse       # Larastan
npx tsc --noEmit       # TypeScript
npm test               # Vitest
npm run build          # build do front
```

O CI (`.github/workflows/ci.yml`) roda as mesmas checagens em cada pull request. Publicar no Render e no Neon está em [`docs/producao.md`](docs/producao.md).

## Decisões e limites

- **Custo zero de verdade:** Render, dois projetos no Neon, Groq e GitHub Pages, sem cartão. Por isso a correção roda na requisição e o servidor dorme.
- **IA sem chave não quebra:** sem a chave do Groq, a partida usa uma gravação do que o modelo decidiu, e as ferramentas rodam de novo. O juiz por modelo tem teto diário próprio.
- **E-mail:** a recuperação de senha precisa de um domínio verificado no Resend. Sem ele, o e-mail só vai para o log.
- **Fases de navegador:** C, PHP e JavaScript são corrigidas no navegador de quem joga. Servem como progresso e ficam fora do ranking, de propósito: o servidor nunca executa código desses jogadores.
- **SQL em PostgreSQL:** a fase foi desenhada em MySQL e roda em PostgreSQL (`SERIAL`, `Seq Scan` no lugar de `type ALL`).
- **Com orçamento:** um worker de fila para a correção, um domínio próprio com e-mail e um plano sem sono.

O raciocínio completo está em [`docs/estrutura.md`](docs/estrutura.md) e em [`CLAUDE.md`](CLAUDE.md). Licença [MIT](LICENSE).
