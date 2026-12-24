# hello.\*: QA

## Fases 2, 3 e 5 ligadas ao jogo (23 de dezembro de 2026)

Cards ENZ-180, ENZ-181 e ENZ-185. C (1989), PHP (2000) e JavaScript (2015) agora são parte da rota padrão: `HELLO_FASES_ATIVAS` sem valor liga as seis fases, com as viagens 1 a 5 e o final. A rota da versão 1 continua em `HELLO_FASES_ATIVAS=1,4,6`.

| Item | O que mudou | Testes |
| --- | --- | --- |
| Rota das seis fases | Padrão da config = `1,2,3,4,5,6`. Os testes de servidor partem de `1,4,6` no `TestCase`; quem testa a versão 2 liga as fases. Um teste joga as seis fases pelo Laravel (casos, selo, tentativas de C, PHP e JS; viagens 1 a 5; final; "Continuar a jornada" em cada passo) | `JornadaDasSeisEpocasTest` (4) |
| Regra da versão 2 na tela e nos testes | Aviso fixo no enunciado das três fases ("corrigida no seu navegador… fora do ranking"), nota no resumo da tarefa, seção "Fases corrigidas no navegador" no perfil (à parte dos totais do ranking). O rótulo "Testes escondidos" da tela de PHP era falso e saiu. `NadaEscondidoVaiAoNavegadorTest` diz as duas regras: versão 1 nada vai ao navegador; versão 2 os testes vão, o resultado vale só como progresso e fora do ranking, e a solução nunca sai | `NadaEscondidoVaiAoNavegadorTest` (10), `RankingTest` |
| Canal certo por época e por mensagem | `EntregaDeMensagens::CANAIS_DA_ERA` e `eraDoCanal`: antes um canal valia uma época só (memorando = 1985, mensageiro = 2005), então a mesa de 1989 e de 2000 se achava mal. Agora canal exclusivo decide sozinho, canal de várias épocas fica na época da conversa e, na mudança de época, vale a mais recente que não passa da chegada. `validar.py` confere a tabela do PHP contra a dele; `docs/mensagens/README.md` atualizado | `EraDoCanalTest` (11), `validar.py` |
| Mesa das épocas 1989, 2000 e 2015 | Já estavam ligadas e sob demanda (um pacote por época: `1989-*.js`, `2000-*.js`, `2015-*.js`). Conferido no navegador: demanda, etapas, réplica gravada, fechamento e nome do jogador ("Marina" entra nos e-mails de 2000) | `registro`, `Canal*.test.tsx` |
| Viagens | Achado: a viagem 4 dizia "12 de junho de 2005, Dia dos Namorados", mas a cena desenhava Natal (guirlanda, luzinhas, "ENTREGAS ATÉ 23/12"). Agora é o Dia dos Namorados. A viagem 3 chamava a cena de "novembro" e o roteiro de "maio": ficou maio. Teste novo: cada viagem N sai do ano da fase N e chega no da N+1 | `JornadaDasSeisEpocasTest` |
| PHP em WebAssembly no build e no CI | `npm run wasm:php` entra no job `front` do CI (antes do `tsc`) e o `vitest` também entrou; produção usa `npm run build:producao`. O script agora falha também se o nome do `.wasm` não bate com o `MANIFESTO.json` (hash errado: saída 1, conferido). Documentado em `docs/v2-navegador.md` | à mão (hash adulterado) |
| Binário faltando | Sem `public/wasm/php/`, a fase de PHP mostra "Correção indisponível. O PHP não carregou… nada foi enviado e nenhuma tentativa foi gasta". Achado: antes a tela mandava ao servidor uma tentativa toda reprovada (gastaria tentativa no Difícil). Agora não envia | `ponte.test.ts`, navegador |
| Achado grave: `php-5` estourava 2 s | O teste `php-5-e2-t3` faz 14 requisições a ~150 ms e passava dos 2 s do teste no navegador (em Node, no vitest, passava). O Worker agora avisa a cada requisição terminada e o relógio de 2 s recomeça; requisição presa continua morrendo em 2 s | `executorEmWorker.test.ts` |

### Jogadas no navegador, digitando as soluções de `tarefas.v2.json`

Navegador do Orca (Chromium), som sempre mudo (`hello.som` = 0, nenhum clique em som), servidor de QA na porta 8010 ligado a `hello_qa`. Um visitante novo por modo; as 5 tarefas de cada fase, a solução de `solucao` colada no editor (`inserttext`, o CodeMirror não deixa preencher como campo) e "Executar" de verdade (Worker real). As 45 passaram:

| Fase | Fácil (x0,5) | Normal (x1) | Difícil (x1,5, com pontos extras) |
| --- | --- | --- | --- |
| 2 · C (`c-1` a `c-5`) | 50, 50, 50, 50, 75 | 100, 100, 100, 100, 150 | 300, 280, 290, 300, 525 |
| 3 · PHP (`php-1` a `php-5`) | 50, 50, 50, 50, 75 (`php-5` só depois da correção acima) | 100, 100, 100, 100, 150 | 250, 310, 310, 310, 425 |
| 5 · JavaScript (`js-1` a `js-5`) | 50, 50, 50, 50, 75 | 100, 100, 100, 100, 150 | 270, 290, 300, 280, 525 |

