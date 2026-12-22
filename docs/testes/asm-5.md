# asm-5 · Desafio: o fechamento do festival: testes escondidos

Fase 1 · 1985 · Assembly · DESAFIO DE FASE (chefe). **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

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

## Etapa 1 · Montar o relatório (funcionar)

Objetivo: As três linhas da amostra saem exatamente como pedido, uma rotina por tarefa.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>HELLO
ROCK IN RIO 85
TOTAL: 65000
ORDENS: 120
A>_
```

### asm-5-e1-t1 · saída completa da amostra

- **Entrada:** VENDAS = 12000, 15000, 9000, 18000, 11000; NBANDAS = 5
- **Saída esperada:** terminal: 'ROCK IN RIO 85' CRLF 'TOTAL: 65000' CRLF 'ORDENS: 120' CRLF
- **O que prova:** Todas as rotinas funcionam juntas, na ordem certa e sem texto sobrando.

### asm-5-e1-t2 · título invertido no lugar

- **Entrada:** mesma amostra
- **Saída esperada:** memória em TITULO = 'ROCK IN RIO 85' (14 bytes)
- **O que prova:** A inversão foi feita no buffer, sem cópia.

### asm-5-e1-t3 · uma rotina para cada trabalho

- **Entrada:** mesma amostra
- **Saída esperada:** o traço tem CALLs para pelo menos 6 rótulos diferentes (INVERTE, ESCREVE, SOMA, IMPDEC, NL, FATORIAL) e SP = 0000h no fim
- **O que prova:** O programa foi quebrado em rotinas de verdade, com a pilha equilibrada.

## Etapa 2 · Pontas do relatório (borda)

Objetivo: Sem vendas, título de uma letra e zero bandas: o relatório continua certo.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>HELLO
ROCK IN RIO 85
TOTAL: 0
ORDENS: 120
A>_
```

### asm-5-e2-t1 · nenhuma venda

- **Entrada:** VENDAS vazia (NV = 0)
- **Saída esperada:** linha 2 = 'TOTAL: 0'
- **O que prova:** SOMA com CX = 0 não pode virar 65.536 voltas.

### asm-5-e2-t2 · título de uma letra

- **Entrada:** TITULO = 'X'
- **Saída esperada:** linha 1 = 'X'
- **O que prova:** INVERTE com um byte não troca nada e ESCREVE imprime uma letra.

### asm-5-e2-t3 · zero bandas

- **Entrada:** NBANDAS = 0
- **Saída esperada:** linha 3 = 'ORDENS: 1'
- **O que prova:** 0! = 1: o caso base cobre o zero.

## Etapa 3 · Convenção e limites (endurecer)

Objetivo: Totais que estouram, entradas inválidas, registradores preservados e orçamento de instruções.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>HELLO
ROCK IN RIO 85
TOTAL: 65535
ORDENS: ERRO
A>_
```

### asm-5-e3-t1 · total estoura e trava

- **Entrada:** VENDAS = 40000, 40000
- **Saída esperada:** linha 2 = 'TOTAL: 65535'
- **O que prova:** A saturação da tarefa 1 continua valendo dentro do programa maior.

### asm-5-e3-t2 · nove bandas dão ERRO

- **Entrada:** NBANDAS = 9
- **Saída esperada:** linha 3 = 'ORDENS: ERRO'; o programa termina normalmente com AH = 4Ch
- **O que prova:** A guarda da tarefa 4 e um caminho de texto alternativo.

### asm-5-e3-t3 · rotinas preservam BX, CX, SI e DI

- **Entrada:** mesma amostra, com BX, CX, SI e DI conferidos em todo CALL/RET
- **Saída esperada:** BX, CX, SI e DI iguais antes e depois de SOMA, INVERTE, ESCREVE, NL, IMPDEC e FATORIAL
- **O que prova:** É a convenção de chamada: o INICIO pode confiar nos registradores dele.

### asm-5-e3-t4 · duzentas noites cabem no orçamento

- **Entrada:** VENDAS = 200 noites de 50 ingressos
- **Saída esperada:** linha 2 = 'TOTAL: 10000' em no máximo 2.500 instruções
- **O que prova:** A soma é um laço enxuto; o limite de 10.000 instruções do interpretador é real.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```nasm
DADOS   SEGMENT
VENDAS  DW   12000, 15000, 9000, 18000, 11000
NV      EQU  ($-VENDAS)/2
TITULO  DB   '58 OIR NI KCOR'
NT      EQU  $-TITULO
NBANDAS DW   5
ROT1    DB   'TOTAL: '
NR1     EQU  $-ROT1
ROT2    DB   'ORDENS: '
NR2     EQU  $-ROT2
ROTE    DB   'ERRO'
NE      EQU  $-ROTE
DADOS   ENDS
CODIGO  SEGMENT
        ASSUME CS:CODIGO, DS:DADOS
