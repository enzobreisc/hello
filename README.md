# hello.*

Jogo sobre a vida de dev: um PC atravessa seis épocas da programação, com quatro tarefas em cada uma. Laravel 13, Inertia, React e TypeScript. Veja `CLAUDE.md` e `docs/estrutura.md` para as decisões.

A versão 1 está jogável de ponta a ponta com as fases de Assembly, SQL e Agentes de IA (veja `docs/qa.md` para o estado da última passada de testes).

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

- `app/Jornada`: fases, tarefas (carregadas de `docs/tarefas.json`) e progresso. O arquivo é um só e vem de `HELLO_TAREFAS_ARQUIVO` (ou `config/hello.php`).
- `app/Correcao`: tentativa, interface `Corretor` e o job `CorrigirTentativa`, que roda na própria requisição.
- `app/Contas`: `Jogador`, que começa visitante e vira conta no mesmo registro, mais criar conta, entrar e sair (`docs/contas.md`).
- `app/Montador`, `app/BancoDescartavel`, `app/Agentes`: esqueletos vazios das próximas etapas.
- `resources/js`: `paginas`, `componentes`, `cutscenes`, `dialogos`, `editor` e `tema`. Para trocar a cena de uma viagem, edite `resources/js/cutscenes/cenas.ts`.