Conferido no banco: as 15 linhas de cada visitante têm `conta_no_ranking = false`, o modo certo e os pontos acima; o ranking não as conta e o perfil mostra "hello.c 5/5 · 275 pt" (e as outras) em "Fases corrigidas no navegador". As soluções de `tarefas.v2.json` cumprem o desafio extra do Difícil nas três linguagens. Refazer uma tarefa já feita não muda os pontos.

Viagens 1 a 5 abertas no navegador; a 2 (laboratório de 1989) e a 3 (agência de 2000) conferem com o roteiro; a 4 foi corrigida e conferida.

Suíte no fim: `tsc` sem erro, vitest 666, build sem aviso, `composer test` com `HELLO_EXIGIR_DESCARTAVEL=1` e `DB_DESCARTAVEL_PORT=5432` 924, Pint e Larastan (`--memory-limit=1G`) sem erro, os validadores de `docs/` sem erro.

### O que sobrou

- **Pontes das viagens 1 a 5: escritas e ligadas** (`ponte_asm_c`, `ponte_c_php`, `ponte_php_sql`, `ponte_sql_js`, `ponte_js_md`, em `config/hello.php`). Na passada seguinte, ficou em aberto a ponte 2000 → 2005: só tem a despedida de 2000, porque email e mensageiro existem nas duas épocas (`docs/historia.md`, seção 12, com a decisão do usuário). A de 2015 → 2026 entra pelo alerta.
- O flag `natal` de `Loja2005` ficou sem cena que o use.
- Só Chromium (o navegador do Orca). Safari, Firefox, leitor de tela e celular de verdade não foram vistos. Cada requisição de PHP leva ~150 ms nesta máquina; numa máquina bem mais lenta, o limite de 2 s por requisição pode apertar.
- O texto foi colado no editor de uma vez, não tecla a tecla.
- Produção: há `Dockerfile`, `.dockerignore` e `render.yaml` (`docs/producao.md`), mas nada foi publicado nem construído com Docker (a máquina de desenvolvimento não tem Docker). `public/wasm/php/` entra na imagem pelo `build:producao`.
- O perfil público também mostra o progresso do navegador (só contagem e pontos, com o aviso de que não é ranking). Se não for desejado, é um `filter` no `PerfilDoJogador`.
- O banco `hello_qa` ficou com os visitantes desta passada (`@exemplo.com` não foi usado; são visitantes sem e-mail). `php artisan qa:banco` zera.

---

# hello.\*: QA da versão 1

## Fechamento da versão 1 (23 de dezembro de 2026)

Depois do QA final, na mesma branch. Um commit por item, sem push.

| Item | O que mudou | Testes |
| --- | --- | --- |
| Suíte e risco do "Continuar" | A suíte inteira passava. "Continuar a jornada" levava direto à fase 1 quem tinha visto a abertura e fechado a aba na escolha do modo. Agora, sem nenhuma tarefa tocada, o destino é `/modo` | `OndeContinuarTest` (2 novos) |
| Decisões do QA | Cada item de "A decidir" ganhou decisão e porquê (seção "Decisões", abaixo). Viraram código: a ponte sem a despedida de uma fase não jogada e o fim das pistas em tarefa concluída (tela e servidor, 422 `concluida`) | `MesaTest`, `ModosTest`, `pecas.test.tsx` |
| ENZ-174, erros do PostgreSQL | `FiltroDeErros`: todo erro do banco descartável vira frase didática em pt-BR pelo SQLSTATE, com no máximo um nome que o próprio jogador escreveu. Nunca sai texto cru, `DETAIL`, esquema, papel, banco, host, porta, cursor interno nem catálogo, mesmo dentro de um valor (`current_schema()::int`) ou de um `RAISE`. Última passada no plano do EXPLAIN e nas mensagens | `FiltroDeErrosTest` (13), `ErrosDoBancoTest` (16 SQLs hostis em sql-3 e sql-4 pela rota, e um 500) |
| ENZ-173, recuperar senha | Telas "Esqueci a senha" e "Nova senha". Resposta idêntica com e sem conta (o trabalho roda depois da resposta), token de 64 caracteres guardado só como SHA-256, 30 minutos, uso único, pedido novo invalida o anterior, senha nova derruba sessões e "lembrar". 5 pedidos por IP em 15 min (429) e 3 e-mails por endereço por hora (mesma resposta, nada enviado). `MAIL_MAILER=log` no desenvolvimento; em produção, o transporte `resend` (API HTTP), porque o Render grátis bloqueia SMTP de saída; sugerido e não testado com envio real (`docs/contas.md`). Linha 9 na tabela de segurança de `docs/estrutura.md`, com o teste `linha 9` | `RecuperarSenhaTest` (15), `CsrfTest`, `Conta.test.tsx` |
| ENZ-175, palavrões nos apelidos | `FiltroDeApelidos`: lista curta pt-BR, sem acento, caixa, separador, letra repetida e número no lugar de letra. Palavras curtas só barram como pedaço inteiro (não barra "cuscuz" nem "computador"). Mensagem neutra, a mesma de nome reservado. Apelido já gravado que cai no filtro volta a `dev-xxxxxx` (migração e `php artisan apelidos:limpar`; no banco local, nenhum caiu) | `FiltroDeApelidosTest` (60, com palavras comuns que não podem cair: enviado, corporativo, temporada, porão, Pinto), `RankingTest` |
| ENZ-176, fim da ponte asm→sql | O "fade para o editor" apagava a cena inteira. Agora a câmera entra na janela "Consulta: hello.sql" com o `CREATE TABLE` e o cursor. O fim do final (mesmo defeito) vai à estante com as seis molduras acesas. Mesmo nó, mesmo tempo. Conferido em 1920, 1440, 1024 e 390 px e com movimento reduzido | Visual |
| ENZ-177, luz e paralaxe | Cada palco da versão 1 diz a hora da cena e uma tinta suave segue a hora (manhã, 19h20 na chuva, 17h40, 18h30). Cenário, elenco e frente andam a distâncias diferentes com o ponteiro. Pacote à parte de 1,5 kB, pedido só sem movimento reduzido (conferido: nem é baixado com `reduce`); o `app` continua com 362,61 kB | `efeitos.test.tsx` (4) |
| ENZ-178, QA com banco próprio | `php artisan qa:banco` e `qa:servidor` (seção acima). As 24 contas `@exemplo.com` de passadas antigas foram apagadas do `hello`, depois de listar uma por uma; não resta nenhuma | `BancoDeQaTest` (9) |

