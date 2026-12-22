# Diálogos de viagem do hello.*

Cada época termina e começa com uma **cena de diálogo**, no estilo de conversa rápida e cheia de bordão (a referência de tom é *Dave the Diver*): personagens excêntricos, piada de dev da época, farpa entre eles e, de vez em quando, um momento sincero. A cena de saída fecha a fase com recompensa e comentário. A de chegada funciona como briefing de missão e termina no gancho da próxima tarefa.

**Todos os personagens que falam são fictícios.** Pessoas reais (criadores de linguagens, de ferramentas, de redes) são só assunto: os personagens comentam, discutem e se emocionam com elas, e cada uma ganha um cartão "Quem foi", com silhueta, capa de livro, página ou logo. Nenhuma pessoa real tem fala inventada.

## Arquivos

| Arquivo | Anos | Tarefa que o jogador acabou de resolver | Gancho |
| --- | --- | --- | --- |
| `abertura.json` | 1984 → 1985 | nenhuma (o jogo começa) | `asm-1` |
| `viagem1.json` | 1985 → 1989 | `asm-4` Fatorial recursivo | `c-1` |
| `viagem2.json` | 1989 → 2000 | `c-4` Dois erros de memória | `php-1` |
| `viagem3.json` | 2000 → 2005 | `php-4` Corrigir a injeção | `sql-1` |
| `viagem4.json` | 2005 → 2015 | `sql-4` Venda em dobro | `js-1` |
| `viagem5.json` | 2015 → 2026 | `js-4` Componente com estado | `md-1` |
| `final.json` | 2026 | `md-4` Injeção e avaliação | nenhum |

Cada arquivo tem de 46 a 64 nós, 3 pontos de escolha, 4 a 5 personagens (9 no Final, com os recados dos antigos), de 2 a 4 cartões "Quem foi" e de 5 a 7 anotações históricas.

## Estrutura de cada arquivo

