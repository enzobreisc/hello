# Montador

Interpretador de Assembly (Lexer, Parser, Montador, Maquina, Traco) e o corretor da fase 1 (`CorretorAssembly`).

Tudo está documentado em `docs/montador.md`: modelo de memória, instruções aceitas, formato do traço (JSON), os testes escondidos e as regras de segurança.

- `Testes/`: os testes escondidos de `asm-1` a `asm-5`, por id. Só existem no servidor.
- O código do jogador só passa por `Lexer`, `Parser`, `Montador` e `Maquina`, que não usam `eval`, shell nem arquivos (há um teste que confere isso).
