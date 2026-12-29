# Telas v2 extras B: /entrevista e painel /status

Quatro telas em ilustração chapada (formas simples, sem gradiente, sem sombra difusa), no estilo de `docs/v2/telas/ESTILO.md`, com o chrome de `base.css` copiado em cada arquivo e a época de 2026 (lilás `#B79CFF`). Cada arquivo é um `<style>` e um `<div class="hv2 ...">` raiz de tamanho fixo, sem script e sem link externo. Classes específicas com prefixo `ent-`. O dev e o PC vêm de `design/svg/dev-2026.svg` e `pc-2026.svg` (sem o texto `hello.md`, que ficava com 9 px).

## Arquivos

| Arquivo | Tamanho | Mostra |
| --- | --- | --- |
| `entrevista-desktop.html` | 1280 x 3780 | Abertura (dev e PC de 2026), as quatro provas, o percurso `asm-3`, `sql-4`, `md-4` num caminho desenhado, "Como isto foi feito", tabela de segurança e "Roteiro de conversa" |
| `entrevista-mobile.html` | 390 x 6620 | A mesma página em coluna; o caminho vira uma estrada vertical com as três paradas; tabela com 4 das 8 linhas |
| `status-desktop.html` | 1280 x 1640 | `/status` ampliado: lâmpadas dos serviços, aprovação por tarefa, modo, tempo por corretor, IA gravada × ao vivo, teste de carga |
| `status-mobile.html` | 390 x 3640 | O mesmo, em coluna (aprovação vira barras horizontais) |

As alturas passam do que o pedido sugeria (2000, 2600, 1400 e 1800) porque o conteúdo não cabe: a página tem cinco blocos e o desenho dos cartões precisa de espaço. Em produção a altura é livre, então só o desktop de `/status` ficou perto do alvo.

## O que é inventado

- **Todos os números de `/status` marcados "exemplo"**: mediana de 41 ms (Assembly) e 640 ms (SQL), os mesmos nos cartões da `/entrevista` e no `/status`; 41 execuções de IA hoje, aprovação por tarefa (15 barras), distribuição por modo (22, 61 e 17%), mediana e p95 por corretor, gravadas × ao vivo por dia, "Atualizado às 14:32".
- Os pares (mediana, p95) por corretor mostram que a de IA é a mais lenta; é uma hipótese, não medição.
- As três perguntas do Roteiro de conversa e o texto de cada parada do percurso. A tarefa certa de cada uma é real (`asm-3` "Imprimir em decimal", `sql-4` "Venda em dobro", `md-4` "Injeção e avaliação").
- Os rótulos "Entra como visitante", "Não grava ranking" e "Passeio só de leitura" resumem `docs/v2/ideias.md` §1.1.
- A ilustração: o painel de luzes, o robô, o escudo e os bancos são desenhos novos. As lâmpadas do `/status` real hoje são outra tela (lista de serviços).

## O que é real

- A cota global de IA é 100 por dia (`config/hello.php`, `AGENTES_COTA_GLOBAL`, padrão 100); só o "41 de 100" usado é exemplo.
- A tabela de segurança: as 8 linhas e o nome do teste vêm de `docs/seguranca.md` (`TabelaDeSegurancaTest` › linha N, mais o teste de perto). Os limites (10 mil instruções, 5 s, 10 minutos) também.
- O teste de carga do `/status`, tal como em `docs/carga.md` (28/12): `/saude` completa (200 de 200, 8,0 req/s, p50 204 ms, p95 1197 ms), `/` e `/spec` abortadas (94 e 197 de 200), `/status` e `/ranking` não executadas. Ele está marcado "medido".
- Os arquivos de código e de teste citados nos cartões existem no repositório (`Maquina.php`, `ExecutorSql.php`, `app/Agentes/Ferramentas/`, `LimitesETracoTest`, `AtaquesSqlTest`, `Agentes/AtaquesTest`).
- O diagrama segue `docs/estrutura.md` (Pages, Laravel no Render, dois projetos no Neon, Groq).

## Precisa de fonte ("a conferir")

- Os números que o cartão de cada prova deveria mostrar vêm do `/status` real. Hoje o `PainelDeStatus` só entrega mediana e p95 por fase e a cota de IA; **não há** aprovação por tarefa, distribuição por modo nem gravadas × ao vivo por dia. Esses três gráficos exigem consultas novas sobre `progressos`, `tentativas` e as gravações do agente, sempre como contagem.
- O corte de 5 s (só na linha do SQL) vem de `docs/seguranca.md`. O gráfico supõe que o p95 do SQL fica abaixo dele.
- **O cartão de Segurança é o único sem número do `/status`:** "8 de 8" é a contagem de linhas da tabela de `docs/seguranca.md`, porque o `PainelDeStatus` não expõe nada de segurança. Decisão do dono: aceitar, ou criar um campo (por exemplo, pedidos barrados por limite de uso nos 7 dias, só como contagem).
- O teste de carga de `/status` e `/ranking` ainda não foi feito.

## Decisões para o dono

1. **`/entrevista` e `docs/entrevista.json`:** a página só pode mostrar o que o JSON listar (`ideias.md` §1.1). O número de cada prova na tela vem do `/status`: vale puxar ao vivo ou fixar no JSON?
2. **Conflito de documentos:** `docs/seguranca.md` ainda diz, na linha 6, que "na versão 1 não há corretor para essas fases" (C, PHP e JS), e o `CLAUDE.md` diz que o jogo é entregue com as seis fases. A tela mostra o texto "Roda no navegador de quem escreveu, nunca no servidor", que vale nos dois casos. Atualize a tabela quando a fase de navegador sair.
3. **Percurso com o Passeio:** abrir o Passeio deixa a tarefa `com_ajuda`. A tela avisa isso embaixo das paradas. Alternativa: um botão "Só ler, sem jogar" que nem chegue a tocar a tarefa.
4. **Roteiro de conversa** é um botão que abre outra página (`/entrevista/roteiro`)? Ou um painel na própria página? A tela mostra as duas coisas: três perguntas e o botão.
5. **Aprovação por tarefa e privacidade:** a taxa de uma tarefa com poucas tentativas (ex.: 3) identifica quase um jogador. Sugestão: esconder tarefa com menos de 10 tentativas na janela.
6. **Gravadas × ao vivo:** exibir o consumo de cota global na página pública permite medir quando a cota está acabando. Vale mostrar só "ao vivo: sim ou não", como o `/status` faz hoje?
7. **Mobile da tabela de segurança:** mostra 4 das 8 linhas com o botão "Ver as 8 linhas". Se preferir as 8, a tela cresce cerca de 560 px.