SOMA    PROC NEAR
        XOR  AX, AX
        JCXZ SFIM
        PUSH SI
        PUSH CX
SLACO:  ADD  AX, [SI]
        JC   SSAT
        ADD  SI, 2
        LOOP SLACO
        JMP  SSAI
SSAT:   MOV  AX, 0FFFFH
SSAI:   POP  CX
        POP  SI
SFIM:   RET
SOMA    ENDP
INVERTE PROC NEAR
        JCXZ IFIM
        PUSH SI
        PUSH DI
        PUSH CX
        PUSH AX
        MOV  DI, SI
        ADD  DI, CX
        DEC  DI
ITROCA: CMP  SI, DI
        JAE  ISAI
        MOV  AL, [SI]
        XCHG AL, [DI]
        MOV  [SI], AL
        INC  SI
        DEC  DI
        JMP  ITROCA
ISAI:   POP  AX
        POP  CX
        POP  DI
        POP  SI
IFIM:   RET
INVERTE ENDP
ESCREVE PROC NEAR
        JCXZ EFIM
        PUSH SI
        PUSH CX
        PUSH AX
        PUSH DX
ELE:    MOV  DL, [SI]
        MOV  AH, 2
        INT  21H
        INC  SI
        LOOP ELE
        POP  DX
        POP  AX
        POP  CX
        POP  SI
EFIM:   RET
ESCREVE ENDP
NL      PROC NEAR
        PUSH AX
        PUSH DX
        MOV  DL, 13
        MOV  AH, 2
        INT  21H
        MOV  DL, 10
        INT  21H
        POP  DX
        POP  AX
        RET
NL      ENDP
IMPDEC  PROC NEAR
        PUSH BX
        PUSH CX
        MOV  BX, 10
        XOR  CX, CX
DIVIDE: XOR  DX, DX
        DIV  BX
        PUSH DX
        INC  CX
        OR   AX, AX
        JNZ  DIVIDE
MOSTRA: POP  DX
        ADD  DL, '0'
        MOV  AH, 2
        INT  21H
        LOOP MOSTRA
        POP  CX
        POP  BX
        RET
IMPDEC  ENDP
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
FATORIAL PROC NEAR
        PUSH BX
        CMP  AX, 8
        JA   FERRO
        XOR  DX, DX
        CALL FAT
        JMP  FSAI
FERRO:  XOR  AX, AX
        MOV  DX, 0FFFFH
FSAI:   POP  BX
        RET
FATORIAL ENDP
INICIO: MOV  AX, DADOS
        MOV  DS, AX
        MOV  SI, OFFSET TITULO
        MOV  CX, NT
        CALL INVERTE
        CALL ESCREVE
        CALL NL
        MOV  SI, OFFSET ROT1
        MOV  CX, NR1
        CALL ESCREVE
        MOV  SI, OFFSET VENDAS
        MOV  CX, NV
        CALL SOMA
        CALL IMPDEC
        CALL NL
        MOV  SI, OFFSET ROT2
        MOV  CX, NR2
        CALL ESCREVE
        MOV  AX, NBANDAS
        CALL FATORIAL
        CMP  DX, 0FFFFH
        JE   ERRO
        CALL IMPDEC
        JMP  FINAL
ERRO:   MOV  SI, OFFSET ROTE
        MOV  CX, NE
        CALL ESCREVE
FINAL:  CALL NL
        MOV  AH, 4CH
        INT  21H
CODIGO  ENDS
        END  INICIO
```
