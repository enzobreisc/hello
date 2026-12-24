# hello.\*: produção no Render (plano grátis)

Este arquivo diz como o jogo sobe no Render, quais variáveis de ambiente existem e o que confirmar antes de publicar. A visão de custo e de serviços está em `docs/estrutura.md`, seção Deploy.

## O que está no repositório

| Arquivo | Para quê |
| --- | --- |
| `Dockerfile` | Três etapas: o front (`npm run build:producao`, com o PHP em WebAssembly), as dependências do PHP sem as de desenvolvimento e a imagem final com PHP-FPM e nginx. |
| `.dockerignore` | Deixa fora o `.env`, `vendor/`, `node_modules/`, testes e as telas do protótipo. Mantém `docs/` inteiro: dialogos, dificuldade, mensagens e `tarefas.v2.json` são lidos em tempo de execução. |
| `docker/entrypoint.sh` | No start: grava a config do nginx com a porta do Render, roda `config:cache` e `migrate --force`, sobe o PHP-FPM e o nginx. |
| `docker/nginx.conf`, `docker/fpm-pool.conf`, `docker/php.ini` | Configurações do servidor. Sem `route:cache`: o projeto não suporta (`docs/seguranca.md`, seção 4). |
| `render.yaml` | Blueprint de um serviço web Docker, plano `free`, `branch: main`, verificação em `/saude`. Os segredos ficam com `sync: false`: você preenche no painel. |

Não há worker. `CorrigirTentativa` roda na própria requisição, como em `docs/estrutura.md`.

## Passos para publicar

1. **Neon, dois projetos.** Um para o jogo e um para o banco descartável. Use a conexão **direta** nos dois (o endereço sem `-pooler`). O pooler do Neon não foi testado com este projeto, e o banco descartável depende de `SET`, de papéis por tentativa e do cancelamento por uma segunda conexão.
2. **Chave da aplicação.** Gere com `php artisan key:generate --show` em uma máquina local e cole em `APP_KEY` no painel. Não grave a chave no repositório.
3. **Render.** Crie um Blueprint a partir do repositório (ele lê `render.yaml`) e preencha as variáveis marcadas como `sync: false`.
4. **`APP_URL`** recebe a URL pública do serviço no Render. Os links de "Esqueci a senha" usam esse valor.
5. **Resend.** Verifique um domínio antes de usar `MAIL_FROM_ADDRESS`. Sem domínio verificado, o Resend só entrega para o dono da conta.
6. **Primeiro deploy.** Veja os logs: as migrações devem rodar sem erro. Depois confira que `request()->ip()` mostra o IP do jogador, e não o do proxy (`docs/seguranca.md`, seção 4).

## Variáveis de ambiente

Valores de exemplo não são segredos. Quem não tem valor aqui deve ser preenchido com o dado da conta correspondente.

