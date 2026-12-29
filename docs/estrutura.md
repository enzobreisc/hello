# hello.\*: estrutura técnica

22 de dezembro de 2026

O hello.\* é um projeto Laravel que custa **zero por mês** para manter no ar, sem cartão cadastrado em nenhum serviço.

## Decisões principais

- **Laravel 13 cuida de todo o servidor:** páginas, contas, correção das tarefas e agentes de IA.
- **O interpretador de Assembly é escrito em PHP.** Ele devolve cada passo da execução, e o navegador só reproduz. Existe uma única versão das regras.
- **O SQL do jogador roda em outro banco**, com outra senha. Se alguém escapar dos limites, não encontra os dados do jogo.
- **O jogo tem as seis fases, entregues juntas.** Assembly, SQL e IA são corrigidas no servidor e contam para o ranking. C, PHP e JavaScript rodam no navegador do jogador: o resultado conta para o progresso, mas não para o ranking.
- **A espera do servidor gratuito vira cena.** A abertura do jogo roda em uma página estática enquanto o Laravel acorda.

## Visão geral

*Diagrama: O SQL do jogador roda longe do banco do jogo (arquitetura do hello.\*: navegador, página de entrada, Laravel, bancos e IA)*

Navegador do jogador · React com Inertia: telas, editor, cutscenes e reprodução dos passos\
Entrada · GitHub Pages · menu e abertura, sem espera\
Laravel · Render · contas, interpretador de Assembly e correção das tarefas\
Neon · banco do jogo · jogadores e progresso\
Neon · banco descartável · um esquema por tentativa\
Groq · modelo usado pelo agente\
acorda o servidor\
projetos e senhas diferentes: um não enxerga o outro

Tudo no servidor é um único Laravel em um contêiner Docker. Se um serviço gratuito acabar, o mesmo contêiner sobe em outro lugar.

## Laravel: módulos

O código se divide por assunto do jogo, e cada módulo só conversa com os outros por classes públicas.

| Módulo | O que faz | Principais classes |
| --- | --- | --- |
| Jornada | Fases, tarefas, ordem e progresso | `Fase`, `Tarefa`, `Progresso` |
| Correcao | Recebe a tentativa, escolhe o corretor e grava o resultado | `Tentativa`, `CorrigirTentativa` (job), `Corretor` (interface) |
| Montador | Interpretador de Assembly | `Lexer`, `Parser`, `Maquina`, `Traco` |
| BancoDescartavel | Cria, usa e apaga o banco de cada tentativa | `Esquema`, `ExecutorSql`, `PlanoDeConsulta` |
| Agentes | Fase de IA e avaliação | `AgenteDeCodigo`, `Ferramentas`, `Avaliacao` |
| Contas | Visitante, login e ranking | `Jogador`, `Ranking` |

**Front-end:** React com TypeScript, ligado ao Laravel pelo Inertia. As telas, o editor e as cutscenes ficam no navegador. Na versão 1, nenhuma regra de correção fica lá.

**Do clique ao resultado:**

1. O jogador clica em executar, e `POST /tarefas/{tarefa}/tentativas` grava a tentativa.
2. O job `CorrigirTentativa` chama o corretor daquela fase e roda na própria requisição, porque o plano gratuito não oferece worker.
3. O corretor roda o exemplo e os testes escondidos.
4. A resposta volta com o resultado e os passos. Na fase de IA, ela chega aos poucos, por streaming.

Como a correção já é um job, passar para uma fila de verdade depois é só mudar a configuração.

Na versão 1, os testes escondidos nunca vão para o navegador. O jogador vê só o nome do teste e se passou.

## Como cada fase roda

Cada fase tem um corretor próprio atrás da mesma interface, então incluir uma fase nova não muda as outras.