```jsonc
{
  "id": "viagem1",                    // igual ao nome do arquivo
  "tipo": "abertura | viagem | final",
  "versao_esquema": 2,
  "de_ano": 1985, "para_ano": 1989,
  "local": "…",                       // onde acontece a CHEGADA
  "ambientacao": { "visual": "…", "sonora": "…" },   // para os animadores (chegada)
  "saida": { "local": "…", "ambientacao": { "visual": "…", "sonora": "…" } },
  "fase_origem": 1,                   // 0 = abertura, 1..6 = fases, final = 6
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

Cada arquivo tem 3 pontos de escolha. Cada opção tem um `efeito` de tipo `tom` com valor diferente: `caloroso`, `seco`, `brincalhao`, `curioso`, `humilde` ou `confiante`. A opção leva a uma réplica própria (um nó por opção, nunca dois caminhos para o mesmo nó) e todas as réplicas voltam ao mesmo nó seguinte. A tarefa, a recompensa e o gancho são os mesmos qualquer que seja a escolha. O jogo pode guardar o último `tom` escolhido para colorir falas futuras ou o resumo da jornada.

### `quem_foi[]`

`id`, `nome`, `aliases` (como aparecem no texto, em qualquer caixa), `anos`, `contribuicao` (até 330 caracteres, só fato), `fonte` (URL), `vivo` (`true`, `false` ou `null` quando não conferido) e `nos` (onde a pessoa é citada e o nó do cartão). Cada pessoa citada tem exatamente um cartão, no fim da viagem. Quem já morreu tem só fatos conferidos; quem pode estar vivo tem só fatos públicos e neutros, sem opinião atribuída. Citação literal só aparece como pôster, página de livro ou tela (nós de `narracao` com `efeito` do tipo `objeto`), nunca como fala de personagem.

A fonte que aparece no cartão, na tela, vem de `quem_foi[].fonte`, ligada ao nó pelo campo `cartao`; o texto do nó traz só nome, anos e contribuição.

### `anotacoes_historicas[]`

`id`, `tipo` (`fato`, `evento`, `ferramenta`, `cultura`, `giria` ou `preco`), `ano`, `fato`, `fonte` e `nos`. Só entra fato com fonte: uma URL ou um arquivo `docs/` do próprio projeto (por exemplo, as telas de `docs/tarefas.json`). O ano nunca é posterior à cena. As anotações servem aos animadores e a quem revisa: mostram de onde veio cada detalhe de cenário.

## Validação

```sh
python3 docs/dialogos/validar.py                  # confere os sete arquivos
python3 docs/dialogos/validar.py docs/dialogos viagem3   # só um (a pasta vem primeiro)
```

O script sai com código 1 se houver erro. Ele confere:

- esquema e tipos de todos os campos acima;
- ids duplicados, `vai_para` e `escolhas` quebrados, nós inalcançáveis, ciclos, e se todo nó chega ao nó final;
- convergência das escolhas e tons distintos por opção;
- limites: 25 a 70 nós, 2 a 3 escolhas por viagem, 8 ou mais efeitos, 25% de nós com ação, Hello com 5 ou mais falas;
- a cadeia de anos (1984 → 1985 → 1989 → 2000 → 2005 → 2015 → 2026), os ids de tarefa e o par referência/gancho de cada arquivo;
- missão: briefing no nó do gancho e recompensa na cena de saída;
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

- **Versão 1 do jogo (Assembly, SQL e Agentes de IA).** As viagens deste kit seguem a cadeia completa de seis fases. Na versão 1, as chegadas de 1989, 2000 e 2015 não existem, e as cenas que fazem referência a elas (por exemplo, a despedida da Bia, que depende da `viagem4`) precisam de diálogos-ponte. Isso fica para quando a versão 1 for fechada.
- **Fatos que ficaram de fora por falta de fonte conferida**: data exata de lançamento de Windows 98, Node.js, React e Chrome; detalhes comerciais da bolha das pontocom no Brasil (a fala "a bolha estourou" da `viagem3` é cenário, sem anotação); início do ADSL (Speedy); BBS no Brasil antes de 1989; preços de época. O pulso único de madrugada está na `viagem2` porque a frase de 2000 do protótipo o cita; a fonte (Idec) documenta a regra, mas não o ano em que começou. Quando houver fonte, entram como `anotacoes_historicas` do tipo `preco` ou `fato`.
- **Fatos com fonte única ou secundária**, a revisar antes de publicar: a participação de Edson Fregni na criação da Scopus (Wikipédia, `Patinho Feio`), o EDLIN no 86-DOS 0.2 (Wikipédia, `86-DOS`), a data do MySQL 5.0 (reportagem japonesa) e as datas do Orkut (as fontes divergem em alguns dias). Edson Fregni, Tim Paterson, Kernighan, Torvalds, Lerdorf, Eich, Resig e Weizenbaum estão com `vivo: null`: só se afirma fato público e neutro.
- **Gírias de época** (`giria`) não entraram nas anotações porque não achei fonte para elas; ficaram só como cor nos diálogos (bordões fictícios, "torpedo", "empréstimo afetivo", "ponto-com").
- **Nomes e locais fictícios** (Dona Marlene, Rubão, o coworking etc.) não precisam de fonte, mas conferem com o cenário (loja virtual em 2005, BBS e provedor em 2000, coworking em 2015).
- Os `emocao`, `efeito` e `midia` são sugestões para os animadores; os nomes podem mudar sem afetar o texto.

## Fontes

Os fatos de época foram checados em 22 de dezembro de 2026 com pesquisa na web. Onde as fontes divergem (por exemplo, o mês da conexão do LNCC à Bitnet, em 1988), o texto diz que divergem ou o fato ficou de fora.

- `docs/prototipo/Final.dc.html`: final/a5
- `docs/tarefas.json`: abertura/a6, viagem4/a6, viagem5/a7, final/a4
- <https://amturing.acm.org/award_winners/codd_1000892.cfm>: viagem3/a6, viagem3/codd
- <https://archive.org/download/microsistemas/MicroSistemas003_text.pdf>: abertura/a2
- <https://archive.org/download/microsistemas/MicroSistemas048_text.pdf>: abertura/a7
- <https://atmarkit.itmedia.co.jp/fdb/rensai/dbwatch2006/dbwatch200601_1.html>: viagem3/a2
- <https://blog.ansi.org/ansi/origin-ansi-c-iso-c/>: viagem1/a2
- <https://cacm.acm.org/?p=911>: abertura/dijkstra
- <https://canaltech.com.br/redes-sociais/15-anos-do-orkut-a-rede-social-que-ensinou-a-uma-geracao-o-que-e-a-internet-131441/>: viagem3/a3
- <https://canaltech.com.br/redes-sociais/20-anos-de-orkut-rede-social-ensinou-a-uma-geracao-o-que-e-internet-131441/>: viagem4/a3
- <https://en.wikipedia.com/wiki/C_Programming_Language>: viagem1/kernighan
- <https://en.wikipedia.com/wiki/FISL>: viagem3/a4
- <https://en.wikipedia.org/wiki/%22Hello,_World!%22_program>: viagem1/a5, final/a1, final/a2, final/a3, final/kernighan, final/ritchie
- <https://en.wikipedia.org/wiki/1985_in_Brazil>: abertura/a3
- <https://en.wikipedia.org/wiki/86-DOS>: viagem1/a6, viagem1/paterson
- <https://en.wikipedia.org/wiki/CBBS>: viagem2/a1
- <https://en.wikipedia.org/wiki/Patinho_Feio>: abertura/a5, abertura/fregni
- <https://en.wikipedia.org/wiki/Randy_Suess>: viagem2/suess
- <https://en.wikipedia.org/wiki/Ward_Christensen>: viagem2/christensen
- <https://exame.com/tecnologia/bol-vs-uol-a-disputa-que-moldou-a-internet-brasileira-nos-anos-2000/>: viagem2/a4
- <https://history.navy.mil/research/histories/biographies-list/bios-h/hopper-grace.html>: abertura/hopper
- <https://historyofinformation.com/detail.php?entryid=2000>: viagem3/a7
- <https://normativos.bcb.gov.br/Votos/BCB/202519/Voto_do_BC_19_2025.pdf>: viagem5/a5
- <https://planalto.gov.br/ccivil_03/_Ato2011-2014/2014/Lei/L12965.htm>: viagem4/a2
- <https://planalto.gov.br/ccivil_03/leis/L7232.htm>: abertura/a1
- <https://planalto.gov.br/ccivil_03/leis/L7646.htm>: viagem1/a1
- <https://revistapesquisa.fapesp.br/en/the-internets-early-days/>: viagem1/a7
- <https://ri.lwsa.tech/en/company/history/>: viagem2/a5
- <https://spectrum.ieee.org/why-people-demanded-privacy-to-confide-in-the-worlds-first-chatbot>: viagem5/a2, viagem5/weizenbaum
- <https://teletime.com.br/14/12/2005/telefonica-investiu-r-200-milhoes-para-adaptar-tarifacao/>: viagem3/a5
- <https://www.arxiv.org/pdf/2406.17650>: viagem5/a3, viagem5/lovelace
- <https://www.congressoemfoco.com.br/noticia/91375/o-que-muda-na-cobranca-do-telefone>: viagem2/a7
- <https://www.edm2.com/index.php/Turbo_C>: viagem1/a3
- <https://www.infoq.com/news/2015/06/ecmascript-2015-es6/>: viagem4/a1
- <https://www.minhaconexao.com.br/blog/internet/historia-da-internet>: viagem2/a3
- <https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html>: viagem1/ritchie
- <https://www.oreilly.com/library/view/speaking-javascript/9781449365028/ch04.html>: viagem4/a4, viagem4/eich
- <https://www.php.net/manual/pt_BR/history.php.php>: viagem2/a6, viagem2/lerdorf
- <https://www.politize.com.br/dicionario/plano-verao/>: viagem1/a4
- <https://www.postgresql.org/docs/8.0/release.html>: viagem3/a1
- <https://www.tecmundo.com.br/mercado/138482-historia-itautec-gigante-bancos-pcs-video.htm>: abertura/a4
- <https://www.tomshardware.com/software/linux/linux-is-34-years-old-today-linus-torvalds-meekly-announced-this-free-new-os-in-the-comp-os-minix-newsgroup-on-this-day-in-1991>: viagem3/torvalds
- <https://www.webdesignmuseum.org/gallery/jquery-2006>: viagem4/a5, viagem4/resig
- <https://www.wikipedia.com/wiki/Computing_Machinery_and_Intelligence>: viagem5/a1, viagem5/turing
- <https://www12.senado.leg.br/noticias/materias/2020/09/18/lei-geral-de-protecao-de-dados-entra-em-vigor>: viagem5/a4
- <https://www12.senado.leg.br/radio/1/noticia/2024/12/10/senado-envia-a-camara-proposta-que-regulamenta-uso-da-ia-no-brasil>: viagem5/a6
- <https://www2.senado.leg.br/jspui/bitstream/id/390130/1/noticia.htm>: viagem2/a2, viagem2/betinho
