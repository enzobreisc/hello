# v2: arquitetura, dados, segurança e custo

## Princípio

O escritório é **apresentação e descoberta**, nunca regra. O que decide tarefa, etapa, pista, modo, ponto e ranking continua no servidor, nas rotas de hoje. Tudo que o escritório guarda é cosmético: se o banco do escritório inteiro sumisse, o jogador perderia só conquistas e segredos, nunca progresso.

## O que muda no back-end

Um módulo novo, no mesmo estilo dos outros (`app/Passeio` é o modelo):

| Parte | O que faz |
| --- | --- |
| `app/Escritorio/CarregadorDeEscritorio` | Lê `docs/escritorios/<ano>.json`, valida contra o contrato e devolve só uma lista fixa de campos. Arquivo ausente, grande demais (mais de 64 KB) ou fora do contrato vira `null` (e o escritório não aparece; a fase usa a mesa de hoje) |
| `app/Escritorio/Catalogo` | Os ids de objeto de cada escritório, usados para validar o `POST` |
| `app/Escritorio/EstadoDoEscritorio` | Monta o estado a partir do que já existe: tarefa atual, etapa, mensagens não lidas por remetente e canal, lembranças ganhas (derivadas de `progressos`) |
| `app/Escritorio/Http/MarcosController` | `POST /escritorio/{fase}/marcos`: grava objetos vistos e segredos achados, em lote |
| `app/Escritorio/Conquistas` | Concede conquistas cosméticas a partir de fatos (objeto visto 10 vezes, `progressos`) |
| `app/Jornada/Http/PaginasController::fase` | Passa a prop `escritorio` quando `config('hello.escritorio')` está ligado e a fase é ativa |

**Flag.** `HELLO_ESCRITORIO` (padrão desligado no começo), no modelo do `HELLO_FASES_ATIVAS`. Desligado, a rota de hoje fica intacta e os testes da v1 passam sem mudança. Quando todos os escritórios estiverem prontos, o padrão vira ligado.

**Conteúdo.** `docs/escritorios/<ano>.json` (um por fase, 6 no total): `waypoints`, `objetos` (id, tipo, rótulo, `para`, `vizinhos`, vínculo ao canal e ao remetente ou ao guia), `npcs` (bordões e falas curtas fixas), `lembranca`, `segredos`, `conquistas`. O contrato é conferido por um validador PHP e pelo `docs/escritorios/validar.py` (no estilo de `docs/mensagens/validar.py`), com a lista de anacronismos compartilhada com `docs/dialogos/validar.py`.

## O que muda no banco

Duas tabelas pequenas. Nada em `tentativas`, `progressos`, `resultados` ou `usos_ia`.

| Tabela | Colunas | Regras |
| --- | --- | --- |
| `marcos_escritorio` | `jogador_id`, `fase` (smallint), `objeto` (string 40), `visitas` (smallint), `primeira_em` | Única por (`jogador_id`, `fase`, `objeto`). Cai com o jogador (`onDelete cascade`) e é zerada pela "Nova jornada" |
| `conquistas` | `jogador_id`, `codigo` (string 40), `concedida_em` | Única por (`jogador_id`, `codigo`). Mesmas regras de queda |

**O que NÃO vai ao banco.**

- **Posição do dev** e **visão atual**: `localStorage` (por jogador e fase). Sem custo de computação no Neon.
- **Lembranças** (a folha da Dalva, o disquete...): **derivadas** de `progressos` (a fase está fechada, logo a lembrança existe). Zero tabela, zero risco de divergência.
- **Salvamento**: o jogo já salva por tarefa e etapa. "Continuar de onde parou" usa `OndeContinuar`, que já existe; a v2 só ensina a cena a abrir no objeto certo.
- **Inventário**: não existe como mecânica. As lembranças são só exibição (uma parede, uma vitrine).

**Custo no Neon (100 horas de computação por mês).** O escritório não deve acordar o banco por causa de passos. Regras: o `POST` de marcos é em lote, enviado no máximo uma vez a cada 20 s e ao sair da fase; limite de pedidos; e um teste de orçamento de consultas na página da fase (`EscritorioConsultasTest`).

## Segurança

A regra do projeto continua: cada proteção da tabela de segurança tem teste nomeado, e `TabelaDeSegurancaTest` lê `docs/seguranca.md` e falha se uma linha ficar sem teste. As linhas novas abaixo entram em `docs/seguranca.md` quando a etapa correspondente for entregue (cada uma com o teste na mesma etapa).

