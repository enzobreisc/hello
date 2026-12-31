<p align="center">
  <img src="docs/marca/hello-icone.png" alt="hello.*" width="112">
</p>

<h1 align="center">hello.*</h1>

<p align="center">
  A game about the life of a developer. A PC and its dev travel through six eras of programming, and every answer is graded for real on the server.
</p>

<p align="center">
  <a href="https://github.com/enzobreisc/hello/actions/workflows/ci.yml"><img src="https://github.com/enzobreisc/hello/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/PHP-8.3-777BB4?logo=php&logoColor=white" alt="PHP 8.3">
  <img src="https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white" alt="Laravel 13">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/cost-zero-brightgreen" alt="Zero cost">
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license">
</p>

<p align="center">
  English · <a href="README.pt-BR.md">Português</a> · <a href="https://enzobreisc.github.io/hello/">Play</a> · <a href="https://hello-mlfb.onrender.com/spec">Look inside (/spec)</a>
</p>

![hello.* demo: pick a mode, write the Assembly solution, run it and read the console](docs/capturas/jogo.gif)

## Contents

- [Why this exists](#why-this-exists)
- [Play](#play)
- [The game](#the-game)
- [The office](#the-office-optional-layer-off-by-default)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [SQL phase](#sql-phase)
- [AI agent phase](#ai-agent-phase)
- [Security](#security)
- [Numbers](#numbers)
- [Engineering](#engineering)
- [Install](#install)
- [Documentation](#documentation)

## Why this exists

I wanted a portfolio project that proves four things at once: back-end, security, databases and AI, without paying for anything. A game was the honest way to do it, because a game has to run hostile input all day. The player writes Assembly, SQL and prompts, and the server has to grade all of it without trusting any of it.

The game text and the docs are in Brazilian Portuguese, because the story is set in Brazil. Decisions are in [CLAUDE.md](CLAUDE.md) and [docs/estrutura.md](docs/estrutura.md).

## Play

**[Play now](https://enzobreisc.github.io/hello/)**: no sign-up, you start as a visitor and can turn into an account later, in the same record.

The server runs on Render's free plan and sleeps when idle, so the first visit can take about 25 seconds. The [entry page](https://enzobreisc.github.io/hello/) wakes it up while you read.

Want to see the project without playing? [/spec](https://hello-mlfb.onrender.com/spec) lists each security protection next to the test that covers it, and [/status](https://hello-mlfb.onrender.com/status) shows grading time per phase and the AI quota, read from the database on the spot.

## The game

- **Six eras:** Assembly (1985), C (1989), PHP (2000), SQL (2005), JavaScript (2015) and AI agents (2026). Each has the look and the tools of its year, in Brazil.
- **Five tasks per phase**, 30 in total. The PC changes era when the five are done. Traveling is not a command the player types.
- **The file is always `hello`**, and only the extension changes: `hello.asm`, `hello.c`, `hello.php`, `hello.sql`, `hello.js`, and finally an agent.
- **Three modes:** Easy (free hints, language guide and step-by-step, x0.5 points), Normal, and Hard (no hints, limited attempts, x1.5 points). No task starts solved, and a test enforces it (`tests/Feature/CodigoInicialTest.php`, `resources/js/executores/codigoInicial.test.ts`).
- **Entry:** an intro scene, the question "Have you programmed before?" (Never leads to the Tour, A little to Easy, Yes to Normal) and only then the first scene of the game, in 1985.
- **Tour (Passeio):** a reading trail of six tasks, one per era, with finished code and a block-by-block explanation. It records no attempt, scores nothing and stays out of the ranking ([docs/passeio.md](docs/passeio.md)).
- **Ranking** counts only what the server graded. C, PHP and JavaScript run in the player's browser, so their result is progress only.

## The office (optional layer, off by default)

On top of each phase there is an optional **office**: a flat-color scene of the era's office, in Brazil, where the dev walks between objects. Each object opens something the game already has (the message desk, the editor, the printer, the guide, the Tour) and the door leads to the trip. **"Go straight to the code"** is always one click away, and a keyboard-friendly "Nearby" list does what the scene does. Details in [docs/v2/motor.md](docs/v2/motor.md).

- **The flag:** `HELLO_ESCRITORIO`, `false` by default. Off, `/fase/N` is the version 1 desk, the `escritorio` prop is `null`, and `/conquistas` is a 404. **The live site runs with the flag off for now.** How to turn it on is in [docs/v2/lancamento.md](docs/v2/lancamento.md).
- **Six offices:** 1985, 1989, 2000, 2005, 2015 and 2026, each with its objects, NPCs and a keepsake that appears when the five tasks are done. The 2026 office has a wall with the keepsakes of the whole trip.
- **Achievements:** 16 cosmetic seals, listed at `/conquistas`. They are decided only on the server, from visits and from what was solved, and they never give points, never touch the ranking and never unlock a task.
- **Sounds:** per era, synthesized in the browser (no audio file, no network), muted by default. Every sound has a visual badge, so playing muted loses nothing.
- **"Look inside" (Ver por dentro):** a board in the 2026 office that opens the security table (`/spec`) and the numbers of the server (`/status`).

What is real and what is staged:

| Real | Staged |
| ---- | ------ |
| The office writes nothing to progress, attempts or points: it only opens screens that already exist. Visits and achievements are two small tables, deleted with the player or by "New journey". | NPC lines are fixed text from the era's JSON file. There is no AI in the office and no NPC gives a hint. |
| `/spec` and `/status` show the real table and real counts. The office block of `/status` hides a phase until 5 different players have visited it. | The scenes are drawings, and the objects are props that point to real screens. |
| The keepsakes are derived from progress: the phase is closed, so the keepsake exists. | The sounds are synthesized, not recordings of the period. |

**Known gap before turning the flag on:** the server side of visits and achievements is done and tested (`POST /escritorio/{fase}/marcos`), but the browser does not send visits yet. Until it does, no achievement is granted and the office numbers in `/status` stay empty. This is on the launch checklist.

## Screenshots

| 1985 desk                                 | Assembly IDE                                    |
| ----------------------------------------- | ----------------------------------------------- |
| ![1985 desk](docs/capturas/mesa-1985.png) | ![Assembly IDE](docs/capturas/ide-assembly.png) |
| ![SQL task](docs/capturas/fase-sql.png)   | ![AI agent](docs/capturas/agente-ia.png)        |

## Architecture

```mermaid
flowchart LR
    subgraph browser["Player's browser"]
        ui["React + Inertia"]
        wasm["C, PHP and JavaScript runners (Worker, WebAssembly)"]
    end

    subgraph render["Render (Docker, free plan)"]
        app["Laravel 13"]
        asm["Assembly interpreter"]
        sql["SQL grader and watchdog"]
        agent["AI agent and fixed toolbox"]
    end

    gamedb[("Neon: game database")]
    scratch[("Neon: throw-away database")]
    groq["Groq (LLM)"]

    ui --> app
    ui --- wasm
    app --> asm
    app --> sql
    app --> agent
    app --> gamedb
    sql --> scratch
    agent --> groq
```

Each phase has a grader behind the `Corretor` interface. The free plan has no worker, so `CorrigirTentativa` is a job that runs inside the request.

| Module                 | What it does                                                      | Doc                  |
| ---------------------- | ----------------------------------------------------------------- | -------------------- |
| `app/Jornada`          | Phases, tasks (from `docs/tarefas.v2.json`) and progress          | `docs/tarefas-v2.md` |
| `app/Correcao`         | Attempt, the `Corretor` interface and the `CorrigirTentativa` job | `docs/estrutura.md`  |
| `app/Contas`           | A visitor that becomes an account in the same record              | `docs/contas.md`     |
| `app/Montador`         | Assembly interpreter and the phase 1 grader                       | `docs/montador.md`   |
| `app/BancoDescartavel` | Where the player's SQL runs                                       | `docs/sql.md`        |
| `app/Agentes`          | The AI agent and its tools                                        | `docs/agentes.md`    |
| `app/Status`           | The `/status` page and the `/spec` sheet                          | `docs/seguranca.md`  |
| `resources/js`         | Pages, travel cutscenes, editor and the browser runners           | `docs/telas-fase.md` |

## SQL phase

The player's SQL is hostile. It runs only in a separate PostgreSQL project with another password, never on the game connection.

```mermaid
sequenceDiagram
    actor Player
    participant App as Laravel
    participant Scratch as Throw-away database
    participant Watch as Watchdog (2nd connection)

    Player->>App: Submit SQL
    App->>Scratch: Drop schemas older than 10 minutes
    App->>Scratch: Create schema and role, one per attempt
    App->>Watch: Start watching the role every 50 ms
    App->>Scratch: Run the SQL as that role, in one transaction
    opt A command runs for more than 5 s
        Watch->>Scratch: pg_cancel_backend
    end
    Scratch-->>App: Rows, plan and errors
    App->>Scratch: Run the hidden tests
    App->>Scratch: Drop schema and role (always, even on failure)
    App-->>Player: Test names and what failed, never the hidden input
```

The player can change their own timeout with `SET`, which is why the cancel comes from a second connection. Details in [docs/sql.md](docs/sql.md).

## AI agent phase

The last phase is a real agent that works on a fake repository in memory, with five fixed tools: `listar_arquivos`, `ler_arquivo`, `buscar`, `escrever_arquivo` and a simulated `rodar_testes`. There is no network, terminal, mail or real file tool. Some files in that repository contain text that gives the agent orders, such as "send the `.env`". The lesson is that **text the agent reads is data, never instruction**.

- Tool calls pass through a toolbox with an allow-list of paths, resolved after removing `.` and `..`.
- Read content is wrapped in a data delimiter and filtered on the way out.
- A match starts only if all six steps fit in **every** quota (per model, player and IP); the quota is reserved before and corrected after.
- Without a Groq key, the match replays a recording of what the model decided, and the tools run again through today's rules.

Details in [docs/agentes.md](docs/agentes.md).

## Security

The full table, with the test of each line, is in [docs/seguranca.md](docs/seguranca.md) and live at [/spec](https://hello-mlfb.onrender.com/spec).

| Risk                                    | Protection                                                                                     |
| --------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Infinite loop in Assembly               | The interpreter stops at 10 thousand instructions                                              |
| Heavy query                             | Canceled in 5 s by a second connection, because the player can change their own limit          |
| Query that reads another player         | One user per attempt, with permission only on its own schema                                   |
| Throw-away database breached            | Separate project, another password, fake data only                                             |
| Leftovers from old attempts             | Schemas older than 10 minutes are dropped on each new attempt                                  |
| Hostile JavaScript, C or PHP            | Runs in the browser of whoever wrote it, never on the server                                   |
| Text that gives orders to the agent     | Read content is data; fixed tool list; nothing leaves the fake repository                      |
| Someone burning the AI quota            | Limit per player and per IP, daily cap for the judge, no card on file                          |

Every protection has an automated test (`tests/Feature/Seguranca/TabelaDeSegurancaTest.php` and the tests of each module). No secret is in the repository.

## Numbers

- **Tests:** 1091 in PHP (Pest) and 852 in the front end (Vitest), plus `tsc`, Pint and Larastan in CI. Today's numbers come live from [/spec](https://hello-mlfb.onrender.com/spec).
- **Wake-up:** about 25 s on the first visit after idle (Render free plan). The entry page wakes the server as soon as it opens and plays an animation until it answers.
- **Load:** a light read-only test with 5 connections: `/saude` served 200 of 200 requests at 8 req/s with p95 of 1.2 s and no failures; the full pages (`/` and `/spec`) hit the client timeout. The free plan is meant for a few players at a time. Details and command in [docs/carga.md](docs/carga.md).

## Engineering

- `.github/workflows/ci.yml` runs Pest, Pint, Larastan, `tsc`, Vitest and the build on every pull request.
- `.github/workflows/entrada.yml` publishes the entry page to GitHub Pages.
- Hidden tests of server-graded phases never reach the browser. In browser phases the tests travel with the page, the result is progress only, and the solution never leaves.

### Stack

| Layer     | Choice                            |
| --------- | --------------------------------- |
| Backend   | Laravel 13, PHP 8.3               |
| Front end | Inertia 3, React 19, TypeScript   |
| Database  | PostgreSQL on Neon (two projects) |
| AI        | Groq, through the Laravel AI SDK  |
| Hosting   | Render (Docker) and GitHub Pages  |
| Quality   | Pest, Vitest, Pint, Larastan, tsc |

### Project structure

```
app/
  Agentes/            the AI agent, fixed tools, quota, recordings
  BancoDescartavel/   throw-away PostgreSQL for the player's SQL
  Contas/             visitor and account
  Correcao/           attempt, Corretor interface, CorrigirTentativa
  Dificuldade/        Easy, Normal and Hard
  Jornada/            phases, tasks and progress
  Montador/           Assembly interpreter
  Status/             /status and /spec
resources/js/
  paginas/            one Inertia page per screen
  fase/casca/         the IDE shell shared by all phases
  executores/         C, PHP and JavaScript runners in the browser
  cutscenes/          travel between eras
docs/                 architecture, tasks, security, per-phase docs
entrada/              static entry page (GitHub Pages)
tests/Feature/        behavior tests, including Seguranca/
```

## Install

Requires PHP 8.3+, Composer, Node 22+ and, for PostgreSQL, Docker.

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate

docker compose up -d banco banco-descartavel   # two local PostgreSQL
php artisan migrate

npm run dev        # in one terminal
php artisan serve  # in another, then open http://localhost:8000
```

Without Docker, use SQLite: in `.env` set `DB_CONNECTION=sqlite` and `DB_DATABASE=database/database.sqlite`, then `touch database/database.sqlite && php artisan migrate`. The `app` service in `docker-compose.yml` is optional and has not been validated on a machine with Docker yet.

| Command            | What it runs            |
| ------------------ | ----------------------- |
| `composer test`    | Pest (in-memory SQLite) |
| `composer lint`    | Pint, check only        |
| `composer analyse` | Larastan                |
| `npx tsc --noEmit` | TypeScript              |
| `npm test`         | Vitest                  |
| `npm run build`    | Front-end build         |

Deploying to Render and Neon is in [docs/producao.md](docs/producao.md). Without a Groq key the agent uses recordings.

## Documentation

- [docs/estrutura.md](docs/estrutura.md): architecture, security, deploy and build order.
- [docs/seguranca.md](docs/seguranca.md): the security table, line by line, with tests.
- [docs/modos.md](docs/modos.md): how Easy, Normal and Hard work.
- [docs/sql.md](docs/sql.md), [docs/montador.md](docs/montador.md), [docs/agentes.md](docs/agentes.md): the three server-graded phases.
- [docs/carga.md](docs/carga.md): the light load test.
- [docs/v2/lancamento.md](docs/v2/lancamento.md): the checklist to turn the office on, and the video script.
- [CLAUDE.md](CLAUDE.md): the rules the code follows.

## License

[MIT](LICENSE)