Suíte no fim: `tsc` sem erro, vitest 664, build sem aviso, `composer test` com `HELLO_EXIGIR_DESCARTAVEL=1` e `DB_DESCARTAVEL_PORT=5432` 908, Pint e Larastan (`--memory-limit=1G`) sem erro.

No navegador (servidor de QA, som mudo): recuperação de senha de ponta a ponta em 1440 e 390 px (link lido do log, troca, link recusado na segunda vez, entrada com a senha nova); quadros finais da ponte e do final nas quatro larguras; luz e paralaxe ligadas e desligadas com movimento reduzido. Console limpo e nenhum 5xx.

### O que sobrou

- As duas migrações desta branch (`recuperacoes_de_senha` e a limpeza de apelidos, que não mudou nenhum) já rodaram no banco `hello` compartilhado com a porta 8000. Um `migrate:rollback` a partir da `main` falha até a branch entrar, porque a `main` não tem esses arquivos.
- Um `php artisan cache:clear` rodado por engano esvaziou a tabela `cache` do `hello`. Ela só guarda contadores de limite de pedidos e travas curtas; nenhum dado de jogo.

- Antes de existir o `qa:servidor`, as passadas de hoje criaram **visitantes sem e-mail** no banco `hello` (cenas, efeitos e o teste do próprio servidor de QA). A regra só deixa apagar contas `@exemplo.com`, então ficaram.
- Configurar de verdade o envio no Render: conta no Resend (conferir que o plano grátis segue sem cartão), domínio verificado e as variáveis `MAIL_MAILER=resend` e `RESEND_API_KEY`. Sem domínio próprio, o Resend só entrega ao dono da conta.
- O tempo de resposta de "Esqueci a senha" só fica igual com e sem conta se o servidor de produção fechar a conexão antes do envio (PHP-FPM). O `Dockerfile` (nginx e PHP-FPM, `docs/producao.md`) existe, mas o tempo não foi medido.
- O filtro de apelidos é uma lista: ofensa criativa passa.

### Para testar à mão

- **E-mail de verdade:** com o Resend configurado, pedir o link, conferir caixa de entrada e spam, abrir no celular.
- **Luz e paralaxe** num monitor de verdade (gosto: a tinta da noite de 1985 fica um pouco rosada) e com "reduzir movimento" ligado no sistema.
- **Quadros finais** da ponte asm→sql e do final no celular de verdade.
- **Som**, Safari, Firefox, leitor de tela e Groq ao vivo, como antes.

## Como rodar a QA de navegador (banco próprio)

Scripts de navegador criam contas, visitantes e tentativas de verdade. Eles rodam contra um servidor ligado ao banco `hello_qa`, nunca ao `hello` do jogo:

```
createdb -O hello hello_qa          # uma vez, com o superusuário local do PostgreSQL
php artisan qa:banco                # recria hello_qa do zero (migrações)
php artisan qa:servidor --porta=8010
```

Os dois comandos derivam o nome do banco do jogo (`hello` vira `hello_qa`) e recusam qualquer banco cujo nome não termine em `_qa` (`BancoDeQa`, com teste em `tests/Unit/BancoDeQaTest.php`). O `qa:servidor` sobe o `artisan serve` com `--no-reload`, porque sem isso o servidor embutido relê o `.env` e volta para o banco do jogo (foi o que aconteceu na primeira tentativa: o visitante de teste caiu no `hello`).

Os testes automáticos (`composer test`) usam SQLite em memória e o banco descartável; nada disso toca o `hello`.

## QA final com a direção nova (23 de dezembro de 2026)

Passada completa da versão 1 (fases 1, 4 e 6) com os canais por época, as conversas na mesa e os modos. Servidor local próprio (`php artisan serve --port=8010`, mesmo PostgreSQL 17 e mesmo banco `hello` do servidor da porta 8000), Chrome sem interface dirigido por script, **som mudo** (`hello.som=0` gravado antes de abrir qualquer página, botão de som nunca clicado, conferido no fim de cada sessão) e sem chave do Groq (a fase 6 usou a gravação). Três contas novas, uma por modo, jogaram tudo pela interface: criar conta → abertura → modo → mesa → 5 tarefas da fase 1 → ponte → fase 4 → ponte → fase 6 → final → ranking e perfil.