| # | Risco | Proteção | Teste |
| --- | --- | --- | --- |
| E1 | Marco ou conquista forjada conclui tarefa ou dá ponto | O escritório não escreve em `progressos`, `tentativas` nem `pontos`; nenhuma rota do módulo lê esses campos para decidir | `tests/Feature/Escritorio/MarcosEscritorioTest.php` › «marco nunca altera progresso, pontos, ranking nem libera tarefa» |
| E2 | Id de objeto fora do catálogo (path traversal, id enorme, tipo errado) | O `POST` valida o id contra `Catalogo` e a fase contra as ativas; 422 sem dizer onde o arquivo mora | `tests/Feature/Escritorio/MarcosEscritorioTest.php` › «objeto fora do catálogo, com barra, ponto, nulo ou 10 mil caracteres, é recusado» |
| E3 | Escritório serve outro arquivo | O carregador lê só `docs/escritorios/<ano>.json`, com o ano vindo de lista fixa, e monta campo a campo | `tests/Unit/Escritorio/CarregadorDeEscritorioTest.php` › «ano fora da lista e arquivo fora do contrato dão null» |
| E4 | Escritório vaza solução, teste, `fim` ou restrição | A prop `escritorio` é montada por lista fixa de campos; o `VazamentoTest` varre a prop com os marcadores únicos de sempre | `tests/Feature/Seguranca/VazamentoTest.php` › «a prop do escritório não carrega nada escondido» |
| E5 | Abuso do `POST` de marcos (inunda o banco) | `throttle` 60 por minuto por jogador e 180 por IP; lote máximo de 20 ids; insert ignorando duplicata | `tests/Feature/Escritorio/MarcosEscritorioTest.php` › «marcos do escritório: 429 depois do teto, e lote grande é recusado» |
| E6 | CSRF no `POST` | Middleware do Laravel; o teste liga a verificação de verdade | `tests/Feature/Escritorio/MarcosEscritorioTest.php` › «marcos do escritório sem token dão 419» |
| E7 | Um jogador grava ou lê marcos de outro | Sempre `auth()->id()`; `jogador_id` no corpo é ignorado | `tests/Feature/Escritorio/MarcosEscritorioTest.php` › «marcos e conquistas de A nunca aparecem para B» |
| E8 | XSS por texto de NPC ou de objeto | O texto é dado: o contrato recusa `<`, `>` e `javascript:`, e o React escapa. Nenhum `dangerouslySetInnerHTML` | `tests/Feature/Escritorio/ContratoDosEscritoriosTest.php` › «texto com marcação é recusado»<br>`resources/js/escritorio/Escritorio.test.tsx` › «texto de NPC é dado: marcação aparece como texto, nunca vira elemento» |
| E9 | SVG com script ou evento embutido | A arte são componentes React, sem arquivo SVG de fora: o teste varre `resources/js/escritorio` (sem comentários e sem testes) atrás de `<script>`, HTML cru, `foreignObject`, `javascript:`, `eval`, `href`, `src` e `url()` externos, e de evento embutido nos arquivos de Arte. O CSP continua sem `unsafe-eval` (`CabecalhosECookiesTest`) | `tests/Feature/Escritorio/ContratoDosEscritoriosTest.php` › «o código do escritório não tem script, HTML cru, foreignObject nem recurso externo» |
| E10 | Orçamento de consultas estoura o plano gratuito | A página da fase com o escritório não faz mais que K consultas | `tests/Feature/Escritorio/EscritorioNaFaseTest.php` › «a página da fase com o escritório faz no máximo 4 consultas a mais que a versão 1 (o estado do jogador)» |
| E11 | Abrir o Passeio pelo escritório pontua | O objeto `passeio` mostra o aviso "0 ponto" e só chama `GET /passeio/{tarefa}`, que já marca `com_ajuda` | `tests/Feature/Passeio/PasseioTest.php` › «abrir o Passeio e depois resolver a tarefa dá com_ajuda, 0 pontos e fora do ranking»<br>`resources/js/escritorio/Escritorio.test.tsx` › «o objeto de Passeio mostra o aviso "0 ponto" antes e só pede o conteúdo se o jogador confirmar» |
| E12 | Pista dada por NPC | Falas de NPC são texto fixo do JSON e o contrato proíbe os campos de pista, de solução e de código | `tests/Feature/Escritorio/ContratoDosEscritoriosTest.php` › «NPC não tem campo de pista nem código» |
| E13 | Saída da impressora mostra algo que o servidor não mandou | O objeto `saida` só renderiza a resposta da última tentativa já na tela | `resources/js/escritorio/Escritorio.test.tsx` › «a saída mostrada é a da resposta da tentativa, nunca outra» |

## Custo zero

- **Sem serviço novo.** O escritório é código, SVG e JSON no mesmo contêiner. Áudio é sintetizado no navegador (Web Audio), sem arquivo.
- **Sem fonte nova do Google.** As três famílias de hoje são hospedadas localmente.
- **Banda.** Uma época por chunk, carregada só na fase. Conferir o limite de tráfego de saída do Render antes de lançar (a conferir; `estrutura.md` registra só as horas).
- **Neon.** Duas tabelas pequenas, escrita em lote e limitada. Sem leitura nova por passo.
- **Groq.** O escritório não chama IA. NPC com IA fica fora da v2 (ver `ideias.md`).
- **Sem cartão em nenhum serviço**, como hoje.

## Observabilidade

A página `/status` já mostra tempo de correção, falhas por fase, tempo para acordar e uso da cota de IA. Para a v2, só se acrescenta: contagem de visitas ao escritório por fase (agregada, sem jogador), tempo da primeira cena e taxa de uso do atalho "Ir direto ao código". Os testes de `/status` continuam provando que nada de jogador vaza.
