# Diálogos de viagem do hello.*

Cada época termina e começa com uma **cena de diálogo**, no estilo de conversa rápida e cheia de bordão (a referência de tom é *Dave the Diver*): personagens excêntricos, piada de dev da época, farpa entre eles e, de vez em quando, um momento sincero. A cena de saída fecha a fase com recompensa e comentário. A de chegada funciona como briefing de missão e termina no gancho da próxima tarefa.

**Todos os personagens que falam são fictícios.** Pessoas reais (criadores de linguagens, de ferramentas, de redes) são só assunto: os personagens comentam, discutem e se emocionam com elas, e cada uma ganha um cartão "Quem foi", com silhueta, capa de livro, página ou logo. Nenhuma pessoa real tem fala inventada.

## Arquivos

| Arquivo | Anos | Tarefa que o jogador acabou de resolver | Gancho |
| --- | --- | --- | --- |
| `abertura.json` | 1984 → 1985 | nenhuma (o jogo começa) | `asm-1` |
| `viagem1.json` | 1985 → 1989 | `asm-5` O fechamento do festival (chefe) | `c-1` |
| `viagem2.json` | 1989 → 2000 | `c-5` A apuração das urnas (chefe) | `php-1` |
| `viagem3.json` | 2000 → 2005 | `php-5` O portal do cliente (chefe) | `sql-1` |
| `viagem4.json` | 2005 → 2015 | `sql-5` A liquidação do Dia dos Namorados (chefe) | `js-1` |
| `viagem5.json` | 2015 → 2026 | `js-5` A busca de pessoas, às 18h (chefe) | `md-1` |
| `final.json` | 2026 | `md-5` A entrega das 18:00 (chefe) | nenhum |
| `ponte_asm_sql.json` | 1985 → 2005 | `asm-5` O fechamento do festival (chefe) | `sql-1` |
| `ponte_sql_md.json` | 2005 → 2026 | `sql-5` A liquidação do Dia dos Namorados (chefe) | `md-1` |

As duas **pontes** são da versão 1 do jogo, que só tem Assembly, SQL e Agentes de IA. Elas substituem as viagens que passariam por C, PHP e JavaScript: `ponte_asm_sql` no lugar de `viagem1`, `viagem2` e `viagem3` (pula 1989 e 2000), e `ponte_sql_md` no lugar de `viagem4` e `viagem5` (pula 2015). Na versão 2, valem `viagem1` a `viagem5`. Os ids de tarefa seguem `docs/tarefas.v2.json`, e os chefes são `asm-5`, `c-5`, `php-5`, `sql-5`, `js-5` e `md-5`.

Nas pontes, o Hello explica em fala por que "pulou": só fica estável em três épocas (a máquina nua, os dados e os agentes), e as outras ficam atrás de um tapume com a placa "VERSÃO 2, EM BREVE". É piada do próprio Hello, e ele cita as pessoas e os marcos das épocas puladas (C, PHP, JavaScript) com cartão "Quem foi".
Cada arquivo tem de 21 a 24 nós (a rota mais longa passa por todos menos as opções não escolhidas), 1 ou 2 pontos de escolha, 4 a 5 personagens (9 no Final, com os recados dos antigos), no máximo 2 cartões "Quem foi", curtos, e de 2 a 6 anotações históricas. Cada fala cabe em uma ou duas linhas de balão.

## Estrutura de cada arquivo