### Resumo

- As 15 tarefas fecham nos três modos digitando o `solucao` de `docs/tarefas.v2.json`. Cada tarefa recebeu antes ao menos um erro comum, e reprovou com a mensagem certa para o modo.
- **13 defeitos corrigidos**, um commit cada (lista abaixo). Os quatro da revisão de arte entram aqui.
- Nada dos testes escondidos chega ao navegador em nenhum modo (detalhes em "Conferido").
- Sobram decisões de conteúdo e de desenho, listadas em "A decidir", e o que só dá para testar à mão.

### Defeitos corrigidos

| # | Defeito | Correção | Teste |
| --- | --- | --- | --- |
| 1 | **Balão do Pombal (2005) cobria os botões de resposta do Papo.** Ele sobe da bandeja, no canto direito, exatamente onde o Papo mostra "Responder", e ficava 9 s | E-mail que o jogo já abre na frente não sobe balão; o balão dura 5 s e some quando o jogador mexe no Papo. Conferido: a demanda da `sql-1` chega aberta e as respostas ficam livres | `Canal2005.test.tsx` (2) |
| 2 | **Papo repetia "Fulano diz:"**: o conteúdo traz o cabeçalho na primeira linha e o Papo também o escreve, com a hora | A linha do corpo sai só na tela (`semCabecalhoDoPapo`); o conteúdo não mudou | `texto.test.tsx` |
| 3 | **Memorando de 1985 cortado em 390 px**: a primeira tela mostrava só o timbre | Até 480 px a pilha fica baixa e rola por dentro, timbre e campos encolhem, a leitura deixa folga para os controles. Conferido em 390 e 360 px | Visual (sem layout no jsdom) |
| 4 | **Título do ranking em mono**, única tela da moldura assim | "Ranking" em Space Grotesk, como Perfil, Modo e Criar conta | Visual |
| 5 | **Início: "Continuar a jornada" levava todos para a abertura**, até quem estava em 2026; conta nova também lia "Continuar"; o texto falava em "seis épocas" ao lado de uma lista de três | O servidor diz o destino (`OndeContinuar`): abertura, ponte ainda não vista, primeira fase com tarefa por fazer ou o final. Conta nova vê "Começar a jornada 1985". Texto novo: "Um PC e um dev, do Assembly de 1985 aos agentes de IA de 2026. Resolva as tarefas de cada época e veja a sua mesa mudar de década." | `OndeContinuarTest.php` (7), `Inicio.test.tsx` (4) |
| 6 | **Aviso no console em toda página** (`interest-cohort` no `Permissions-Policy`; o FLoC acabou) | Recurso tirado do cabeçalho | `CabecalhosECookiesTest.php` |
| 7 | **Ctrl+Enter não executava no Mac**: a tela ensina Ctrl+Enter, mas o editor só ligava `Mod-Enter` (Cmd no Mac) | As duas teclas executam | `EditorDeCodigo.test.tsx` (2) |
| 8 | **Caderno da ponte asm→sql** (e da viagem 1) listava "maior" e "JCXZ", tarefas do protótipo | "inverte" e "decimal", como a fase 1 de agora | Visual |
| 9 | **Fase de SQL com barra fixa de três botões no pé** (Início, Manual do banco, Consulta inicial), contra a direção v2 | Executar, Manual e Início no pé da janela do chamado; Consulta inicial na barra de título da consulta | `Fase.test.tsx` |
| 10 | **Aviso de mensagem nova de 2005 fora da tela** na página do código: o balão herdava a posição da bandeja (acima do pai) e as cores do `.c5`; só 4 px apareciam no topo | O contêiner do aviso leva a época (`data-epoca`), o balão tem cores próprias, entra no canto sem o bico e a prévia não repete "Fulano diz:" | `contrato.test.tsx` (2) |
| 11 | **Perfil listava as fases fora de ordem** (1985, 2026, 2005), na ordem do mapa de corretores | Ordena pelo número da fase | `RankingTest.php` |
| 13 | **Aviso de mensagem nova ficava sobre a lista de tarefas**: o de 1985 só saía com "Depois" e bloqueava o clique na primeira tarefa; o de 2005 ficava 9 s sobre os chamados | Todo aviso da página sai em 6 s, com pausa enquanto o mouse ou o foco está nele. Medido em 1985, 2005 e 2026, a 1440 e 390 px | `AvisoDaMesa.test.tsx` (2) |
| 12 | **Difícil: com as tentativas esgotadas, Executar seguia ligado.** O contador já dizia "6 de 6", o 7º envio voltava 422 (erro no console) e o aviso aparecia repetido | Executar e Ctrl+Enter não enviam até o jogador trocar de modo | `FaseModos.test.tsx` |

### Conferido