| Variável | Valor de produção | Obrigatória | Observação |
| --- | --- | --- | --- |
| `APP_KEY` | gerada com `php artisan key:generate --show` | sim | Segredo. Trocá-la derruba as sessões. |
| `APP_URL` | URL pública do Render | sim | Usada nos links de e-mail. |
| `APP_ENV` | `production` | sim | |
| `APP_DEBUG` | `false` | sim | Com `true`, erros técnicos vazam para o jogador. |
| `APP_NAME` | `hello.*` | não | |
| `LOG_CHANNEL` | `stderr` | sim | O Render mostra o stderr nos logs. |
| `LOG_LEVEL` | `info` | não | |
| `DB_CONNECTION` | `pgsql` | sim | |
| `DB_URL` | string de conexão do painel do Neon, projeto do jogo | sim | Inclui usuário e senha. Use `sslmode=require`. Segredo. |
| `DB_SSLMODE` | `require` | sim | Reforça o TLS, caso a string não traga o parâmetro. |
| `DB_DESCARTAVEL_HOST` | host direto do Neon, projeto descartável | sim | |
| `DB_DESCARTAVEL_PORT` | `5432` | sim | |
| `DB_DESCARTAVEL_DATABASE` | nome do banco no projeto descartável | sim | |
| `DB_DESCARTAVEL_USERNAME` | papel dono do banco descartável | sim | Precisa poder criar papéis e esquemas. Ver "Confirmar antes de publicar". |
| `DB_DESCARTAVEL_PASSWORD` | senha desse papel | sim | Segredo. Outra senha que a do jogo. |
| `DB_DESCARTAVEL_SSLMODE` | `require` | sim | |
| `SESSION_DRIVER` | `database` | sim | Sessão no banco do jogo. |
| `SESSION_SECURE_COOKIE` | `true` | sim | Cookies só vão por HTTPS. |
| `CACHE_STORE` | `database` | sim | Contadores dos limites de uso. |
| `QUEUE_CONNECTION` | `sync` | sim | Sem worker: a correção roda na requisição. |
| `MAIL_MAILER` | `resend` | sim | O Render grátis bloqueia SMTP de saída. |
| `RESEND_API_KEY` | chave da API do Resend | sim | Segredo. O `config/services.php` lê esse nome. |
| `MAIL_FROM_ADDRESS` | endereço de um domínio verificado no Resend | sim | Sem domínio verificado, o envio falha ou só chega ao dono da conta. |
| `MAIL_FROM_NAME` | `hello.*` | não | |
| `AI_PROVIDER` | `groq` | sim | |
| `GROQ_API_KEY` | chave do Groq | sim | Segredo. Sem ela, a fase de IA reproduz a gravação e avisa o jogador. |
| `AGENTES_MODELO` | vazio | não | Vazio usa o padrão do provedor (`docs/agentes.md`). |
| `AGENTES_COTA_GLOBAL`, `AGENTES_COTA_JOGADOR`, `AGENTES_COTA_IP` | `100`, `24`, `36` (padrões) | não | Ver `docs/agentes.md`. Não suba acima do limite gratuito do Groq. |
| `HELLO_FASES_ATIVAS` | vazio, ou `1,4,6` | não | Vazio liga as seis fases (padrão). `1,4,6` é a rota da versão 1. |
| `HELLO_TAREFAS_ARQUIVO` | vazio | não | Padrão `docs/tarefas.v2.json`. |
| `HELLO_SQL_TEMPO_MS`, `HELLO_SQL_TEMPO_TOTAL_MS` | vazio | não | Limites da fase de SQL (`docs/sql.md`). Os padrões são 5 s por comando e 60 s por correção. |
| `PORT` | definida pelo Render | sim | O `entrypoint.sh` usa para o nginx. Não precisa cadastrar. |

**Nunca** use `HELLO_EXIGIR_DESCARTAVEL` em produção: ela só existe para o CI, para que o teste do banco descartável falhe em vez de pular.

As variáveis do `.env.example` que não aparecem aqui (Redis, Memcached, AWS, Pusher) não são usadas em produção.

## Confirmar antes de publicar

- **Papel do banco descartável.** O módulo `BancoDescartavel` cria um papel e um esquema por tentativa, e apaga os restos. O papel de `DB_DESCARTAVEL_USERNAME` precisa poder fazer isso (no CI, ele é criado com `CREATEROLE`). Confirme no Neon, com uma tentativa de SQL no primeiro deploy.
- **Pooler.** Os dois bancos usam conexão direta. Não troque para o pooler sem refazer os testes de ataque (`docs/seguranca.md`).
- **Cota por IP.** Com o proxy confiável, o limite por IP separa jogadores. Vale conferir com dois navegadores em redes diferentes.
- **Esqueci a senha.** Enviar um e-mail real pelo Resend, conferir caixa de entrada e spam. A igualdade de tempo entre conta existente e inexistente depende de o PHP-FPM fechar a resposta antes do envio (`fastcgi_finish_request`). Isso não foi medido.

## Verificar localmente

```bash
npm ci && npm run build:producao          # front e PHP em WebAssembly, com a conferência do sha256
docker build -t hello .                   # imagem (exige Docker)
```

Para rodar a imagem, passe as variáveis acima com `-e` (use `--env-file` com um arquivo fora do repositório).

Não rode `php artisan route:cache` nem grave `config:cache` no build: a config cacheada guarda os valores do build, e o `config:cache` do start é o que vale.

## O que não foi verificado nesta etapa

- O `docker build` e o contêiner: não havia Docker na máquina de desenvolvimento. A configuração do nginx e do PHP-FPM não foi executada.
- O deploy no Render, a criação dos bancos no Neon, o envio pelo Resend e a chamada real ao Groq.
- O custo: a conta gratuita do Neon, do Resend e do Render foi conferida só na documentação, sem cadastro.