```jsonc
{
  "id": "viagem1",                    // igual ao nome do arquivo
  "tipo": "abertura | viagem | ponte | final",
  "versao_esquema": 2,
  "de_ano": 1985, "para_ano": 1989,
  "local": "…",                       // onde acontece a CHEGADA
  "ambientacao": { "visual": "…", "sonora": "…" },   // para os animadores (chegada)
  "saida": { "local": "…", "ambientacao": { "visual": "…", "sonora": "…" } },
  "fase_origem": 1,                   // 0 = abertura, 1..6 = fases, final = 6
  "pula": [ {"ano": 1989, "linguagem": "C", "fase": 2} ],   // só nas pontes: as épocas em obras
  "referencia_tarefa": ["asm-4"],     // o que o jogador acabou de resolver
  "missao": {                         // null no final
    "titulo": "Um vetor que cresce",
    "briefing_no": "c22",             // nó da chegada que apresenta a missão (= gancho)
    "recompensa": { "texto": "…", "no": "s12" }      // nó da saída que entrega a recompensa
  },
  "gancho_proxima_fase": { "tarefa": "c-1", "no": "c22", "texto": "…" },  // null no final
  "gag_da_epoca": "…",                // o running gag do Hello nesta época
  "personagens": [ … ],
  "inicio": "s01",
  "nos": [ … ],
  "quem_foi": [ … ],                  // um por pessoa real citada
  "anotacoes_historicas": [ … ],
  "aviso_ficcional": "…"
}
```

### `personagens[]`

| Campo | O que é |
| --- | --- |
| `id`, `nome`, `papel` | Identificador, nome na tela e função na história. |
| `cor` | `#RRGGBB`, usada na caixa de fala e no retrato. |
| `humor_padrao` | Pose de retrato quando o nó não diz outra. Mesma lista de `emocao`. |
| `voz` | Como a pessoa fala (para quem escreve, anima e dubla). |
| `bordao` | A frase de assinatura. |
| `inspiracao` | O papel ou tipo real em que o personagem se inspira. Nunca uma pessoa. |
| `recorrente` | Só no Hello: `true`. |

**Hello** (`id: "hello"`) é o PC falante que atravessa as seis épocas, aparece em todos os arquivos e fala pelo menos 5 vezes em cada um. Tem um running gag por época: anuncia a própria memória com orgulho (`256K`, `640k`, `64 mega`, `512 mega`, `8 giga`, `200 mil tokens`) e leva uma gozação de quem está na sala. A voz muda com a máquina: caixa alta de prompt em 1985, minúsculas depois, frases completas e `quer que eu explique?` em 2026. O Final fecha o gag: quem diz "impressionante, né?" é a Tânia.

### `nos[]`

| Campo | Obrigatório | O que é |
| --- | --- | --- |
| `id` | sim | Minúsculas, números e `_`. Único no arquivo. |
| `cena` | sim | `saida` (época de partida, recompensa e despedida), `chegada` (época nova, briefing) ou `cartoes` (cartões "Quem foi" e fecho). A ordem é sempre saída, chegada, cartões. |
| `falante` | sim | `id` de um personagem, `narracao` ou `voce` (o jogador). Pessoa real nunca fala. |
| `emocao` | sim | Pose do retrato, uma de: `neutro`, `alegre`, `animado`, `curioso`, `preocupado`, `irritado`, `orgulhoso`, `nostalgico`, `surpreso`, `serio`, `brincalhao`, `cansado`, `envergonhado`, `triste`, `aliviado`, `pensativo`, `desconfiado`, `panico`, `empolgado`, `debochado`, `sincero`, `constrangido`, `sonolento`. |
| `texto` | sim | A fala. Até 280 caracteres; fala de personagem curta (a regra de bolso é uma linha de balão). |
| `acao` | não | Didascália curta, de 3 a 150 caracteres: o que a pessoa faz entre as falas. Mínimo de 25% dos nós. |
| `efeito` | não | Um objeto ou uma lista de objetos `{tipo, valor}`. Tipos: `som`, `musica`, `camera`, `tela`, `pausa`, `objeto`, `tremer`, `zoom`, `piscar`, `interjeicao` (o `valor` é o texto grande, como `!!` ou `...`). Mínimo de 8 por arquivo. |
| `ref_tarefa` | não | Id da tarefa (`asm-4`, `c-1`…) que o nó cita. Obrigatório no nó da referência (saída) e no nó do gancho (chegada). |
| `escolhas` | não | 2 ou 3 opções `{texto, efeito: {tipo: "tom", valor}, vai_para}`. Nó com `escolhas` não tem `vai_para`. |
| `vai_para` | sim, sem `escolhas` | Id do próximo nó, ou `null` no único nó final. |
| `cartao`, `midia` | só nos cartões | Id em `quem_foi` e a mídia mostrada: `silhueta`, `capa_de_livro`, `logo`, `pagina`, `poster` ou `tela`. Nunca retrato. |

