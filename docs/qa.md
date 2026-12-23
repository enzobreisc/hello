# hello.\*: QA de ponta a ponta da versão 1

22 de dezembro de 2026

Passada completa da versão 1 (`HELLO_FASES_ATIVAS=1,4,6`) no navegador do Orca, contra o servidor local (`php artisan serve`), PostgreSQL 17 local nos dois bancos e sem chave do Groq. O som ficou mudo o tempo todo (`hello.som=0` gravado antes de abrir qualquer página, botão de som nunca clicado, conferido de novo no fim).

## Resumo

- A versão 1 se joga de ponta a ponta: abertura, fase 1, ponte, fase 4, ponte, fase 6 e final. As 15 tarefas foram aprovadas pela interface com o campo `solucao` de `docs/tarefas.v2.json`, **menos a `md-2`**, que só fecha com um texto a mais (ver "Conteúdo a decidir").
- Cinco defeitos corrigidos, cada um em commit próprio.
- Três buracos de produto que não são correção de bug e ficam para decisão: **não existe criar conta nem entrar**, **a partida do agente de IA não está ligada à tela** e **o diff da etapa 3 da `md-2` nunca aparece para o jogador**.

## O que passou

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

## O que foi corrigido

1. **Fase completa, sem caminho para sair.** Depois de recarregar com as 5 tarefas feitas, a tela abria na tarefa 1, e "Fechar a fase" só aparecia na tarefa 5. Agora abre no desafio, e o link aparece em qualquer tarefa quando a fase está completa. (`useJogo.ts`, `Comum.tsx`, 2 testes novos em `Fase.test.tsx`)
2. **Testes dentro do pacote de produção.** O `import.meta.glob` de `app.tsx` pegava `Fase.test.tsx`, e o build gerava um pacote de 450 KB com o vitest. Agora `*.test.tsx` fica de fora. (teste `app.test.ts`)
3. **Rolagem lateral na fase de SQL em 390 px.** A barra de ações não quebrava linha (página com 626 px). Corrigido em `fase.css`. Sem teste automatizado: o jsdom não calcula layout e o vitest roda com CSS desligado. Conferido no navegador (375 de 390 px, a diferença é a barra de rolagem).
4. **404 em inglês e sem estilo.** Páginas que não existem mostravam "404 | Not Found". Agora há a página `Erro` (404, 403, 419, 429, 503 e, com `APP_DEBUG` desligado, 500), em português e dentro do layout do jogo. JSON não muda. 3 testes Pest e 2 vitest.
5. **Reduzir movimento ignorado em `pp-respira` e `pp-alerta`.** A tela final ainda tinha uma animação infinita com a preferência ligada. Entrou na lista das animações desligadas.

Também atualizados: a seção "Hoje: SQL e IA sem corretor" de `docs/telas-fase.md` (estava velha) e a frase "ainda não há correção" do `README.md`.

## Conteúdo a decidir pelo dono

Não toquei em `docs/dialogos/*.json` nem em `docs/tarefas.v2.json`.

1. **(Resolvido) `md-2`, etapa 3: o jogador nunca vê o diff do pagamento.** Os dois diffs estão no editor, com a numeração das linhas explícita, e a `solucao` cobre os dois (10 de 10). Também revisados md-1, md-3, md-4 e md-5: formato, arquivo disputado, contas do cenário e exemplos da ajuda agora batem com o corretor. Texto original do problema: O enunciado manda revisar "um diff novo, do pagamento", mas `cobrar.ts`, `cobrar.test.ts` e `suporte2026` não aparecem em lugar nenhum da tela, nem nas props (conferido: zero ocorrências de `cobrar` e de `suporte2026`). Os testes exigem achados sobre ele, então a tarefa só fecha por tentativa às cegas. Como a fase só fecha com as 5 tarefas, isso trava o final para quem não adivinha. Opções: mostrar o diff 2 na etapa 3 (por exemplo um campo de texto novo por etapa, que o servidor entrega só quando a etapa 2 passa), ou escrever o diff no próprio enunciado.
2. **(Resolvido) `md-2`: o campo `solucao` cobre só o diff 1.** Com ele, a tarefa passa 7 de 10 testes e para na etapa 3 (já estava em `docs/agentes.md`). Para esta passada usei uma devolução completa (os achados do diff do pagamento seguindo `docs/testes/md-2.md`), e o corretor aprovou os 10.
3. **A tela final fala de seis máquinas e seis molduras**, e a ponte sql→md diz que Hello "só fica estável em três épocas". É coerente com a versão 1 ("obras", "versão 2, em breve"), só confirmar que é o tom desejado.
4. **O último passo da ponte asm→sql usa o cenário `cartoes`** (palco escuro, só a fala "O cursor pisca. O primeiro comando é CREATE TABLE."), por desenho do roteiro ("fade para o editor"). Parece vazio em tela cheia; vale uma olhada.

## Buracos de produto (não são bug de código)

1. **Não existe criar conta nem entrar.** Só há `Jogador::virarConta` (testado em `VisitanteTest`), sem rota, tela nem login. O passo "visitante vira conta sem perder progresso" **não pôde ser testado pela interface**. Consequência prática: quem perde o cookie, troca de navegador ou clica em "Sair" perde o progresso para sempre (visitante não tem credencial). O botão "Sair" não avisa isso. Não implementei: é recurso novo (formulário, senha, e-mail único, login, limite de tentativas), e o roteiro era de teste e conserto.
2. **(Resolvido) A partida do agente de IA não está ligada à tela.** O painel do terminal chama a partida (ver `docs/telas-fase.md`); conferido no navegador com a gravação (sem chave), 6 passos, aviso, cota e console limpo. O que segue valendo: O front não chama `POST /agentes/partida` (já constava em `docs/agentes.md`), e o `CorretorAgentes` não devolve `exemplo`, então o painel de passos (`ExecucaoDoAgente`), o aviso de gravação e a cota nunca aparecem no jogo. A frota de agentes ("Sem tarefa") e o terminal ("nenhum agente começou") ficam parados. O backend foi testado direto (gravação por falta de chave), mas o que o jogador veria da IA ao vivo hoje é só o texto que ele mesmo escreve.
3. **Páginas de erro mostram "Sem jogador"** no topo mesmo para quem está logado, porque a sessão não é carregada nessas respostas. É só um rótulo; não mexi.

## O que NÃO foi testado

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

## Observação sobre o ambiente

**Testes do banco descartável são instáveis em paralelo.** `EsquemaTest` ("apagar remove esquema…") e alguns de `AtaquesSqlTest` comparam a contagem global de esquemas e roles do servidor. Com outra cópia do projeto rodando testes no mesmo PostgreSQL, falham de vez em quando (vi 3 falhas em 6 rodadas, todas com outro `artisan test` ativo na máquina); sozinhos, passam sempre (523 de 523 na última rodada, e 4 de 4 do `EsquemaTest` isolado). No CI não há esse problema (um PostgreSQL por execução). Se alguém for rodar duas suítes ao mesmo tempo localmente, use bancos descartáveis diferentes.

O banco `hello` do PostgreSQL local é compartilhado com outras cópias do projeto: a contagem de `jogadores` não bate só com esta passada. Nada disso afeta os resultados acima, que foram lidos do próprio jogador do navegador.
