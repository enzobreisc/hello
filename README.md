# hello.*

Jogo sobre a vida de dev: um PC atravessa seis épocas da programação (Assembly, C, PHP, SQL, JavaScript e Agentes de IA), com cinco tarefas em cada uma, 30 no total. Feito com Laravel 13, Inertia, React e TypeScript. As decisões estão em `CLAUDE.md` e `docs/estrutura.md`.

- **Jogar:** https://hello-mlfb.onrender.com (sem cadastro: começa como visitante)
- **Por dentro, sem jogar:** [/spec](https://hello-mlfb.onrender.com/spec) mostra as proteções de segurança, cada uma com o teste que a cobre, e os números do projeto. [/status](https://hello-mlfb.onrender.com/status) mostra o tempo de correção por fase e a cota da IA, lidos do banco na hora.

![Tela de início do hello.* em 1440 px](docs/capturas/inicio-1440.png)

## O que isto demonstra

| Área | Onde se vê no código |
| --- | --- |
| Back-end | Corretor de cada fase atrás da interface `Corretor` (`app/Correcao`); a correção roda na própria requisição, sem worker, porque o plano gratuito não tem um. |
| Segurança | Nove proteções na folha `/spec` (laço infinito, consulta pesada, banco invadido, texto que dá ordens ao agente e outras). Cada uma tem teste em `tests/Feature/Seguranca/TabelaDeSegurancaTest.php`. |
| Banco de dados | PostgreSQL em dois projetos: o banco do jogo e um banco descartável separado para o SQL do jogador, com cancelamento em 5 s (`app/BancoDescartavel`). |
| IA | Agente com ferramentas em lista fixa. O texto que ele lê é dado, nunca instrução (`app/Agentes`). |
| Front-end | React e TypeScript com Inertia; os testes de C, PHP e JavaScript rodam no navegador (`resources/js/executores`). |
| Entrega | Docker multi-etapas no Render (plano grátis), CI com testes, Pint, Larastan e tsc em cada pull request. |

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

O serviço `app` do `docker-compose.yml` é opcional (só para quem quer tudo no Docker): ele usa o `vendor/` e o `public/build` do seu computador, então rode `composer install` e `npm run build` antes. O compose ainda não foi validado em uma máquina com Docker.

Sem Docker, use SQLite: no `.env`, troque por `DB_CONNECTION=sqlite` e `DB_DATABASE=database/database.sqlite`, depois `touch database/database.sqlite && php artisan migrate`.

## Produção

O jogo sobe no Render (plano grátis) com o `Dockerfile` e o `render.yaml`, com os bancos no Neon e o e-mail pelo Resend. As variáveis de ambiente, os passos e o que confirmar no primeiro deploy estão em `docs/producao.md`. Nenhum segredo fica no repositório.

## Verificações

```bash
composer test          # Pest (usa SQLite em memória)
composer lint          # Pint, só confere
composer analyse       # Larastan
npx tsc --noEmit       # TypeScript
npm run build          # build do front
```

O CI (`.github/workflows/ci.yml`) roda as mesmas checagens em cada pull request.

## Onde fica cada coisa

- `app/Jornada`: fases, tarefas (carregadas de `docs/tarefas.v2.json`, o arquivo do modo Normal) e progresso. O arquivo vem de `HELLO_TAREFAS_ARQUIVO` (ou `config/hello.php`).
- `app/Correcao`: tentativa, interface `Corretor` e o job `CorrigirTentativa`, que roda na própria requisição.
- `app/Contas`: `Jogador`, que começa visitante e vira conta no mesmo registro, mais criar conta, entrar e sair (`docs/contas.md`).
- `app/Montador`: interpretador de Assembly e corretor da fase 1 (`docs/montador.md`).
- `app/BancoDescartavel`: o banco descartável onde o SQL do jogador roda (`docs/sql.md`).
- `app/Agentes`: o agente de IA e as ferramentas dele (`docs/agentes.md`).
- `app/Status`: a página `/status` e a folha `/spec`.
- `resources/js`: `paginas`, `componentes`, `cutscenes`, `dialogos`, `editor` e `tema`. Para trocar a cena de uma viagem, edite `resources/js/cutscenes/cenas.ts`.
