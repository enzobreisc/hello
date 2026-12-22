# asm-2 · Inverter um texto: testes escondidos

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

## Etapa 1 · Inverter no lugar (funcionar)

Objetivo: TEXTO passa de 'olleh' para 'hello' sem área auxiliar.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>MASM HELLO;
A>LINK HELLO;
A>DEBUG HELLO.EXE
-G
Program terminated normally
-D 0 4
0915:0000  68 65 6C 6C 6F                     hello
-_
```

### asm-2-e1-t1 · olleh vira hello

- **Entrada:** TEXTO = 'olleh' (N = 5)
- **Saída esperada:** memória em DS:0000 = 68 65 6C 6C 6F ('hello')
- **O que prova:** A troca por XCHG funciona e DI começa no último byte, não depois dele.

### asm-2-e1-t2 · nenhum byte fora dos textos é escrito

- **Entrada:** TEXTO = 'olleh' e TEXTO2 = 'odnum'; o teste vigia todos os endereços escritos até o fim do programa
- **Saída esperada:** escritas somente dentro de TEXTO (DS:0000 a DS:0004) e de TEXTO2 (DS:0005 a DS:0009): nenhuma antes, nenhuma depois e nenhuma em outra área (o byte do meio de cada texto nem precisa ser escrito)
- **O que prova:** Prova que a inversão não usou outra área de memória nem passou do fim de cada texto.

### asm-2-e1-t3 · o encontro dos ponteiros

- **Entrada:** TEXTO = 'olleh'
- **Saída esperada:** SI = 0002h e DI = 0002h na saída do laço da rotina (antes de restaurar)
- **O que prova:** Com tamanho ímpar os ponteiros se encontram no byte do meio, que não precisa de troca.

## Etapa 2 · Todos os tamanhos (borda)

Objetivo: Tamanho par, ímpar, uma letra e texto vazio (que expõe o JAE sem sinal).

Terminal esperado no jogo (exemplo desta etapa):

```text
A>MASM HELLO;
A>LINK HELLO;
A>DEBUG HELLO.EXE
-G
Program terminated normally
-D 0 3
0915:0000  64 63 62 61                                 dcba
-_
```

### asm-2-e2-t1 · tamanho par

- **Entrada:** TEXTO = 'abcd'
- **Saída esperada:** memória = 'dcba'
- **O que prova:** Os ponteiros se cruzam sem se encontrar: JAE precisa parar também nesse caso.

### asm-2-e2-t2 · tamanho ímpar

- **Entrada:** TEXTO = 'abc'
- **Saída esperada:** memória = 'cba'
- **O que prova:** O byte do meio fica onde está.

### asm-2-e2-t3 · uma letra

- **Entrada:** TEXTO = 'x'
- **Saída esperada:** memória = 'x'; nenhuma escrita
- **O que prova:** SI e DI começam iguais e a rotina sai na primeira comparação.

### asm-2-e2-t4 · texto vazio no deslocamento 0000h

- **Entrada:** N = 0 e TEXTO em DS:0000
- **Saída esperada:** memória inalterada, nenhuma escrita, rotina volta em no máximo 6 instruções
- **O que prova:** Com CX = 0, DI = SI + CX - 1 = 0FFFFh e CMP SI, DI não manda sair (0000h < 0FFFFh): a rotina troca lixo. JCXZ no começo resolve.

## Etapa 3 · Rotina de verdade (endurecer)

Objetivo: INVERTE devolve registradores intactos, serve para dois textos e o programa mostra o resultado.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>HELLO
hello
mundo
A>_
```

### asm-2-e3-t1 · registradores preservados

- **Entrada:** SI = 0000h, CX = 5, DI = 1234h, BX = 5678h antes do CALL INVERTE
- **Saída esperada:** SI, CX, DI e BX iguais depois do RET
- **O que prova:** Uma rotina reutilizável não estraga o que é do chamador: PUSH/POP em ordem inversa.

### asm-2-e3-t2 · duas inversões voltam ao original

- **Entrada:** CALL INVERTE duas vezes seguidas em TEXTO ('olleh')
- **Saída esperada:** memória = 'olleh'
- **O que prova:** Invertir é a sua própria inversa: erro de um byte aparece aqui.

### asm-2-e3-t3 · saída do programa

- **Entrada:** TEXTO = 'olleh', TEXTO2 = 'odnum'
- **Saída esperada:** terminal: 'hello' CR LF 'mundo' CR LF
- **O que prova:** A rotina serve para dois buffers e o programa imprime com INT 21h, função 2, uma letra por vez.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```nasm
DADOS   SEGMENT
TEXTO   DB   'olleh'
N       EQU  $-TEXTO
TEXTO2  DB   'odnum'
N2      EQU  $-TEXTO2
DADOS   ENDS
CODIGO  SEGMENT
        ASSUME CS:CODIGO, DS:DADOS
INVERTE PROC NEAR
        JCXZ SAI
        PUSH SI
        PUSH DI
        PUSH CX
        MOV  DI, SI
        ADD  DI, CX
        DEC  DI
TROCA:  CMP  SI, DI
        JAE  FIMTR
        MOV  AL, [SI]
        XCHG AL, [DI]
        MOV  [SI], AL
        INC  SI
        DEC  DI
        JMP  TROCA
FIMTR:  POP  CX
        POP  DI
        POP  SI
SAI:    RET
INVERTE ENDP
IMPRIME PROC NEAR
        JCXZ FIMIM
        PUSH SI
        PUSH CX
        PUSH AX
        PUSH DX
LE:     MOV  DL, [SI]
        MOV  AH, 2
        INT  21H
        INC  SI
        LOOP LE
        POP  DX
        POP  AX
        POP  CX
        POP  SI
FIMIM:  RET
IMPRIME ENDP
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
INICIO: MOV  AX, DADOS
        MOV  DS, AX
        MOV  SI, OFFSET TEXTO
        MOV  CX, N
        CALL INVERTE
        CALL IMPRIME
        CALL NL
        MOV  SI, OFFSET TEXTO2
        MOV  CX, N2
        CALL INVERTE
        CALL IMPRIME
        CALL NL
        MOV  AH, 4CH
        INT  21H
CODIGO  ENDS
        END  INICIO
```
