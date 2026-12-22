# asm-1 · Somar uma lista: testes escondidos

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

Total: **9 testes** em 3 etapas.

## Etapa 1 · Fazer somar (funcionar)

Objetivo: A soma da lista de exemplo chega em AX, lendo palavra por palavra.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>MASM HELLO;
A>LINK HELLO;
A>DEBUG HELLO.EXE
-G 16
AX=0037  BX=0000  CX=0000  DX=0000  SP=0000  BP=0000  SI=000A  DI=0000
DS=0915  ES=0905  SS=0915  CS=0916  IP=0016   NV UP EI PL NZ NA PE NC
-_
```

### asm-1-e1-t1 · soma da lista de exemplo

- **Entrada:** NUMS = 12, 7, 30, 1, 5 (N = 5)
- **Saída esperada:** AX = 0037h (55), SI = 000Ah, CX = 0000h
- **O que prova:** O laço soma todos os itens e termina com CX zerado.

### asm-1-e1-t2 · ponteiro anda de 2 em 2

- **Entrada:** NUMS = 3, 4
- **Saída esperada:** AX = 0007h, SI = 0004h
- **O que prova:** Cada item é uma palavra (DW): com ADD SI, 1 a segunda leitura pega bytes desalinhados e o total sai errado.

### asm-1-e1-t3 · acumulador começa em zero com registradores sujos

- **Entrada:** NUMS = 1, 1; AX, BX, CX, DX, SI e DI começam em A5A5h
- **Saída esperada:** AX = 0002h
- **O que prova:** Depois de MOV AX, DADOS o AX guarda o segmento de dados. Sem XOR AX, AX o total vem somado ao segmento.

## Etapa 2 · Lista vazia e lista de um item (borda)

Objetivo: Os extremos do tamanho: nenhum item, um item e itens zero.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>MASM HELLO;
A>LINK HELLO;
A>DEBUG HELLO.EXE
-G 16
AX=0000  BX=0000  CX=0000  DX=0000  SP=0000  BP=0000  SI=0000  DI=0000
DS=0915  ES=0905  SS=0915  CS=0916  IP=0016   NV UP EI PL NZ NA PE NC
-_
```

### asm-1-e2-t1 · lista vazia termina sem varrer a memória

- **Entrada:** N = 0 (NUMS sem itens)
- **Saída esperada:** AX = 0000h, CX = 0000h, SI = 0000h; execução concluída em no máximo 12 instruções
- **O que prova:** Sem JCXZ, LOOP com CX = 0 dá 65.536 voltas: o interpretador para em 10.000 instruções e o teste vê 'interrompido'.

### asm-1-e2-t2 · um item só

- **Entrada:** NUMS = 42
- **Saída esperada:** AX = 002Ah, SI = 0002h
- **O que prova:** O laço roda exatamente uma vez.

### asm-1-e2-t3 · itens zero não parecem lista vazia

- **Entrada:** NUMS = 0, 0, 0
- **Saída esperada:** AX = 0000h, SI = 0006h
- **O que prova:** A decisão de sair vem de CX, nunca do valor do total.

## Etapa 3 · Estouro de 16 bits (endurecer)

Objetivo: Totais que não cabem em uma palavra travam em 65.535, e o programa para cedo.

Terminal esperado no jogo (exemplo desta etapa):

```text
A>MASM HELLO;
A>LINK HELLO;
A>DEBUG HELLO.EXE
-G 16
AX=FFFF  BX=0000  CX=0001  DX=0000  SP=0000  BP=0000  SI=0002  DI=0000
DS=0915  ES=0905  SS=0915  CS=0916  IP=0016   NV UP EI PL NZ NA PE NC
-_
```

### asm-1-e3-t1 · estouro trava em 65535

- **Entrada:** NUMS = 40000, 30000
- **Saída esperada:** AX = FFFFh
- **O que prova:** ADD ativa CF quando passa de 65.535 e o programa precisa reagir.

### asm-1-e3-t2 · mil itens de valor 1

- **Entrada:** NUMS = mil vezes o número 1
- **Saída esperada:** AX = 03E8h (1000), SI = 07D0h, no máximo 6.000 instruções
- **O que prova:** A solução continua correta e barata em listas grandes.

### asm-1-e3-t3 · estouro cedo em mil itens

- **Entrada:** NUMS = mil vezes o número 100
- **Saída esperada:** AX = FFFFh em no máximo 3.000 instruções
- **O que prova:** O 656º item estoura a soma (655 x 100 = 65.500; 656 x 100 = 65.600). Quem não para na hora varre os mil itens e passa de 4.000 instruções.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```nasm
DADOS   SEGMENT
NUMS    DW   12, 7, 30, 1, 5
N       EQU  ($-NUMS)/2
DADOS   ENDS
CODIGO  SEGMENT
        ASSUME CS:CODIGO, DS:DADOS
INICIO: MOV  AX, DADOS
        MOV  DS, AX
        XOR  AX, AX
        MOV  SI, OFFSET NUMS
        MOV  CX, N
        JCXZ FIM
SOMA:   ADD  AX, [SI]
        JC   TRAVA
        ADD  SI, 2
        LOOP SOMA
        JMP  FIM
TRAVA:  MOV  AX, 0FFFFH
FIM:    NOP
CODIGO  ENDS
        END  INICIO
```
