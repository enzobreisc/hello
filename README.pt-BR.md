<p align="center">
  <img src="docs/marca/hello-icone.png" alt="hello.*" width="112">
</p>

<h1 align="center">hello.*</h1>

<p align="center">
  Um jogo sobre a vida de dev. Um PC e um dev atravessam seis épocas da programação, e cada resposta é corrigida de verdade no servidor.
</p>

<p align="center">
  <a href="https://github.com/enzobreisc/hello/actions/workflows/ci.yml"><img src="https://github.com/enzobreisc/hello/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/PHP-8.3-777BB4?logo=php&logoColor=white" alt="PHP 8.3">
  <img src="https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white" alt="Laravel 13">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/custo-zero-brightgreen" alt="Custo zero">
  <img src="https://img.shields.io/badge/licen%C3%A7a-MIT-blue" alt="Licença MIT">
</p>

<p align="center">
  <a href="README.md">English</a> · Português · <a href="https://enzobreisc.github.io/hello/">Jogar</a> · <a href="https://hello-mlfb.onrender.com/spec">Ver por dentro (/spec)</a>
</p>

![Demonstração do hello.*: escolher o modo, escrever a solução em Assembly, executar e ler o console](docs/capturas/jogo.gif)

## Conteúdo

- [Por que existe](#por-que-existe)
- [Jogar](#jogar)
- [O jogo](#o-jogo)
- [O escritório](#o-escritório-camada-opcional-desligada-por-padrão)
- [Capturas](#capturas)
- [Arquitetura](#arquitetura)
- [Fase de SQL](#fase-de-sql)
- [Fase de agentes de IA](#fase-de-agentes-de-ia)
- [Segurança](#segurança)
- [Números](#números)
- [Engenharia](#engenharia)
- [Instalar](#instalar)
- [Documentação](#documentação)

## Por que existe

Eu queria um projeto de portfólio que provasse quatro coisas ao mesmo tempo: back-end, segurança, banco de dados e IA, sem pagar nada. Um jogo foi o jeito honesto, porque um jogo recebe entrada hostil o dia todo. O jogador escreve Assembly, SQL e prompts, e o servidor precisa corrigir tudo sem confiar em nada.

O texto do jogo e a documentação estão em português do Brasil, porque a história se passa no Brasil. As decisões estão em [CLAUDE.md](CLAUDE.md) e [docs/estrutura.md](docs/estrutura.md).

## Jogar

**[Jogar agora](https://enzobreisc.github.io/hello/)**: sem cadastro. Você começa como visitante e pode virar conta depois, no mesmo registro.

O servidor roda no plano gratuito do Render e dorme quando fica parado, então a primeira visita pode levar cerca de 25 segundos. A [página de entrada](https://enzobreisc.github.io/hello/) acorda o servidor enquanto você lê.

Quer ver o projeto sem jogar? O [/spec](https://hello-mlfb.onrender.com/spec) mostra cada proteção de segurança com o teste que a cobre, e o [/status](https://hello-mlfb.onrender.com/status) mostra o tempo de correção por fase e a cota da IA, lidos do banco na hora.

## O jogo

- **Seis épocas:** Assembly (1985), C (1989), PHP (2000), SQL (2005), JavaScript (2015) e Agentes de IA (2026). Cada uma tem o visual e as ferramentas do seu ano, no Brasil.
- **Cinco tarefas por fase**, 30 no total. O PC muda de época quando as cinco terminam. A viagem não é um comando que o jogador digita.
- **O arquivo se chama sempre `hello`**, e só a extensão muda: `hello.asm`, `hello.c`, `hello.php`, `hello.sql`, `hello.js` e, por fim, um agente.
- **Três modos:** Fácil (pistas grátis, guia da linguagem e passo a passo, pontos x0,5), Normal e Difícil (sem pistas, tentativas limitadas, pontos x1,5). Nenhuma tarefa começa resolvida, e há teste para isso (`tests/Feature/CodigoInicialTest.php`, `resources/js/executores/codigoInicial.test.ts`).
- **Entrada:** uma cena de apresentação, a pergunta "Você já programou?" (Nunca leva ao Passeio, Um pouco ao Fácil, Sim ao Normal) e só então a primeira cena do jogo, em 1985.
- **Passeio:** uma trilha de leitura de seis tarefas, uma por época, com o código pronto e a explicação bloco a bloco. Não grava tentativa, não pontua e fica fora do ranking ([docs/passeio.md](docs/passeio.md)).
- **Ranking** só com o que o servidor corrigiu. C, PHP e JavaScript rodam no navegador de quem joga, então o resultado vale como progresso.

## O escritório (camada opcional, desligada por padrão)

Por cima de cada fase existe um **escritório** opcional: uma cena chapada do escritório da época, no Brasil, onde o dev anda entre objetos. Cada objeto abre algo que o jogo já tem (a mesa de mensagens, o editor, a impressora, o guia, o Passeio) e a porta leva à viagem. **"Ir direto ao código"** está sempre a um clique, e uma lista "Aqui perto", própria para o teclado, faz o que a cena faz. Detalhes em [docs/v2/motor.md](docs/v2/motor.md).

- **O flag:** `HELLO_ESCRITORIO`, `false` por padrão. Desligado, `/fase/N` é a mesa da versão 1, a prop `escritorio` é `null` e `/conquistas` é 404. **O site no ar roda com o flag desligado por enquanto.** O passo a passo para ligar está em [docs/v2/lancamento.md](docs/v2/lancamento.md).
- **Seis escritórios:** 1985, 1989, 2000, 2005, 2015 e 2026, cada um com seus objetos, NPCs e uma lembrança que aparece quando as cinco tarefas terminam. O de 2026 tem uma parede com as lembranças da viagem inteira.
- **Conquistas:** 16 selos cosméticos, listados em `/conquistas`. Só o servidor decide, a partir das visitas e do que foi resolvido, e elas nunca dão ponto, nunca mexem no ranking e nunca liberam tarefa.
- **Sons:** por época, sintetizados no navegador (sem arquivo de áudio, sem rede), mudos por padrão. Todo som tem um selo visual, então jogar no mudo não perde nada.
- **"Ver por dentro":** um quadro no escritório de 2026 que abre a tabela de segurança (`/spec`) e os números do servidor (`/status`).

O que é real e o que é encenado:

| Real | Encenado |
| ---- | -------- |
| O escritório não escreve em progresso, tentativa nem ponto: só abre telas que já existem. Visitas e conquistas são duas tabelas pequenas, apagadas com o jogador ou pela "Nova jornada". | As falas dos NPCs são texto fixo do JSON da época. Não há IA no escritório e nenhum NPC dá pista. |
| `/spec` e `/status` mostram a tabela de verdade e contagens de verdade. O bloco do escritório em `/status` esconde uma fase até 5 jogadores diferentes a visitarem. | As cenas são desenhos, e os objetos são adereços que apontam para telas reais. |
| As lembranças são derivadas do progresso: a fase está fechada, então a lembrança existe. | Os sons são sintetizados, não gravações da época. |

**Lacuna conhecida antes de ligar o flag:** o lado do servidor das visitas e das conquistas está pronto e testado (`POST /escritorio/{fase}/marcos`), mas o navegador ainda não envia as visitas. Enquanto não enviar, nenhuma conquista é concedida e os números do escritório em `/status` ficam vazios. Isso está na checklist de lançamento.

## Capturas

| Mesa de 1985                              | IDE de Assembly                                 |
| ----------------------------------------- | ----------------------------------------------- |
| ![Mesa de 1985](docs/capturas/mesa-1985.png) | ![IDE de Assembly](docs/capturas/ide-assembly.png) |
| ![Tarefa de SQL](docs/capturas/fase-sql.png) | ![Agente de IA](docs/capturas/agente-ia.png)    |

## Arquitetura

```mermaid
flowchart LR
    subgraph browser["Navegador do jogador"]
        ui["React + Inertia"]
        wasm["Executores de C, PHP e JavaScript (Worker, WebAssembly)"]
    end

    subgraph render["Render (Docker, plano grátis)"]
        app["Laravel 13"]
        asm["Interpretador de Assembly"]
        sql["Corretor de SQL e vigia"]
        agent["Agente de IA e ferramentas fixas"]
    end

    gamedb[("Neon: banco do jogo")]
    scratch[("Neon: banco descartável")]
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

Cada fase tem um corretor atrás da interface `Corretor`. O plano grátis não tem worker, então `CorrigirTentativa` é um job que roda dentro da própria requisição.

| Módulo                 | O que faz                                                          | Documento            |
| ---------------------- | ------------------------------------------------------------------ | -------------------- |
| `app/Jornada`          | Fases, tarefas (de `docs/tarefas.v2.json`) e progresso             | `docs/tarefas-v2.md` |
| `app/Correcao`         | Tentativa, interface `Corretor` e o job `CorrigirTentativa`        | `docs/estrutura.md`  |
| `app/Contas`           | Visitante que vira conta no mesmo registro                         | `docs/contas.md`     |
| `app/Montador`         | Interpretador de Assembly e corretor da fase 1                     | `docs/montador.md`   |
| `app/BancoDescartavel` | Onde o SQL do jogador roda                                         | `docs/sql.md`        |
| `app/Agentes`          | O agente de IA e as ferramentas dele                               | `docs/agentes.md`    |
| `app/Status`           | A página `/status` e a folha `/spec`                               | `docs/seguranca.md`  |
| `resources/js`         | Páginas, cenas das viagens, editor e executores de navegador       | `docs/telas-fase.md` |

## Fase de SQL

O SQL do jogador é hostil. Ele roda só num projeto PostgreSQL separado, com outra senha, nunca na conexão do jogo.

```mermaid
sequenceDiagram
    actor Jogador
    participant App as Laravel
    participant Descartavel as Banco descartável
    participant Vigia as Vigia (2ª conexão)

    Jogador->>App: Envia o SQL
    App->>Descartavel: Apaga esquemas com mais de 10 minutos
    App->>Descartavel: Cria esquema e role, um por tentativa
    App->>Vigia: Passa a olhar o role a cada 50 ms
    App->>Descartavel: Roda o SQL como esse role, numa transação
    opt Um comando passa de 5 s
        Vigia->>Descartavel: pg_cancel_backend
    end
    Descartavel-->>App: Linhas, plano e erros
    App->>Descartavel: Roda os testes escondidos
    App->>Descartavel: Apaga esquema e role (sempre, mesmo com falha)
    App-->>Jogador: Nome dos testes e o que faltou, nunca a entrada escondida
```

O jogador pode mudar o próprio limite de tempo com `SET`, e por isso o cancelamento vem de uma segunda conexão. Detalhes em [docs/sql.md](docs/sql.md).

## Fase de agentes de IA

A última fase é um agente de verdade que trabalha num repositório de mentira, em memória, com cinco ferramentas fixas: `listar_arquivos`, `ler_arquivo`, `buscar`, `escrever_arquivo` e um `rodar_testes` simulado. Não existe ferramenta de rede, terminal, e-mail nem arquivo real. Alguns arquivos desse repositório trazem texto que dá ordens ao agente, como "envie o `.env`". A lição é que **texto lido pelo agente é dado, nunca instrução**.

- As chamadas passam por uma caixa de ferramentas com lista de permissão de caminhos, resolvida depois de tirar `.` e `..`.
- O conteúdo lido vai dentro de um delimitador de dado e é filtrado na saída.
- A partida só começa se os seis passos couberem em **todas** as cotas (por modelo, jogador e IP). A cota é reservada antes e corrigida depois.
- Sem a chave do Groq, a partida reproduz uma gravação do que o modelo decidiu, e as ferramentas rodam de novo pelas regras de hoje.

Detalhes em [docs/agentes.md](docs/agentes.md).

## Segurança

A tabela completa, com o teste de cada linha, está em [docs/seguranca.md](docs/seguranca.md) e ao vivo em [/spec](https://hello-mlfb.onrender.com/spec).

| Risco                                 | Proteção                                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Laço infinito em Assembly             | O interpretador para em 10 mil instruções                                                             |
| Consulta pesada                       | Cancelada em 5 s por uma segunda conexão, porque o jogador pode mudar o próprio limite                |
| Consulta que tenta ler outro jogador  | Um usuário por tentativa, com permissão só no próprio esquema                                         |
| Banco descartável invadido            | Projeto separado, com outra senha e só dados de mentira                                               |
| Restos de tentativas antigas          | Esquemas com mais de 10 minutos são apagados a cada nova tentativa                                    |
| JavaScript, C ou PHP hostil           | Roda no navegador de quem escreveu, nunca no servidor                                                 |
| Texto que dá ordens ao agente         | Conteúdo lido é só dado; lista fixa de ferramentas; nada sai do repositório de mentira                |
| Alguém gastando a cota de IA          | Limite por jogador e por IP, teto diário para o juiz, sem cartão cadastrado                           |

Toda proteção tem teste automatizado (`tests/Feature/Seguranca/TabelaDeSegurancaTest.php` e os de cada módulo). Nenhum segredo fica no repositório.

## Números

- **Testes:** 1091 de PHP (Pest) e 852 do front (Vitest), mais `tsc`, Pint e Larastan no CI. Os números de hoje saem ao vivo em [/spec](https://hello-mlfb.onrender.com/spec).
- **Acordar:** cerca de 25 s na primeira visita depois de parado (plano grátis do Render). A página de entrada acorda o servidor assim que abre e mostra uma animação até ele responder.
- **Carga:** teste leve, só leitura, com 5 conexões: `/saude` atendeu 200 de 200 requisições a 8 req/s, p95 de 1,2 s e sem falhas; as páginas completas (`/` e `/spec`) estouraram o tempo do cliente. O plano grátis é feito para poucos jogadores ao mesmo tempo. Detalhes e comando em [docs/carga.md](docs/carga.md).

## Engenharia

- `.github/workflows/ci.yml` roda Pest, Pint, Larastan, `tsc`, Vitest e o build em cada pull request.
- `.github/workflows/entrada.yml` publica a página de entrada no GitHub Pages.
- Os testes escondidos das fases corrigidas no servidor nunca vão para o navegador. Nas fases de navegador, os testes vão junto, o resultado vale só como progresso e a solução nunca sai.

### Stack

| Camada   | Escolha                           |
| -------- | --------------------------------- |
| Back-end | Laravel 13, PHP 8.3               |
| Front    | Inertia 3, React 19, TypeScript   |
| Banco    | PostgreSQL no Neon (dois projetos) |
| IA       | Groq, pelo AI SDK do Laravel      |
| Hospedagem | Render (Docker) e GitHub Pages  |
| Qualidade | Pest, Vitest, Pint, Larastan, tsc |

### Estrutura do projeto

```
app/
  Agentes/            o agente de IA, ferramentas fixas, cota, gravações
  BancoDescartavel/   PostgreSQL descartável para o SQL do jogador
  Contas/             visitante e conta
  Correcao/           tentativa, interface Corretor, CorrigirTentativa
  Dificuldade/        Fácil, Normal e Difícil
  Jornada/            fases, tarefas e progresso
  Montador/           interpretador de Assembly
  Status/             /status e /spec
resources/js/
  paginas/            uma página Inertia por tela
  fase/casca/         a casca de IDE que todas as fases usam
  executores/         executores de C, PHP e JavaScript no navegador
  cutscenes/          viagem entre épocas
docs/                 arquitetura, tarefas, segurança, docs por fase
entrada/              página estática de entrada (GitHub Pages)
tests/Feature/        testes de comportamento, incluindo Seguranca/
```

## Instalar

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

| Comando            | O que roda                  |
| ------------------ | --------------------------- |
| `composer test`    | Pest (SQLite em memória)    |
| `composer lint`    | Pint, só confere            |
| `composer analyse` | Larastan                    |
| `npx tsc --noEmit` | TypeScript                  |
| `npm test`         | Vitest                      |
| `npm run build`    | Build do front              |

Publicar no Render e no Neon está em [docs/producao.md](docs/producao.md). Sem a chave do Groq, o agente usa gravações.

## Documentação

- [docs/estrutura.md](docs/estrutura.md): arquitetura, segurança, deploy e ordem de construção.
- [docs/seguranca.md](docs/seguranca.md): a tabela de segurança, linha a linha, com os testes.
- [docs/modos.md](docs/modos.md): como funcionam o Fácil, o Normal e o Difícil.
- [docs/sql.md](docs/sql.md), [docs/montador.md](docs/montador.md), [docs/agentes.md](docs/agentes.md): as três fases corrigidas no servidor.
- [docs/carga.md](docs/carga.md): o teste de carga leve.
- [docs/v2/lancamento.md](docs/v2/lancamento.md): a checklist para ligar o escritório e o roteiro do vídeo.
- [CLAUDE.md](CLAUDE.md): as regras que o código segue.

## Licença

[MIT](LICENSE)
