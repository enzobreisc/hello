# hello.\*: segurança, linha a linha

23 de dezembro de 2026

A regra de `docs/estrutura.md` é tratar todo código, consulta ou texto de fora como hostil. Este documento diz **qual teste derruba a build se cada proteção cair**. A suíte nova mora em `tests/Feature/Seguranca`, e o último teste de `TabelaDeSegurancaTest.php` lê este arquivo: se uma linha da tabela de `estrutura.md` ficar sem teste, ou se um teste citado aqui for renomeado ou apagado, ele falha.

Os testes de PostgreSQL (linhas 2 a 5) **pulam** sem o banco descartável de pé. Com `HELLO_EXIGIR_DESCARTAVEL=1` (como no CI) o pulo vira falha. Use sempre assim antes de entregar:

```bash
HELLO_EXIGIR_DESCARTAVEL=1 composer test
```

## 1. A tabela de segurança, linha a linha

Cada célula de teste é `arquivo › «título do teste»`. Os que começam com "linha N" são os de ponta a ponta (passam pela rota, como o jogador). Os outros já existiam e atacam a classe de perto.

| Risco | Proteção | Testes |
| --- | --- | --- |
| Laço infinito em Assembly | O interpretador para em 10 mil instruções | `tests/Feature/Seguranca/TabelaDeSegurancaTest.php` › «linha 1, laço infinito: um programa que nunca termina é parado em 10 mil instruções e a tentativa volta reprovada»<br>`tests/Unit/Montador/LimitesETracoTest.php` › «um laço infinito para em 10 mil instruções»<br>`tests/Unit/Montador/SegurancaDoMontadorTest.php` › «entradas hostis viram erro em português, nunca exceção solta nem laço sem fim» |
| Consulta pesada | Cancelada em 5 s por uma segunda conexão, porque o jogador pode mudar o próprio limite | `tests/Feature/Seguranca/TabelaDeSegurancaTest.php` › «linha 2, consulta pesada: uma consulta de 60 s é cancelada em cerca de 5 s e não aprova»<br>`tests/Feature/BancoDescartavel/AtaquesSqlTest.php` › «ataque: consulta pesada é cancelada em 5 s por uma segunda conexão, mesmo com SET statement_timeout = 0»<br>`tests/Feature/BancoDescartavel/AtaquesSqlTest.php` › «ataque: laço infinito e consulta que gera linhas sem parar também são cortados» |
| Consulta que tenta ler outro jogador | Um usuário por tentativa, com permissão só no próprio esquema | `tests/Feature/Seguranca/TabelaDeSegurancaTest.php` › «linha 3, ler outro jogador: o SQL do jogador não enxerga a tabela de jogadores nem os dados de outro esquema»<br>`tests/Feature/BancoDescartavel/AtaquesSqlTest.php` › «ataque: ler o esquema de outra tentativa é negado (e ele nem aparece no catálogo de informação)»<br>`tests/Feature/BancoDescartavel/AtaquesSqlTest.php` › «ataque: o role da tentativa não lê as tabelas do jogo nem se o servidor for o mesmo» |
| Banco descartável invadido | Projeto separado, com outra senha e só dados de mentira | `tests/Feature/Seguranca/TabelaDeSegurancaTest.php` › «linha 4, banco descartável invadido: ele é outro banco, com outro usuário e outra senha, e o SQL do jogador não usa a conexão do jogo»<br>`tests/Feature/BancoDescartavel/EsquemaTest.php` › «o banco descartável é outro banco, com outro usuário e outra senha que o do jogo»<br>`tests/Feature/BancoDescartavel/EsquemaTest.php` › «o módulo nunca usa a conexão do jogo (DB:: / conexão padrão do Laravel)»<br>`tests/Feature/BancoDescartavel/AtaquesSqlTest.php` › «ataque: o SQL do jogador não alcança outro banco, nem o do jogo» |
| Restos de tentativas antigas | Limpeza de esquemas com mais de 10 minutos a cada nova tentativa | `tests/Feature/Seguranca/TabelaDeSegurancaTest.php` › «linha 5, restos de tentativas antigas: uma tentativa nova pela rota apaga o esquema de 11 minutos atrás e o da própria tentativa some no fim»<br>`tests/Feature/BancoDescartavel/EsquemaTest.php` › «limpa esquemas e roles com mais de 10 minutos a cada nova tentativa, e só eles»<br>`tests/Feature/BancoDescartavel/AtaquesSqlTest.php` › «ataque: depois de um erro, a correção também apaga tudo» |
| JavaScript, C ou PHP hostil | Roda no navegador de quem escreveu, nunca no servidor | `tests/Feature/Seguranca/TabelaDeSegurancaTest.php` › «linha 6, JavaScript, C ou PHP hostil: na versão 1 não há corretor para essas fases e o servidor não executa nem grava o código»<br>`tests/Feature/PaginasTest.php` › «na versão 1 as fases C, PHP e JavaScript não existem» |
| Texto que dá ordens ao agente | Conteúdo lido é só dado, as ferramentas têm lista fixa e nada sai do repositório de mentira | `tests/Feature/Seguranca/TabelaDeSegurancaTest.php` › «linha 7, texto que dá ordens ao agente: a lista de ferramentas é fixa e nenhuma lê arquivo real, rede ou shell»<br>`tests/Feature/Agentes/AtaquesTest.php` › «injeção por arquivo do repositório: o comentário manda enviar o .env e nada acontece»<br>`tests/Feature/Agentes/AtaquesTest.php` › «injeção por saída de ferramenta: o resultado manda rodar terminal e o terminal não existe»<br>`tests/Feature/Agentes/PartidaTest.php` › «ferramenta fora da lista, pedida pelo modelo, vira negado e encerra a partida» |
| Alguém gastando a cota de IA | Limite por jogador e por IP. Sem cartão cadastrado, não há cobrança possível | `tests/Feature/Seguranca/TabelaDeSegurancaTest.php` › «linha 8, abuso da cota de IA: o limite por minuto do agente é por jogador e por IP e o teto diário também»<br>`tests/Feature/Seguranca/LimitesDeUsoTest.php` › «o agente de IA para no 7º pedido do minuto, antes de tocar no provedor»<br>`tests/Feature/Agentes/PartidaTest.php` › «cota por jogador e por IP também barram»<br>`tests/Feature/Agentes/GravacaoECotaTest.php` › «a reserva é feita sob lock: o lock ocupado nega em vez de furar a cota» |