### Escolhas: mudam o tom, não o resultado

Cada arquivo tem 1 ou 2 pontos de escolha, de 2 ou 3 opções. Cada opção tem um `efeito` de tipo `tom` com valor diferente: `caloroso`, `seco`, `brincalhao`, `curioso`, `humilde` ou `confiante`. A opção leva a uma réplica própria (um nó por opção, nunca dois caminhos para o mesmo nó) e todas as réplicas voltam ao mesmo nó seguinte. A tarefa, a recompensa e o gancho são os mesmos qualquer que seja a escolha. O jogo pode guardar o último `tom` escolhido para colorir falas futuras ou o resumo da jornada.

### `quem_foi[]`

`id`, `nome`, `aliases` (como aparecem no texto, em qualquer caixa), `anos`, `contribuicao` (até 330 caracteres, só fato), `fonte` (URL), `vivo` (`true`, `false` ou `null` quando não conferido) e `nos` (onde a pessoa é citada e o nó do cartão). Cada pessoa citada tem exatamente um cartão, no fim da viagem. Quem já morreu tem só fatos conferidos; quem pode estar vivo tem só fatos públicos e neutros, sem opinião atribuída. Citação literal só aparece como pôster, página de livro ou tela (nós de `narracao` com `efeito` do tipo `objeto`), nunca como fala de personagem.

A fonte que aparece no cartão, na tela, vem de `quem_foi[].fonte`, ligada ao nó pelo campo `cartao`; o texto do nó traz só nome, anos e contribuição.

### `anotacoes_historicas[]`

`id`, `tipo` (`fato`, `evento`, `ferramenta`, `cultura`, `giria` ou `preco`), `ano`, `fato`, `fonte` e `nos`. Só entra fato com fonte: uma URL ou um arquivo `docs/` do próprio projeto (por exemplo, as telas de `docs/tarefas.json`). O ano nunca é posterior à cena. As anotações servem aos animadores e a quem revisa: mostram de onde veio cada detalhe de cenário.

## Validação

```sh
python3 docs/dialogos/validar.py                  # confere os nove arquivos
python3 docs/dialogos/validar.py docs/dialogos viagem3   # só um (a pasta vem primeiro)
```

O script sai com código 1 se houver erro. Ele confere:

- esquema e tipos de todos os campos acima;
- ids duplicados, `vai_para` e `escolhas` quebrados, nós inalcançáveis, ciclos, e se todo nó chega ao nó final;
- convergência das escolhas e tons distintos por opção;
- limites: 12 a 30 nós, 1 a 2 pontos de escolha, 5 ou mais efeitos, 25% de nós com ação, Hello com 4 ou mais falas;
- a cadeia de anos (1984 → 1985 → 1989 → 2000 → 2005 → 2015 → 2026), os ids de tarefa (inclusive os chefes `-5`, conferidos com `docs/tarefas.v2.json` quando ele existe) e o par referência/gancho de cada arquivo;
- missão: briefing no nó do gancho e recompensa na cena de saída;
- pontes: `pula` igual ao esperado, uma fala do Hello com "versão 2", falas que citam cada época pulada e anos que casam com as viagens que a ponte substitui;
- anacronismo: uma lista de termos com o primeiro ano permitido (`internet` 1991, `orkut` 2004, `pix` 2020 e assim por diante), checada nó a nó contra o ano da cena (saída = `de_ano`, chegada = `para_ano`);
- pessoas reais: nunca como personagem, nunca como falante, citadas só com cartão "Quem foi" e fonte, sem verbo de fala atribuído a elas.