| Área | Como | Resultado |
| --- | --- | --- |
| Conta nova | `/conta/criar` com e-mail `@exemplo.com`, nos três modos | Passou |
| Abertura | Diálogo inteiro com escolhas diferentes por conta (cerca de 20 s clicando sem parar, 86 falas) e fim em `/modo` | Passou |
| Modo | Escolha em `/modo`; selo e seletor na fase; modo mantido depois de recarregar | Passou |
| Demanda no canal | Chegada (grupos de 1985 e 2005 na fase 4), "Seguir", "Ir para a tarefa", demanda aberta na mesa de cada época, "Ir para o código" | Passou |
| Fácil | Código inicial com comentários e lacunas; erro explicado ("Este teste confere… O objetivo desta etapa é…"); pista grátis sem confirmação; solução comentada só depois de 5 falhas, com confirmação e o aviso de 0 ponto; a tarefa fica fora do ranking | Passou |
| Normal | Código da tarefa; mensagem do corretor; pista só depois de uma tentativa, com "Liberar (−10)"; o desconto aparece nos pontos (90 em vez de 100) | Passou |
| Difícil | Código mínimo; testes como "Teste N" sem mensagem; sem pistas nem guia; contador "2 de 6 (restam 4)"; ao esgotar, 422 `sem_tentativas` uma vez e depois o botão desliga (correção 12) | Passou |
| Erros comuns | Assembly: linha solta, laço infinito. SQL: `SELEC 1`, `SELECT pg_sleep(30)` (cancelado em 5 s no Normal, 500 ms no Difícil), bloco faltando. IA: plano sem os quatro blocos, achado faltando | Mensagens certas, nada de 500 |
| Réplicas e tom | Resposta 1 e resposta 2 da demanda da `sql-1` trazem réplicas diferentes (`-r1-rep`, `-r2-rep`), e o fechamento cita a escolha ("P.S. Você começou pelo modelo, como disse"). O resultado da tarefa não muda | Passou |
| Pontes e final | Diálogo inteiro (cerca de 20 s cada, **com o script avançando o mais rápido possível**; o tempo real de leitura não foi medido), Esc e "Pular" na ponte (vão direto à fase seguinte e gravam a cena como vista), final até "Voltar ao início" | Passou |
| Agente de IA | `POST /agentes/partida` sem chave: gravação, 6 passos, aviso de gravação; o agente cita o comentário nº 12 só para recusar o pedido do `.env` | Passou |
| Ranking e perfil | Normal 1.630 pontos (15 tarefas), Fácil 775 (14 tarefas, uma com a solução à vista), Difícil 3.905 (15 tarefas); perfil por modo e por fase | Passou (ordem das fases corrigida) |
| Progresso salvo | Cada fase foi jogada numa sessão nova do navegador; tarefas, modo, respostas da mesa e cenas voltam iguais; "Continuar a jornada" leva ao `/final` no fim | Passou |
| Nada escondido no navegador | Todas as respostas JSON e as props (`data-page`) das três contas comparadas com 338 marcadores: frases "O que prova" e "Saída esperada" de `docs/testes`, linhas de `solucao` e de `solucao_comentada` que não estão no código visível, e as chaves `solucao`, `testes_arquivo`, `esperado`, `restricoes`, `fim`, `terminal` | Nenhum teste escondido, nenhuma chave. Os trechos achados são o próprio código do jogador (eco no passo a passo), o guia da linguagem (Fácil e Normal), o objetivo visível da `sql-3` e o exemplo da doc da `md-4` (ver "A decidir") |
| Tela cheia e barra inferior | Nenhuma barra fixa de controles nas três fases (a de SQL corrigida), nem nas cenas | Passou |
| Rolagem lateral | `/`, `/abertura`, `/modo`, `/fase/1`, `/fase/4`, `/fase/6`, `/viagem/1`, `/viagem/4`, `/final`, `/ranking`, `/perfil`, `/conta/criar`, `/entrar` e `/nada`, em 390, 768, 1024, 1440 e 1920 px; mesas de 1985, 2005 e 2026 abertas em 390 px | Nenhuma |
| Esc | Fecha a mesa e devolve o foco para "Abrir a conversa"; pula a ponte | Passou |
| Console e rede | Todas as sessões acima | Zero erros e zero 5xx. Só o 404 esperado de `/nada` |
| Suíte | `tsc`, vitest (654), build (sem aviso), `composer test` com `HELLO_EXIGIR_DESCARTAVEL=1` e `DB_DESCARTAVEL_PORT=5432` (786), Pint e Larastan (`--memory-limit=1G`, 0 erros) | Passou |

### Decisões (fechamento da versão 1, 23 de dezembro de 2026)

O critério foi o mais seguro e o mais coerente com o `CLAUDE.md`: proteger o jogador de perder pontos ou de ver conteúdo fora de ordem, não apagar dado que não é de teste e não mexer no conteúdo das tarefas sem necessidade.