| Fase | Época | Onde roda | Limites | Corrigida |
| --- | --- | --- | --- | --- |
| 1 · Assembly | 1985 | Interpretador em PHP, no Laravel | 10 mil instruções, 64 KB de memória simulada | Servidor |
| 2 · C | 1989 | Navegador, com WebAssembly | 2 s | Navegador |
| 3 · PHP | 2000 | Navegador, com WebAssembly | 2 s | Navegador |
| 4 · SQL | 2005 | PostgreSQL descartável, separado do banco do jogo | 5 s por comando, 5 conexões | Servidor |
| 5 · JavaScript | 2015 | Navegador, em um Web Worker | 2 s, sem acesso à página | Navegador |
| 6 · Agentes de IA | 2026 | Laravel, com o [AI SDK](https://laravel.com/docs/13.x/ai-sdk) | 6 passos por partida e cota diária | Servidor |

### Assembly

O interpretador entende só as instruções que as quatro tarefas usam: `MOV`, `XCHG`, `ADD`, `INC`, `DEC`, `MUL`, `DIV`, `XOR`, `OR`, `CMP`, NOP, saltos, `LOOP`, `PUSH`, `POP`, `CALL`, `RET` e `INT 21h` para imprimir e encerrar. Entende também as diretivas SEGMENT, PROC, DB, DW e EQU. O resultado é uma lista com o que mudou a cada passo. Com ela, o jogador avança e volta na execução sem falar com o servidor.

### SQL

Cada tentativa recebe um esquema próprio no PostgreSQL, com um usuário que só enxerga aquele esquema. Tudo é apagado no fim. A tela da fase hoje mostra comandos do MySQL e precisa passar para PostgreSQL, que também já existia em 2005.

- **Relatório:** compara as linhas devolvidas com o esperado, em dados que o jogador não viu.
- **Consulta lenta:** confere se o plano do `EXPLAIN` passou a usar o índice. A tela fala em 1,2 milhão de linhas, mas 50 mil bastam para o teste e cabem no plano gratuito.
- **Venda em dobro:** o Laravel abre 5 conexões, tenta 20 compras do mesmo produto e exige uma só venda confirmada.

### Agentes de IA

O agente é real, mas trabalha em um repositório de mentira guardado em memória. As ferramentas dele só leem e escrevem ali.

A cota gratuita do Groq é de [100 pedidos por dia por modelo](https://klymentiev.com/blog/groq-api-free-tier). Com 6 passos por partida, são cerca de 16 partidas ao vivo por dia. Depois disso, o jogo usa execuções gravadas e avisa o jogador, então a fase continua jogável.

### Fases de navegador (C, PHP e JavaScript)

C, PHP e JavaScript rodam no navegador do próprio jogador, sem custo e sem risco para o servidor. Em troca, o servidor não confirma o resultado, então essas fases contam para o progresso, mas não para o ranking.

O código de 2000 usa funções como `mysql_query`, que o PHP atual não tem. O jogo precisa trazer versões próprias dessas funções.

## Banco de dados

O banco do jogo é PostgreSQL e guarda só o que o jogador produz. As tarefas, os testes e as docs ficam em arquivos no repositório, para terem histórico e revisão.

| Tabela | Guarda | Regras |
| --- | --- | --- |
| `jogadores` | Nome, e-mail e senha, vazios para visitante | E-mail único |
| `tentativas` | Jogador, tarefa, versão da tarefa, código, situação e duração | Chave única por envio, para clique duplo não contar duas vezes |
| `resultados` | Um registro por teste: nome, se passou e a mensagem | Ligado à tentativa |
| `progressos` | Tarefa concluída e a melhor tentativa | Um por jogador e tarefa |
| `usos_ia` | Modelo, tokens, passos e custo | Ligado à tentativa |

O índice principal é `tentativas (jogador_id, tarefa, criado_em)`, que atende o histórico. O ranking sai de `progressos`.

O visitante joga sem cadastro. Se criar conta depois, o mesmo registro de `jogadores` recebe e-mail e senha, e nada se perde.

## Segurança

A regra é tratar todo código, consulta ou texto de fora como hostil, e manter o que o jogador executa longe dos dados do jogo.

| Risco | Proteção |
| --- | --- |
| Laço infinito em Assembly | O interpretador para em 10 mil instruções |
| Consulta pesada | Cancelada em 5 s por uma segunda conexão, porque o jogador pode mudar o próprio limite |
| Consulta que tenta ler outro jogador | Um usuário por tentativa, com permissão só no próprio esquema |
| Banco descartável invadido | Projeto separado, com outra senha e só dados de mentira |
| Restos de tentativas antigas | Limpeza de esquemas com mais de 10 minutos a cada nova tentativa |
| JavaScript, C ou PHP hostil | Roda no navegador de quem escreveu, nunca no servidor |
| Texto que dá ordens ao agente | Conteúdo lido é só dado, as ferramentas têm lista fixa e nada sai do repositório de mentira |
| Alguém gastando a cota de IA | Limite por jogador e por IP. Sem cartão cadastrado, não há cobrança possível |

Cada linha desta tabela vira um teste automatizado. Os ataques que passarem ficam na suíte para sempre.

## Deploy

Cinco serviços gratuitos sustentam o jogo, e nenhum deles pede cartão. Limites conferidos em 22 de dezembro de 2026.

| Parte | Onde | Limite gratuito |
| --- | --- | --- |
| Laravel | [Render](https://render.com/docs/free) | 750 horas por mês. Dorme após 15 min sem uso e leva cerca de 1 min para acordar |
| Banco do jogo | [Neon](https://neon.com/faqs/free-plan-limits-and-quotas) | 1 GB e 100 horas de computação por mês, sem prazo |
| Banco descartável | Neon, em outro projeto | O mesmo limite, contado à parte |
| Agente de IA | [Groq](https://klymentiev.com/blog/groq-api-free-tier) | 10 pedidos por minuto e 100 por dia, por modelo |
| Página de entrada | GitHub Pages | Gratuito para repositório público |

**Como esconder o minuto de espera:** quem abre o link cai na página de entrada, que nunca dorme. Ela chama o Laravel na mesma hora, mostra o menu. Ao jogar, o fluxo é: **introdução** (`/introducao`, cena curta fora das telas de época, só no primeiro acesso) → **escolha do modo** (`/modo`, "Você já programou?") → **abertura** de 1984/1985 (`/abertura`) → `/fase/1`. A escolha "Nunca" leva ao Passeio, que não passa pela abertura. Quem já tem conta ou progresso pula a introdução e segue para o ponto atual (`OndeContinuar`). Se o servidor ainda não respondeu, aparece um PC antigo ligando e contando a memória.

**Por que não usar o PostgreSQL do Render:** o gratuito expira 30 dias depois de criado. O do Neon não tem prazo.

**Se você tiver CNPJ:** a [Oracle Cloud](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) oferece dois servidores gratuitos, com 12 GB de memória no total, que não dormem por falta de acesso. Dá para ter fila e contêineres isolados. Hoje o cadastro no Brasil [só aceita empresa](https://community.oracle.com/customerconnect/discussion/985717/free-tier-signup-in-brazil-only-corporate-customer-type-individual-missing), e a Oracle pode recolher servidores ociosos.

**Endereço:** o Render e o GitHub Pages dão um subdomínio grátis. O [pacote de estudante do GitHub](https://perkstack.co/blog/github-student-pack-guide) inclui um domínio, mas a renovação é paga. Sem renovar, o jogo continua no subdomínio.

**O risco desta escolha:** planos gratuitos mudam sem aviso. O contêiner Docker e o PostgreSQL padrão deixam a mudança simples, e o vídeo no README mostra o jogo mesmo com tudo fora do ar.

### Ambientes

| Ambiente | Laravel | Bancos |
| --- | --- | --- |
| Local | Docker Compose | Dois PostgreSQL no Compose |
| Teste | GitHub Actions, a cada pull request | Dois PostgreSQL temporários |
| Produção | Render, a partir da `main` | Dois projetos no Neon |

## CI/CD, testes e monitoramento

Nada chega à produção sem passar pelo GitHub Actions, gratuito para repositório público.

1. **A cada pull request:** Pint, Larastan, checagem do TypeScript e Pest.
2. **Interpretador:** cada instrução tem teste próprio, e os quatro programas do jogo precisam terminar com os registradores esperados.
3. **Banco descartável:** os ataques da seção de segurança rodam contra um PostgreSQL de verdade.
4. **Agentes:** os testes comuns usam as [respostas simuladas do AI SDK](https://laravel.com/docs/13.x/ai-sdk). A avaliação com modelo real roda uma vez por semana, dentro da cota gratuita.
5. **Jogo inteiro:** um teste no navegador vai da tela inicial até a primeira tarefa concluída.
6. **Ao entrar na `main`:** o Render publica o Laravel, e o Actions publica a página de entrada.

**O que acompanhar:** tempo de correção, falhas por fase, tempo para acordar e uso da cota de IA. Esses números ficam no banco e aparecem em uma página pública de status, que também serve de prova no portfólio.

**Teste de carga:** descobrir quantas tentativas simultâneas o plano gratuito aguenta e publicar o número no README, com o que mudaria para crescer. Conhecer o limite vale mais do que prometer escala.

## Ordem de construção

Cada etapa termina com algo no ar, para o projeto ser mostrável mesmo se parar no meio.

1. **Base no ar:** Laravel 13 em Docker no Render, banco no Neon, login de visitante e CI.
2. **Interpretador:** os quatro programas da fase 1 passam nos testes, ainda sem tela.
3. **Fase de Assembly jogável:** página de entrada, abertura, editor, passo a passo e testes escondidos.
4. **Fase de SQL:** banco descartável, limites e ataques automatizados.
5. **Fase de IA:** agente real, cota diária, execuções gravadas e avaliação.
6. **Lançamento do jogo:** ranking, teste de carga, README e vídeo curto.
7. **Fases de navegador:** JavaScript, C e PHP no navegador, e depois os diálogos de cada ato.

## Decisões em aberto

- [x] React ou Vue no Inertia? React, como em "Decisões fechadas".
- [x] Você tem CNPJ? Não muda o plano: o jogo fica no Render, de custo zero. A Oracle só volta a ser alternativa se houver CNPJ.
- [ ] O repositório pode ser público desde o começo? O plano de custo zero supõe que sim.
- [ ] Qual nome no GitHub? O `*` não é aceito.
- [ ] O modelo gratuito do Groq dá conta do agente com ferramentas? Testar antes da etapa 5.
