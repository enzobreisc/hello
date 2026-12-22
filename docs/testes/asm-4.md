# asm-4 · Fatorial recursivo: testes escondidos

Fase 1 · 1985 · Assembly. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de Assembly funcionam (todos os testes desta tarefa)
- O interpretador (PHP, no servidor) roda o programa do jogador com limite de 10.000 instruções e 64 KB de memória simulada. Ao estourar o limite, o resultado é 'interrompido', e o teste reprova.
- No terminal do jogador, os registradores começam em 0000 (como no DEBUG). Nos testes escondidos eles começam 'sujos', com A5A5h (SP começa em 0000), para pegar quem confia em valor inicial.
- Cada teste substitui as linhas de dados do segmento DADOS (NUMS, N, TEXTO, VALOR, SINAL, VENDAS...) e confere só o que importa: registradores e memória citados, o texto impresso (INT 21h, função 2, mais a função 4Ch para terminar) e a contagem de instruções. IP, segmentos e flags não são conferidos.
- 'Instruções' é o tamanho do traço do interpretador. Os limites de instruções dos testes têm folga sobre a solução de referência.

```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Fatorial de 5 (funcionar)

Objetivo: A rotina chama a si mesma, guarda o que precisa e volta com 120 em AX.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>MASM HELLO;
A>LINK HELLO;
A>DEBUG HELLO.EXE
-G 18
AX=0078  BX=0005  CX=0000  DX=0000  SP=0000  BP=0000  SI=0000  DI=0000
DS=0915  ES=0905  SS=0915  CS=0916  IP=0018   NV UP EI PL NZ NA PE NC
-_
```

### asm-4-e1-t1 · 5! = 120

- **Entrada:** N = 5
- **Saída esperada:** AX = 0078h, BX = 0005h
- **O que prova:** A multiplicação encadeada devolve o valor certo.

### asm-4-e1-t2 · a pilha volta ao início

- **Entrada:** N = 5
- **Saída esperada:** SP = 0000h no fim; profundidade máxima de 18 bytes
- **O que prova:** Todo CALL teve o seu RET e todo PUSH o seu POP; cada nível custa 4 bytes.

### asm-4-e1-t3 · registradores sujos não vazam

- **Entrada:** N = 3; BX = A5A5h antes do programa
- **Saída esperada:** AX = 0006h
- **O que prova:** BX só pode entrar na multiplicação depois do POP BX, não com o valor que estava lá.

## Etapa 2 · Casos-base e profundidade (borda)

Objetivo: 0!, 1! e o maior valor que cabe: 8!. A pilha cresce na medida certa.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>MASM HELLO;
A>LINK HELLO;
A>DEBUG HELLO.EXE
-G 18
AX=9D80  BX=0008  CX=0000  DX=0000  SP=0000  BP=0000  SI=0000  DI=0000
DS=0915  ES=0905  SS=0915  CS=0916  IP=0018   NV UP EI PL NZ NA PE NC
-_
```

### asm-4-e2-t1 · 0! = 1

- **Entrada:** N = 0
- **Saída esperada:** AX = 0001h, DX = 0000h
- **O que prova:** O caso base também cobre o zero (JBE, não JE).

### asm-4-e2-t2 · 1! = 1

- **Entrada:** N = 1
- **Saída esperada:** AX = 0001h, nenhuma chamada recursiva
- **O que prova:** O caso base não empilha nada além do ponto de volta (2 bytes).

### asm-4-e2-t3 · 7! = 5040

- **Entrada:** N = 7
- **Saída esperada:** AX = 13B0h
- **O que prova:** Valor intermediário de uma conta mais longa.

### asm-4-e2-t4 · 8! = 40320 cabe em 16 bits

- **Entrada:** N = 8
- **Saída esperada:** AX = 9D80h, DX = 0000h, profundidade de pilha no máximo 32 bytes
- **O que prova:** O maior fatorial que cabe em uma palavra; a pilha usa 30 bytes (2 + 7 x 4).

## Etapa 3 · Entrada fora do limite (endurecer)

Objetivo: Recusar o que não cabe, sem recursar à toa, e deixar o estado limpo para a próxima conta.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>MASM HELLO;
A>LINK HELLO;
A>DEBUG HELLO.EXE
-G 18
AX=0000  BX=0000  CX=0000  DX=FFFF  SP=0000  BP=0000  SI=0000  DI=0000
DS=0915  ES=0905  SS=0915  CS=0916  IP=0018   NV UP EI PL NZ NA PE NC
-_
```

### asm-4-e3-t1 · 9! não cabe em 16 bits

- **Entrada:** N = 9
- **Saída esperada:** AX = 0000h, DX = FFFFh, no máximo 20 instruções
- **O que prova:** 362.880 > 65.535: a rotina avisa o erro em vez de devolver um número truncado (9! truncado seria 8980h).

### asm-4-e3-t2 · N gigante não recursa

- **Entrada:** N = 0FFFFh
- **Saída esperada:** AX = 0000h, DX = FFFFh, pilha nunca usada (profundidade 0)
- **O que prova:** Sem a guarda, 65.535 chamadas gastariam 256 KB de pilha, mais do que os 64 KB da memória simulada.

### asm-4-e3-t3 · erro não contamina a conta seguinte

- **Entrada:** O teste roda INICIO duas vezes: N = 9 e depois N = 5
- **Saída esperada:** segunda execução: AX = 0078h, DX = 0000h
- **O que prova:** A marca de erro em DX precisa ser limpa antes de cada cálculo.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```nasm
DADOS   SEGMENT
N       DW   5
DADOS   ENDS
CODIGO  SEGMENT
        ASSUME CS:CODIGO, DS:DADOS
FAT     PROC NEAR
        CMP  AX, 1
        JBE  BASE
        PUSH AX
        DEC  AX
        CALL FAT
        POP  BX
        MUL  BX
        RET
BASE:   MOV  AX, 1
        RET
FAT     ENDP
INICIO: MOV  AX, DADOS
        MOV  DS, AX
        MOV  AX, N
        CMP  AX, 8
        JA   ERRO
        XOR  DX, DX
        CALL FAT
        JMP  FIM
ERRO:   XOR  AX, AX
        MOV  DX, 0FFFFH
FIM:    NOP
CODIGO  ENDS
        END  INICIO
```