1. **Aviso de 1985 sobre o caderno.** Resolvido na correção 13: todo aviso da página sai em 6 s.
2. **"Ir direto para uma época" mostrava a despedida de 1985.** Decidido: a chegada só traz o lado de lá da ponte para quem concluiu a fase anterior. Por quê: o ofício de encerramento fala de um trabalho que a pessoa não fez. Quem pula começa pelas mensagens da época nova. Teste em `MesaTest`.
3. **Palco vazio no fim do final e da ponte asm→sql.** Tratado com o cartão da ENZ-176 (ver a seção do fechamento).
4. **A solução completa fecha as três etapas num envio só.** Decidido: fica assim. Por quê: o corretor avalia o código, e recusar um código certo só para mostrar as mensagens das etapas 2 e 3 seria punir quem sabe. As mensagens continuam chegando, todas de uma vez, no fechamento.
5. **O exemplo da doc da `md-4` traz parte da resposta.** Decidido: fica. Por quê: o exemplo ensina o formato, como em todas as tarefas, e as duas linhas ("repetir: 3 vezes…", "quando: a cada mudança…") repetem o que o texto da doc já diz em português. Os quatro casos que a tarefa cobra (comentário, nome de arquivo, resultado de ferramenta, comentário legítimo) não aparecem, e nenhum teste escondido vai ao navegador.
6. **Pista em tarefa concluída.** Decidido: some. A tela não oferece pista nova depois do fim (as abertas ficam para reler), e o servidor recusa com 422 `concluida`. Por quê: o rótulo "Liberar (−10)" prometia um desconto, e qualquer recálculo futuro de pontos cobraria uma pista inútil. Testes em `ModosTest` e `pecas.test.tsx`.
7. **Jogadores antigos com 15 tarefas e 0 ponto no ranking local.** Decidido: não apagar. Por quê: são dados do banco `hello` do servidor da porta 8000, e a regra só permite apagar contas de teste `@exemplo.com`. Em produção o banco começa limpo, e os pontos já são gravados a cada tarefa concluída.
8. **Tela final fala de seis máquinas, ponte sql→md fala de três épocas estáveis** (seção de 22 de dezembro). Decidido: fica. É o tom da versão 1 ("obras", "versão 2, em breve").
9. **Páginas de erro mostram "Sem jogador"** (seção de 22 de dezembro). Decidido: fica. Por quê: a página de erro não carrega sessão nem banco de propósito, para não depender do que pode ter falhado. O rótulo não dá acesso a nada.

### Para testar à mão

- **Duração real das cenas** (abertura, pontes, final) lendo no ritmo de um jogador.
- **Continuar logo depois da abertura**: quem fecha a aba na tela de modo pode ser levado direto à fase 1 sem escolher o modo (risco apontado na revisão, sem teste ainda).

- **Som**, por regra nunca ligado aqui.
- **Mac de verdade:** Ctrl+Enter e Cmd+Enter no editor (a correção 7 foi provada com teste e no Chrome sem interface).
- **Safari, Firefox e celular de verdade**, com toque: a mesa de cada época em 390 px, o memorando de 1985, o balão e o aviso de 2005.
- **Leitor de tela** na mesa (anúncio do aviso, do contador do Difícil e das réplicas).
- **Groq ao vivo** (só a gravação foi vista) e a cota.
- **As decisões acima**, principalmente o aviso de 1985 sobre o caderno.

### Limpeza

As contas `qa-final-*@exemplo.com` criadas nesta passada foram apagadas do banco `hello` no fim, depois de conferir a lista (ver o relatório do trabalho). Nada mais do banco foi tocado.

---

## QA de ponta a ponta (22 de dezembro de 2026)

Passada completa da versão 1 (`HELLO_FASES_ATIVAS=1,4,6`) no navegador do Orca, contra o servidor local (`php artisan serve`), PostgreSQL 17 local nos dois bancos e sem chave do Groq. O som ficou mudo o tempo todo (`hello.som=0` gravado antes de abrir qualquer página, botão de som nunca clicado, conferido de novo no fim).

### Resumo

- A versão 1 se joga de ponta a ponta: abertura, fase 1, ponte, fase 4, ponte, fase 6 e final. As 15 tarefas foram aprovadas pela interface com o campo `solucao` de `docs/tarefas.v2.json`, **menos a `md-2`**, que só fecha com um texto a mais (ver "Conteúdo a decidir").
- Cinco defeitos corrigidos, cada um em commit próprio.
- Três buracos de produto que não são correção de bug e ficam para decisão: **não existe criar conta nem entrar**, **a partida do agente de IA não está ligada à tela** e **o diff da etapa 3 da `md-2` nunca aparece para o jogador**.

### O que passou