## Decisões

- **Cada viagem tem duas cenas**: a saída, na época que acabou, com recompensa; a chegada, na época nova, com o briefing. Entre as duas, uma passagem de tempo de uma linha, que casa com a animação dos protótipos (`Viagem1..5.dc.html`).
- **Hello é o guia recorrente.** Ele já existe no jogo (o arquivo `hello`), o protótipo de 2026 já o mostra falando, e o running gag da memória dá uma régua visível da passagem do tempo.
- **Os personagens também se repetem**: a professora, a monitora, o sysop, a dona da loja, a tech lead e o estagiário reaparecem na despedida da época seguinte e no recado do Final, para o jogador sentir a jornada acumulando.
- **Fatos de época vêm só das fontes abaixo.** O que não deu para confirmar ficou de fora (ver "Pendências").
- **SQL é PostgreSQL**, como manda o `CLAUDE.md`. Os diálogos de `sql-1` e `sql-4` falam de modelagem e de `SELECT ... FOR UPDATE`, sem sintaxe ou plano do MySQL.
- **Tarefas no texto vêm das telas do jogo** (`docs/tarefas.json`): `JCXZ`, `free`, `htmlspecialchars`, `mysql_escape_string`, `DECIMAL`, `FOR UPDATE`, debounce, estado e os quatro agentes com o login às 17:57.

## Pendências

- **Versão 1 do jogo:** resolvida pelas duas pontes. Falta ligar o jogo ao caminho certo: na versão 1, `abertura` → `ponte_asm_sql` → `ponte_sql_md` → `final`; na versão 2, `abertura` → `viagem1` … `viagem5` → `final`.
- **Datas do chefe sql-5 na rota da versão 2:** o chefe fala de junho de 2005 (Dia dos Namorados), e as pontes se encaixam nisso (chegada em maio, saída em 13 de junho). `viagem3` chega em maio de 2005 e `viagem4` sai em 12 de junho de 2005, com o chefe `sql-5`.
- **Chefes na rota da versão 2:** todas as viagens e as pontes citam os chefes (`asm-5`, `c-5`, `php-5`, `sql-5`, `js-5`). `viagem1` sai em 16/12/1985, às 17:58, e chega em 6/11/1989; `viagem2` sai em 21/12/1989, às 19:30, e chega em 14/8/2000.
- **Fatos que ficaram de fora por falta de fonte conferida**: data exata de lançamento de Windows 98, Node.js, React e Chrome; detalhes comerciais da bolha das pontocom no Brasil (a fala "a bolha estourou" da `viagem3` é cenário, sem anotação); início do ADSL (Speedy); BBS no Brasil antes de 1989; preços de época. O pulso único de madrugada está na `viagem2` porque a frase de 2000 do protótipo o cita; a fonte (Idec) documenta a regra, mas não o ano em que começou. Quando houver fonte, entram como `anotacoes_historicas` do tipo `preco` ou `fato`.
- **Fatos com fonte única ou secundária**, a revisar antes de publicar: as datas do Orkut (as fontes divergem: 22 ou 24 de janeiro de 2004; o jogo usa 22, como a Wikipédia em inglês, e registra a divergência em `docs/historia.md`, seção 14). Foram resolvidos com segunda fonte: o EDLIN (Wikipédia, `Edlin` e `86-DOS`: escrito por Tim Paterson em 1980 para o 86-DOS), o MySQL 5.0 (Betanews e eWeek: estável em 24 de outubro de 2005), o Patinho Feio (USP e Wikipédia) e o fim do Orkut (Google, 30 de setembro de 2014). Edson Fregni e a ligação com a Scopus saíram do texto porque nenhuma segunda fonte confirmou. Tim Paterson, Kernighan, Torvalds, Lerdorf, Eich, Resig e Weizenbaum estão com `vivo: null`: só se afirma fato público e neutro.
- **Gírias de época** (`giria`) não entraram nas anotações porque não achei fonte para elas; ficaram só como cor nos diálogos (bordões fictícios, "torpedo", "empréstimo afetivo", "ponto-com").
- **Nomes e locais fictícios** (Dona Marlene, Rubão, o coworking etc.) não precisam de fonte, mas conferem com o cenário (loja virtual em 2005, BBS e provedor em 2000, coworking em 2015).
- Os `emocao`, `efeito` e `midia` são sugestões para os animadores; os nomes podem mudar sem afetar o texto.