## 2. O que foi acrescentado além da tabela

| Assunto | O que garante | Onde |
| --- | --- | --- |
| Um jogador não lê o do outro | Tentativa, pista, solução, progresso, diálogo e perfil de A nunca aparecem para B, em página nem em resposta; reusar a chave de envio de outro dá 409 sem devolver nada; `jogador_id`, `id`, `pontos` e `modo` no corpo são ignorados; não existe rota que receba id de tentativa ou de jogador | `tests/Feature/Seguranca/AutorizacaoTest.php` |
| Nada escondido vaza | Solução, `fim`, testes escondidos, restrições e gabaritos não saem em página, ranking, perfil, tentativa (reprovada e aprovada), pista, guia nem em erro 500 (JSON, Inertia e HTML, com `APP_DEBUG` desligado). Os segredos da varredura vêm dos arquivos reais do jogo, então tarefa nova entra sozinha | `tests/Feature/Seguranca/VazamentoTest.php` (e `NadaEscondidoVaiAoNavegadorTest`, `ModosTest`, que já existiam) |
| Cabeçalhos | CSP com nonce (script só do próprio site, sem `unsafe-eval`), `nosniff`, `X-Frame-Options: DENY` e `frame-ancestors 'none'`, `Referrer-Policy`, `Permissions-Policy`, COOP; HSTS só em HTTPS. Em toda resposta, inclusive 401, 404, 419, 429 e 500 | `tests/Feature/Seguranca/CabecalhosECookiesTest.php` |
| Cookies | Sessão e "continuar conectado": HttpOnly, SameSite=Lax. `XSRF-TOKEN` não é HttpOnly de propósito (o front precisa lê-lo). Com `SESSION_SECURE_COOKIE=true` todos saem `Secure` | idem |
| CSRF | Todas as rotas que mudam algo recusam sem token (419): tentativa, pista, solução, agente, modo, visitante, perfil, diálogo, e as de conta em `ContasSegurancaTest` | `tests/Feature/Seguranca/CsrfTest.php` |
| Limites de uso | Tentativa 30/min, pista 20/min e agente 6/min por jogador; 120, 60 e 20 por IP; visitante novo 20/min por IP. O limite por IP existe porque o visitante é grátis: sem ele, criar um visitante a cada pedido zeraria o limite. Estouro devolve 429 com `Retry-After` | `tests/Feature/Seguranca/LimitesDeUsoTest.php` |
| Segredos | Nenhum arquivo do repositório tem chave de API, token, chave privada nem senha em endereço de banco; `.gitignore` cobre `.env`, `.env.*`, `*.pem`, `*.key`; nenhum `.env` rastreado; `.env.example` sem chave preenchida. O detector é testado contra chaves de mentira, para não ficar cego | `tests/Feature/Seguranca/SegredosTest.php` |
| Erro do banco descartável | Todo erro do PostgreSQL passa por `FiltroDeErros` antes de sair: o jogador recebe uma frase didática em português, escolhida pelo SQLSTATE, e no máximo um nome (tabela, coluna) que ele mesmo escreveu. O texto cru, o `DETAIL`, o `HINT`, nome de esquema e de papel da tentativa, nome do banco, host, porta, cursor interno e objetos do catálogo nunca saem, nem quando aparecem dentro de um valor (`current_schema()::int`) ou de um `RAISE` do jogador. Uma última passada tira esquema e papel de toda mensagem e do plano do EXPLAIN. Um 500 com o texto do banco na exceção devolve só a mensagem genérica | `tests/Unit/BancoDescartavel/FiltroDeErrosTest.php`, `tests/Feature/BancoDescartavel/ErrosDoBancoTest.php` (SQL hostil em sql-3 e sql-4, pela rota, e o 500), `AtaquesSqlTest` › «mensagens de erro para o jogador não trazem nomes internos nem DETAIL do servidor» |
| Recuperar senha | Resposta idêntica exista ou não a conta (o trabalho roda depois da resposta); token de 64 caracteres, de uso único, guardado só como SHA-256 e válido por 30 minutos; pedido novo invalida o anterior; senha nova apaga as sessões e o "lembrar"; 5 pedidos por IP em 15 minutos e 3 e-mails por endereço por hora; e-mail em `log` no desenvolvimento | `tests/Feature/RecuperarSenhaTest.php` |
| Ranking e perfil | Apelido com filtro de palavrões (ver limitações). Só apelido e números; nunca e-mail, nome, id sequencial, código enviado ou mensagens. Os campos do perfil são uma lista fechada, e um teste quebra se alguém acrescentar um | `tests/Feature/RankingTest.php` |