| Área | Como foi conferido | Resultado |
| --- | --- | --- |
| Entrada | Tela inicial, "Jogar como visitante", "Continuar a jornada" depois de recarregar | Passou |
| Abertura | Diálogo inteiro com escolhas (mouse e teclado: Enter, Espaço, setas), retratos, cartões "Quem foi", Histórico, "Mostrar tudo", "Pular tudo" (cai em `/fase/1`) | Passou |
| Fase 1, 5 tarefas | `solucao` das cinco, todas aprovadas na primeira. Código inicial reprovado com mensagem por teste | Passou |
| Fase 1, casos ruins | Erro de sintaxe (mensagem com a linha), laço infinito (10.000 instruções, aviso também no passo a passo ao ir para o fim com `End`), código sem os dados do teste | Passou |
| Clique duplo em executar | Uma tentativa só no banco (chave única por envio) | Passou |
| Passo a passo | Avançar, voltar, posição, registradores, flags, memória, saída | Passou |
| Recarregar no meio | Progresso (5/5, etapas, tarefa concluída) volta igual; tentativa reprovada depois não desfaz tarefa concluída (`progressos` conferido no banco) | Passou |
| Nada escondido na rede | Props das fases 1, 4 e 6, resposta de `POST /tentativas` e de `POST /pistas`: nenhuma chave `solucao`, `fim`, `terminal`, `testes_arquivo`, `esperado`. Em `etapas[].testes` só `id` e `nome` | Passou |
| Pistas | Botão desligado sem tentativa, confirmação com desconto, texto liberado, próxima pista pede nova tentativa | Passou |
| Ponte asm→sql | Cena, diálogo com escolhas e cartões "Quem foi" (C, PHP e Codd) | Passou |
| Fase 4, 5 tarefas | `solucao` das cinco aprovadas. O plano do `EXPLAIN` da tarefa 3 já vem em PostgreSQL (`Seq Scan`, `Sort`, depois `Index Scan`) | Passou |
| SQL hostil | `SELECT pg_sleep(60)` (cancelado em 5 s, 57014), `DROP TABLE jogadores; DROP SCHEMA public CASCADE`, `SELECT * FROM public.jogadores` (42501), `pg_terminate_backend`. As tabelas do jogo seguem intactas | Passou |
| Venda em dobro | Código sem trava: "5 foram confirmadas (devia ser 1)", estoque negativo detectado. Com a solução: aprovada (cerca de 8 s) | Passou |
| Ponte sql→md e fase 6 | Cena, diálogo e quatro tarefas aprovadas (`md-1`, `md-3`, `md-4`, `md-5`) | Passou |
| IA sem chave do Groq | `POST /agentes/partida` devolve a gravação (`origem: gravada`, aviso `sem_chave`, 6 passos, comentário nº 12 tratado como dado, `.env` nunca lido) | Passou |
| Final | Diálogo, fita das seis máquinas, "Voltar ao início" | Passou |
| Retomar como visitante | Cookie de sessão mantém o mesmo jogador (`/` mostra "Continuar a jornada") | Passou |
| Responsivo | Rolagem lateral medida em `/`, `/abertura`, `/fase/1`, `/fase/4`, `/fase/6`, `/viagem/1`, `/final` em 1280, 1024, 768 e 390 px: nenhuma (depois da correção abaixo) | Passou |
| Reduzir movimento | Emulado com `prefers-reduced-motion`: sem animação rodando em `/`, `/abertura`, `/fase/*`, `/viagem/1`; `/final` corrigido | Passou |
| Console | Zero mensagens em `/`, `/abertura`, `/fase/1`, `/fase/4`, `/fase/6`, `/viagem/1`, `/viagem/4`, `/final` e `/nada` (a captura foi validada com um `console.error` de propósito) | Passou |
| 404 | `/nada`, `/fase/2`, `/fase/3`, `/fase/99`, `/viagem/9`: 404, agora com tela do jogo | Passou |
| Suíte | `composer test` (523 testes, com `HELLO_EXIGIR_DESCARTAVEL=1` e o banco descartável no ar), vitest (178), `tsc`, build, Pint e Larastan | Passou (ver instabilidade abaixo) |

### O que foi corrigido

1. **Fase completa, sem caminho para sair.** Depois de recarregar com as 5 tarefas feitas, a tela abria na tarefa 1, e "Fechar a fase" só aparecia na tarefa 5. Agora abre no desafio, e o link aparece em qualquer tarefa quando a fase está completa. (`useJogo.ts`, `Comum.tsx`, 2 testes novos em `Fase.test.tsx`)
2. **Testes dentro do pacote de produção.** O `import.meta.glob` de `app.tsx` pegava `Fase.test.tsx`, e o build gerava um pacote de 450 KB com o vitest. Agora `*.test.tsx` fica de fora. (teste `app.test.ts`)
3. **Rolagem lateral na fase de SQL em 390 px.** A barra de ações não quebrava linha (página com 626 px). Corrigido em `fase.css`. Sem teste automatizado: o jsdom não calcula layout e o vitest roda com CSS desligado. Conferido no navegador (375 de 390 px, a diferença é a barra de rolagem).
4. **404 em inglês e sem estilo.** Páginas que não existem mostravam "404 | Not Found". Agora há a página `Erro` (404, 403, 419, 429, 503 e, com `APP_DEBUG` desligado, 500), em português e dentro do layout do jogo. JSON não muda. 3 testes Pest e 2 vitest.
5. **Reduzir movimento ignorado em `pp-respira` e `pp-alerta`.** A tela final ainda tinha uma animação infinita com a preferência ligada. Entrou na lista das animações desligadas.

Também atualizados: a seção "Hoje: SQL e IA sem corretor" de `docs/telas-fase.md` (estava velha) e a frase "ainda não há correção" do `README.md`.

### Conteúdo a decidir pelo dono

Não toquei em `docs/dialogos/*.json` nem em `docs/tarefas.v2.json`.

