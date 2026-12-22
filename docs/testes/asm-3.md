# asm-3 · Imprimir em decimal: testes escondidos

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

## Etapa 1 · Imprimir 1985 (funcionar)

Objetivo: Dividir por 10, empilhar os restos, desempilhar e imprimir cada algarismo.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>MASM HELLO;
A>LINK HELLO;
A>HELLO
1985
A>_
```

### asm-3-e1-t1 · imprime 1985 e pula a linha

- **Entrada:** VALOR = 1985, SINAL = 0
- **Saída esperada:** terminal: '1985' CR LF
- **O que prova:** O laço de divisão e o de impressão fecham a conta (4 algarismos).

### asm-3-e1-t2 · algarismos na ordem certa

- **Entrada:** VALOR = 120
- **Saída esperada:** terminal: '120' CR LF
- **O que prova:** A pilha desvira a ordem; imprimir direto sairia '021'.

### asm-3-e1-t3 · pilha equilibrada ao terminar

- **Entrada:** VALOR = 1985
- **Saída esperada:** SP = 0000h quando a função 4Ch é chamada
- **O que prova:** Cada PUSH teve o seu POP: CX contou os algarismos certos.

## Etapa 2 · Zero, cem e o maior valor (borda)

Objetivo: Casos que quebram a regra 'divida até acabar': zero, zeros no meio e 65.535.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>MASM HELLO;
A>LINK HELLO;
A>HELLO
0
A>_
```

### asm-3-e2-t1 · zero imprime 0

- **Entrada:** VALOR = 0
- **Saída esperada:** terminal: '0' CR LF
- **O que prova:** O teste de fim de laço fica depois da divisão (laço 'faça enquanto'); testar antes imprime nada.

### asm-3-e2-t2 · um algarismo

- **Entrada:** VALOR = 7
- **Saída esperada:** terminal: '7' CR LF
- **O que prova:** O laço roda uma vez só.

### asm-3-e2-t3 · zeros no meio e no fim

- **Entrada:** VALOR = 100
- **Saída esperada:** terminal: '100' CR LF
- **O que prova:** O resto zero também é algarismo e entra na pilha.

### asm-3-e2-t4 · maior palavra sem sinal

- **Entrada:** VALOR = 0FFFFh, SINAL = 0
- **Saída esperada:** terminal: '65535' CR LF
- **O que prova:** DIV BX com DX zerado não estoura. Se DX ficou sujo, o quociente não cabe e o interpretador acusa erro.

## Etapa 3 · Números com sinal (endurecer)

Objetivo: Imprimir negativos: o hífen, a negação e o menor valor de todos.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>MASM HELLO;
A>LINK HELLO;
A>HELLO
-1985
A>_
```

### asm-3-e3-t1 · negativo com hífen

- **Entrada:** VALOR = 0F83Fh (-1985), SINAL = 1
- **Saída esperada:** terminal: '-1985' CR LF
- **O que prova:** Reconhece o bit de sinal, imprime '-' e converte o valor negado.

### asm-3-e3-t2 · menos um

- **Entrada:** VALOR = 0FFFFh, SINAL = 1
- **Saída esperada:** terminal: '-1' CR LF
- **O que prova:** O mesmo 65535 do teste anterior vira -1 quando SINAL = 1.

### asm-3-e3-t3 · o menor valor de 16 bits

- **Entrada:** VALOR = 8000h, SINAL = 1
- **Saída esperada:** terminal: '-32768' CR LF
- **O que prova:** Negar 8000h dá 8000h de novo. Dividindo como número sem sinal, ele vira 32768 e a saída fica certa.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```nasm
DADOS   SEGMENT
VALOR   DW   1985
SINAL   DB   0
DADOS   ENDS
CODIGO  SEGMENT
        ASSUME CS:CODIGO, DS:DADOS
INICIO: MOV  AX, DADOS
        MOV  DS, AX
        MOV  AX, VALOR
        CMP  SINAL, 0
        JE   CONVERTE
        CMP  AX, 8000H
        JB   CONVERTE
        PUSH AX
        MOV  DL, '-'
        MOV  AH, 2
        INT  21H
        POP  AX
        XOR  AX, 0FFFFH
        INC  AX
CONVERTE: MOV BX, 10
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
        MOV  DL, 13
        MOV  AH, 2
        INT  21H
        MOV  DL, 10
        INT  21H
        MOV  AH, 4CH
        INT  21H
CODIGO  ENDS
        END  INICIO
```