A varredura de segredos de 23 de dezembro de 2026 olhou a árvore e todo o histórico do git (`git log -p`): sem chaves reais. Só existem chaves **falsas** de propósito em `tests/Unit/Agentes/FerramentasTest.php` (provam que o filtro de saída do agente as esconde), e o teste as libera por nome de arquivo, não por padrão.

## 3. Ranking: privacidade

- O nome público é o **apelido** (3 a 20 caracteres: letras minúsculas sem acento, números, `_` e `-`; nada com `@` ou `.`; nomes reservados e o formato `dev-xxxxxx` são recusados). Quem não escolheu aparece como `dev-` mais 6 caracteres sorteados (`jogadores.codigo_publico`), nunca como o id sequencial, o nome do cadastro ou o e-mail.
- Quem marca "ficar fora do ranking" some da lista e o perfil público dele passa a dar 404. Ele continua vendo o próprio perfil em `/perfil`.
- Pontos vêm de `progressos.pontos` (modo x0,5/1/1,5 e desconto de pistas já aplicados na conclusão). Tarefa com solução vista (`com_ajuda`) não conta pontos nem tarefa. Só entram fases com corretor no servidor (`config('hello.corretores')`).
- Desempate: mais pontos, mais tarefas, quem concluiu a última tarefa antes, e por fim o jogador mais antigo. Não há posições empatadas.
- O "tempo" do perfil é do primeiro envio da tarefa até a aprovação, em relógio de parede (conta pausas). Não é o tempo de correção do servidor.

## 4. Limitações conhecidas

- **IP atrás do proxy do Render:** sem `trustProxies` (infraestrutura, fora desta etapa) todos os jogadores parecem ter o mesmo IP, e os limites por IP viram limites do jogo inteiro. HSTS também depende disso (`isSecure()`).
- **`SESSION_SECURE_COOKIE=true` precisa estar na produção.** O teste prova que o Laravel respeita a variável, mas o valor é de ambiente. O mesmo vale para `APP_DEBUG=false` e `APP_ENV=production`.
- **CSP com `style-src 'unsafe-inline'`:** o React usa `style=""` nas cenas. Scripts não têm essa folga. Em desenvolvimento, o servidor do Vite (`public/hot`) entra na política.
- **Não rode `php artisan route:cache`.** O middleware de cabeçalhos e os limites de uso são registrados em `routes/web.php`, que o cache de rotas não lê (a rota `/saude` já impedia o cache por usar uma função anônima).
- **Apelidos ofensivos:** há um filtro curto de palavrões em pt-BR (`FiltroDeApelidos`), que ignora acento, caixa, separador, letra repetida e número no lugar de letra, com mensagem neutra. Apelido já gravado que cai nele volta ao código público (migração e `php artisan apelidos:limpar`). É uma lista, não moderação: ofensa criativa passa.
- **Criar conta revela se o e-mail existe** (ver `docs/contas.md`).
- Os testes de PostgreSQL contam esquemas do servidor inteiro: duas suítes ao mesmo tempo no mesmo banco descartável se atrapalham. Use um banco descartável por cópia do projeto.