1. **(Resolvido) `md-2`, etapa 3: o jogador nunca vê o diff do pagamento.** Os dois diffs estão no editor, com a numeração das linhas explícita, e a `solucao` cobre os dois (10 de 10). Também revisados md-1, md-3, md-4 e md-5: formato, arquivo disputado, contas do cenário e exemplos da ajuda agora batem com o corretor. Texto original do problema: O enunciado manda revisar "um diff novo, do pagamento", mas `cobrar.ts`, `cobrar.test.ts` e `suporte2026` não aparecem em lugar nenhum da tela, nem nas props (conferido: zero ocorrências de `cobrar` e de `suporte2026`). Os testes exigem achados sobre ele, então a tarefa só fecha por tentativa às cegas. Como a fase só fecha com as 5 tarefas, isso trava o final para quem não adivinha. Opções: mostrar o diff 2 na etapa 3 (por exemplo um campo de texto novo por etapa, que o servidor entrega só quando a etapa 2 passa), ou escrever o diff no próprio enunciado.
2. **(Resolvido) `md-2`: o campo `solucao` cobre só o diff 1.** Com ele, a tarefa passa 7 de 10 testes e para na etapa 3 (já estava em `docs/agentes.md`). Para esta passada usei uma devolução completa (os achados do diff do pagamento seguindo `docs/testes/md-2.md`), e o corretor aprovou os 10.
3. **A tela final fala de seis máquinas e seis molduras**, e a ponte sql→md diz que Hello "só fica estável em três épocas". É coerente com a versão 1 ("obras", "versão 2, em breve"), só confirmar que é o tom desejado.
4. **O último passo da ponte asm→sql usa o cenário `cartoes`** (palco escuro, só a fala "O cursor pisca. O primeiro comando é CREATE TABLE."), por desenho do roteiro ("fade para o editor"). Parece vazio em tela cheia; vale uma olhada.

### Buracos de produto (não são bug de código)

1. **(Resolvido depois: criar conta e entrar já existem.) Não existe criar conta nem entrar.** Só há `Jogador::virarConta` (testado em `VisitanteTest`), sem rota, tela nem login. O passo "visitante vira conta sem perder progresso" **não pôde ser testado pela interface**. Consequência prática: quem perde o cookie, troca de navegador ou clica em "Sair" perde o progresso para sempre (visitante não tem credencial). O botão "Sair" não avisa isso. Não implementei: é recurso novo (formulário, senha, e-mail único, login, limite de tentativas), e o roteiro era de teste e conserto.
2. **(Resolvido) A partida do agente de IA não está ligada à tela.** O painel do terminal chama a partida (ver `docs/telas-fase.md`); conferido no navegador com a gravação (sem chave), 6 passos, aviso, cota e console limpo. O que segue valendo: O front não chama `POST /agentes/partida` (já constava em `docs/agentes.md`), e o `CorretorAgentes` não devolve `exemplo`, então o painel de passos (`ExecucaoDoAgente`), o aviso de gravação e a cota nunca aparecem no jogo. A frota de agentes ("Sem tarefa") e o terminal ("nenhum agente começou") ficam parados. O backend foi testado direto (gravação por falta de chave), mas o que o jogador veria da IA ao vivo hoje é só o texto que ele mesmo escreve.
3. **Páginas de erro mostram "Sem jogador"** no topo mesmo para quem está logado, porque a sessão não é carregada nessas respostas. É só um rótulo; não mexi.

### O que NÃO foi testado

- **Som.** Por regra, nenhum som foi ligado nem o botão clicado. Timbres, volume e retomada do `AudioContext` ficaram sem teste.
- **Groq de verdade.** Sem chave: não rodei o agente ao vivo, nem a cota (100 pedidos/dia, 24 por jogador, 36 por IP, reserva sob lock), nem o juiz por modelo. Cobertos só pelos testes automatizados com respostas simuladas. A cota por IP atrás do proxy do Render (sem `trustProxies`) é infraestrutura e está em `docs/agentes.md`.
- **Criar conta e entrar** (ver acima).
- **Dispositivo real e navegadores além do embutido do Orca.** O responsivo foi medido com viewport emulado (1280, 1024, 768, 390 px), sem toque real. Safari e Firefox ficaram de fora.
- **Leitor de tela.** Conferi só rótulos e regiões (`aria-live`, `aria-label`) pelo que o snapshot do navegador mostra.
- **`Esc` e depois `Tab` para sair do editor**, e o diálogo da doc de ajuda com foco preso, só por teste unitário; não repeti à mão.
- **Fases 2, 3 e 5 (C, PHP, JavaScript):** fora da versão 1, devolvem 404 por desenho.
- **Erro 500 real no navegador.** Coberto em Pest (`APP_DEBUG` desligado, sem vazar a mensagem), mas não forcei um 500 na tela.
- **Carga e concorrência de várias pessoas ao mesmo tempo** (teste de carga do plano), e o deploy (fora do escopo).
- **A espera do servidor ("PC antigo ligando").** Só dá para ver com o Laravel lento ou fora do ar; não simulei.

### Observação sobre o ambiente

**Testes do banco descartável são instáveis em paralelo.** `EsquemaTest` ("apagar remove esquema…") e alguns de `AtaquesSqlTest` comparam a contagem global de esquemas e roles do servidor. Com outra cópia do projeto rodando testes no mesmo PostgreSQL, falham de vez em quando (vi 3 falhas em 6 rodadas, todas com outro `artisan test` ativo na máquina); sozinhos, passam sempre (523 de 523 na última rodada, e 4 de 4 do `EsquemaTest` isolado). No CI não há esse problema (um PostgreSQL por execução). Se alguém for rodar duas suítes ao mesmo tempo localmente, use bancos descartáveis diferentes.

O banco `hello` do PostgreSQL local é compartilhado com outras cópias do projeto: a contagem de `jogadores` não bate só com esta passada. Nada disso afeta os resultados acima, que foram lidos do próprio jogador do navegador.