## Fontes

Os fatos de época foram checados em 22 de dezembro de 2026 com pesquisa na web. Onde as fontes divergem (por exemplo, o mês da conexão do LNCC à Bitnet, em 1988, ou o dia do lançamento do Orkut), o texto diz que divergem ou o fato ficou de fora.

- `docs/prototipo/Final.dc.html`: final/a5
- `docs/tarefas.json`: abertura/a6, viagem4/a6, viagem5/a7, final/a4
- `docs/tarefas.v2.json`: ponte_asm_sql/a2, ponte_sql_md/a2
- <https://amturing.acm.org/award_winners/codd_1000892.cfm>: viagem3/a6, viagem3/codd, ponte_asm_sql/a5, ponte_asm_sql/codd
- <https://archive.org/download/microsistemas/MicroSistemas003_text.pdf>: abertura/a2
- <https://archive.org/download/microsistemas/MicroSistemas048_text.pdf>: abertura/a7
- <https://betanews.com/2005/10/25/mysql-5-0-ready-for-primetime>: viagem3/a2
- <https://blog.ansi.org/ansi/origin-ansi-c-iso-c/>: viagem1/a2
- <https://cacm.acm.org/?p=911>: abertura/dijkstra
- <https://en.wikipedia.com/wiki/C_Programming_Language>: viagem1/kernighan
- <https://en.wikipedia.com/wiki/FISL>: viagem3/a4
- <https://en.wikipedia.org/wiki/%22Hello,_World!%22_program>: viagem1/a5, final/a1, final/a2, final/a3, final/kernighan, final/ritchie
- <https://en.wikipedia.org/wiki/1985_in_Brazil>: abertura/a3, ponte_asm_sql/a1
- <https://en.wikipedia.org/wiki/1989_Brazilian_presidential_election>: viagem1/a8
- <https://en.wikipedia.org/wiki/86-DOS>: viagem1/paterson
- <https://en.wikipedia.org/wiki/CBBS>: viagem2/a1
- <https://en.wikipedia.org/wiki/Edlin>: viagem1/a6
- <https://en.wikipedia.org/wiki/Randy_Suess>: viagem2/suess
- <https://en.wikipedia.org/wiki/Ward_Christensen>: viagem2/christensen
- <https://exame.com/tecnologia/bol-vs-uol-a-disputa-que-moldou-a-internet-brasileira-nos-anos-2000/>: viagem2/a4
- <https://history.navy.mil/research/histories/biographies-list/bios-h/hopper-grace.html>: abertura/hopper
- <https://historyofinformation.com/detail.php?entryid=2000>: viagem3/a7
- <https://martech.org/google-closing-down-orkut/>: viagem4/a3
- <https://normativos.bcb.gov.br/Votos/BCB/202519/Voto_do_BC_19_2025.pdf>: viagem5/a5, ponte_sql_md/a7
- <https://pcs.usp.br/blog/2022/09/26/poli-usp-comemora-os-50-anos-do-patinho-feio-primeiro-computador-brasileiro>: abertura/a5
- <https://planalto.gov.br/ccivil_03/_Ato2011-2014/2014/Lei/L12965.htm>: viagem4/a2
- <https://planalto.gov.br/ccivil_03/leis/L7232.htm>: abertura/a1
- <https://planalto.gov.br/ccivil_03/leis/L7646.htm>: viagem1/a1
- <https://revistapesquisa.fapesp.br/en/the-internets-early-days/>: viagem1/a7
- <https://ri.lwsa.tech/en/company/history/>: viagem2/a5
- <https://spectrum.ieee.org/why-people-demanded-privacy-to-confide-in-the-worlds-first-chatbot>: viagem5/a2, viagem5/weizenbaum
- <https://teletime.com.br/14/12/2005/telefonica-investiu-r-200-milhoes-para-adaptar-tarifacao/>: viagem3/a5
- <https://www.arxiv.org/pdf/2406.17650>: viagem5/a3, viagem5/lovelace
- <https://www.brasildefato.com.br/2017/06/12/dia-dos-namorados-foi-criado-em-1949-por-joao-doria-pai-do-prefeito-de-sao-paulo>: ponte_sql_md/a1
- <https://www.congressoemfoco.com.br/noticia/91375/o-que-muda-na-cobranca-do-telefone>: viagem2/a7
- <https://www.edm2.com/index.php/Turbo_C>: viagem1/a3
- <https://www.infoq.com/news/2015/06/ecmascript-2015-es6/>: viagem4/a1
- <https://www.minhaconexao.com.br/blog/internet/historia-da-internet>: viagem2/a3
- <https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html>: viagem1/ritchie, ponte_asm_sql/a7, ponte_asm_sql/ritchie
- <https://www.oreilly.com/library/view/speaking-javascript/9781449365028/ch04.html>: viagem4/a4, viagem4/eich, ponte_sql_md/a4, ponte_sql_md/eich
- <https://www.php.net/manual/pt_BR/history.php.php>: viagem2/a6, viagem2/lerdorf, ponte_asm_sql/a6, ponte_asm_sql/lerdorf
- <https://www.politize.com.br/dicionario/plano-verao/>: viagem1/a4
- <https://www.postgresql.org/docs/8.0/release.html>: viagem3/a1, ponte_asm_sql/a3
- <https://www.tecmundo.com.br/mercado/138482-historia-itautec-gigante-bancos-pcs-video.htm>: abertura/a4
- <https://www.tomshardware.com/software/linux/linux-is-34-years-old-today-linus-torvalds-meekly-announced-this-free-new-os-in-the-comp-os-minix-newsgroup-on-this-day-in-1991>: viagem3/torvalds
- <https://www.webdesignmuseum.org/gallery/jquery-2006>: viagem4/a5, viagem4/resig, ponte_sql_md/a5, ponte_sql_md/resig
- <https://www.wikipedia.com/wiki/Computing_Machinery_and_Intelligence>: viagem5/a1, viagem5/turing, ponte_sql_md/a3, ponte_sql_md/turing
- <https://www12.senado.leg.br/noticias/materias/2020/09/18/lei-geral-de-protecao-de-dados-entra-em-vigor>: viagem5/a4, ponte_sql_md/a6
- <https://www12.senado.leg.br/radio/1/noticia/2024/12/10/senado-envia-a-camara-proposta-que-regulamenta-uso-da-ia-no-brasil>: viagem5/a6, ponte_sql_md/a8
- <https://www2.senado.leg.br/jspui/bitstream/id/390130/1/noticia.htm>: viagem2/a2, viagem2/betinho

## Arquivos espelhados nos palcos

Os palcos não leem o JSON em tempo de execução para saber "onde estão". Dois mecanismos dependem dos ids dos nós:

- `cutscenes/abertura/ordem.ts`, `viagem1/ordem.ts` e `viagem2/ordem.ts` repetem a ordem dos nós do roteiro (`passou(no, 's12')`). Regenere-os quando o roteiro mudar.
- Os palcos de `viagem3`, `viagem4`, `viagem5`, `ponte_asm_sql`, `ponte_sql_md` e `final` usam o número do id (`s12` vale 12) em limiares como `n >= 12`. Por isso os roteiros enxutos mantêm os ids originais e removem nós sem renumerar. Ao cortar um nó, confira os limiares do palco.
