# v2: roteiro de construção

Cada etapa termina com **testes passando e algo no ar atrás do flag `HELLO_ESCRITORIO`**, como pede `docs/estrutura.md` ("Ordem de construção"). A rota da v1 fica intacta até a última etapa. Esforço em P, M, G (ver `tecnologia.md`).

## As etapas

| Etapa | Entrega | Testes | Esforço | Depende de |
| --- | --- | --- | --- | --- |
| **E0. Contrato** | `docs/escritorios/` com o JSON de 1985 só de esqueleto, `CarregadorDeEscritorio`, `Catalogo`, validador (`validar.py` e `ContratoDosEscritoriosTest`), flag `HELLO_ESCRITORIO`, prop `escritorio` em `/fase/N` (nula com o flag desligado) | Unit do carregador (E3), contrato (E8, E9, E12), `PaginasTest` provando que a v1 não mudou | M | nada |
| **E1. Motor e 1985** | `useEscritorio`, grafo de waypoints, cena SVG de 1985 com os 14 pontos, lista "Aqui perto", câmera de 390 px, integração com `MesaDaEra` e o editor, atalho "Ir direto ao código". No ar atrás do flag | Vitest: teclado, foco, reduced motion, lista igual à cena, texto como dado (E8, E13); Playwright **não existe** hoje: conferir à mão no navegador do Orca, sempre mudo, como a v1 fez | G | E0 |
| **E2. Marcos e conquistas** | Migration `marcos_escritorio` e `conquistas`, `POST /escritorio/{fase}/marcos` em lote, "Nova jornada" zera, conquistas cosméticas do 1985 | E1, E2, E5, E6, E7, E10 de `arquitetura.md` | M | E0 (pode andar em paralelo com E1) |
| **E3. Escritório de 1989** | `docs/escritorios/1989.json`, cena, NPCs, fax, BBS, listagem | contrato + Vitest da cena | M | E1 |
| **E4. Escritório de 2000** | idem, com Carteiro, Psiu e #agencia | idem | M | E1 |
| **E5. Escritório de 2005** | idem, com a etiqueta do kit e o armário do servidor | idem | M | E1 |
| **E6. Escritório de 2015** | idem, com o quadro de cartões | idem | M | E1 |
| **E7. Escritório de 2026 e a parede de lembranças** | idem, com a tela de alertas e a parede que alimenta o Final | idem + `LembrancasTest` (derivadas de `progressos`) | M | E1, E2 |
| **E8. Sons de época** | Síntese por época, controle único, selos visuais | `som.test.ts` ampliado | M | E1 (pode andar em paralelo com E3 a E7) |
| **E9. "Ver por dentro" e métricas** | `/spec` e `/status` como objeto do escritório de 2026, `/status` ampliado | `StatusTest` ampliado, `VazamentoTest` | M | E0; melhor depois de E1 para usar a cena |
| **E10. Segurança nova** | CSP report, `audit` e segredos no CI, fuzz do Lexer, troca e exclusão de conta | um teste por item (ver `ideias.md` §1.3) | M | nada (paralela) |
| **E11. Passeio no escritório** | Passeio guiado dentro da cena | `PasseioTest` ampliado, `ContratoDosEscritoriosTest` | M | E1 |
| **E12. Ligar e lançar** | Flag ligado por padrão, README, vídeo, teste de carga com o escritório, tabela de segurança atualizada | `TabelaDeSegurancaTest` lendo as linhas E1 a E13 | M | tudo acima |
| **E13. Extras (v2.1)** | Modo desafio, ranking por temporada, cartão de compartilhar, bicos, novos corretores, inglês parcial | um teste por item | G cada | E12 |

## Caminho crítico

`E0 → E1 → (E3, E4, E5, E6, E7 em paralelo) → E12`. O resto cabe em paralelo.

## O que paraleliza em worktrees

Regra de ouro: **só depois de E0 e E1**. O contrato precisa estar fechado e o motor precisa existir, senão cada worktree inventa a sua cena.

| Worktree | Escopo | Arquivos que toca | Conflito esperado |
| --- | --- | --- | --- |
| `esc-1989` | E3 | `docs/escritorios/1989.json`, `resources/js/escritorio/1989/`, testes da época | Só `registro.ts` (uma linha por época). Solução: o registro lista as épocas num mapa de uma linha cada |
| `esc-2000` | E4 | idem, `2000` | idem |
| `esc-2005` | E5 | idem, `2005` | idem |
| `esc-2015` | E6 | idem, `2015` | idem |
| `esc-2026` | E7 | idem, `2026`, mais a parede de lembranças | `Final` (se mexer) |
| `esc-sons` | E8 | `resources/js/cutscenes/comum/som*.ts`, `escritorio/sons/` | `som.ts` |
| `esc-seguranca` | E10 | `.github/workflows/`, `tests/Feature/Seguranca/`, `app/Contas/` | `docs/seguranca.md` (uma linha por item) |
| `esc-por-dentro` | E9 | `app/Status/`, `resources/js/paginas/Status.tsx`, objeto no escritório de 2026 | `Status` |

Combinados para não colidir:

- **Cada época só mexe na própria pasta.** O motor (`resources/js/escritorio/motor/`) é congelado depois de E1; mudança nele vira PR próprio.
- **`docs/seguranca.md` e a tabela de `estrutura.md`**: cada worktree acrescenta **uma linha** e o nome do teste, e o `TabelaDeSegurancaTest` falha se faltar.
- **Revisão cruzada**: o worker de uma época confere no navegador e compara com a vizinha antes de entregar (regra de `direcao-v2.md` §4).
- **Skill `frontend-design`** em todo escritório, e verificação em 390 px e 1440 px.

## Marcos de entrega (para o dono ver algo)

1. **Fim de E1**: o jogador entra no laboratório de 1985, anda, atende o telefone e abre o editor. Já é mostrável.
2. **Fim de E7**: as seis épocas têm escritório. A parede de lembranças fecha o Final.
3. **Fim de E12**: flag ligado, README e vídeo atualizados.

## Critérios de pronto de cada etapa

- `HELLO_EXIGIR_DESCARTAVEL=1 composer test` verde, Vitest verde, `tsc` verde, Pint e Larastan limpos.
- Verificado no navegador a 390 e 1440 px, sempre mudo.
- Sem alteração de comportamento da v1 com o flag desligado (os testes da v1 continuam rodando sem mudança).
- `docs/seguranca.md` atualizado quando a etapa traz proteção nova.
