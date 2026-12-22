# hello.\*: o interpretador de Assembly

22 de dezembro de 2026

O módulo `app/Montador` entende o Assembly 8086 da fase 1 (1985), roda o programa do jogador em PHP e devolve **o que mudou a cada passo** (o traço). O navegador só reproduz o traço, para frente e para trás, sem falar com o servidor: existe uma única versão das regras.

## O que o interpretador entende

Só o conjunto que as tarefas usam. Qualquer outra instrução vira um erro claro com a lista das aceitas.

| Grupo | Instruções |
| --- | --- |
| Dados | `MOV`, `XCHG`, `PUSH`, `POP` |
| Aritmética | `ADD`, `INC`, `DEC`, `MUL`, `DIV`, `CMP` |
| Lógica | `XOR`, `OR` |
| Fluxo | `JMP`, `JE`/`JZ`, `JNE`/`JNZ`, `JC`/`JB`/`JNAE`, `JNC`/`JAE`/`JNB`, `JBE`/`JNA`, `JA`/`JNBE`, `JL`/`JNGE`, `JGE`/`JNL`, `JLE`/`JNG`, `JG`/`JNLE`, `JS`, `JNS`, `JO`, `JNO`, `JP`/`JPE`, `JNP`/`JPO`, `JCXZ`, `LOOP`, `CALL`, `RET`, `NOP` |
| Sistema | `INT 21H`: função `02H` (imprime `DL`), `09H` (imprime `DS:DX` até `$`) e `4CH` (encerra) |
| Diretivas | `SEGMENT`/`ENDS`, `PROC`/`ENDP`, `DB`, `DW`, `EQU`, `ASSUME`, `END` |

Não existem `SUB`, `NEG`, `ADC`, `AND`, deslocamentos nem instruções de string: é de propósito (a negação de `asm-3` é `XOR AX, 0FFFFH` mais `INC AX`).

### Sintaxe aceita

- Maiúsculas e minúsculas valem o mesmo. Comentário começa em `;` (a `;` dentro de `'...'` não conta).
- Rótulos de código: `NOME:` (com ou sem instrução na mesma linha) ou `NOME PROC [NEAR]`. Variáveis: `NOME DB/DW lista`. Constantes: `NOME EQU expressão`.
- Números: decimal, hexadecimal (`0FFFFH`, sempre começando por dígito), binário (`101B`) e letra (`'0'`, ou duas letras como valor de 16 bits).
- `DB` aceita números, textos (`'olleh'`, `''` dentro do texto vale uma aspa), `?` e `n DUP (valor, ...)`. `DW` aceita números, endereços e `?`.
- Expressões: `+ - * /`, parênteses, `MOD`, `OFFSET variavel`, `$` (posição atual nos dados), nomes de variáveis, EQU e segmentos. `$-NUMS` é uma constante (o tamanho).
- Operandos de memória: `[SI]`, `[BX]`, `[BP]`, `[DI]`, `[BX+SI]`, `[BX+DI]`, `[BP+SI]`, `[BP+DI]`, com deslocamento (`[SI+2]`, `NUMS[SI]`, `[BX+SI+NUMS]`), ou direto pelo nome da variável (`MOV AX, VALOR`).
- Tamanho do acesso: vem do outro operando (`MOV AL, [SI]` é byte) ou da variável (`CMP SINAL, 0` com `SINAL DB` é byte). `BYTE PTR`/`WORD PTR` resolvem o que ficar ambíguo (`MOV [SI], 0` é erro sem eles).
- `MOV AX, DADOS` carrega o **valor do segmento** (um número diferente de zero), `MOV AX, N` com `N EQU` carrega uma constante, e `MOV AX, N` com `N DW 5` lê a memória. `MOV DS, constante` é erro, como no 8086 (passe por `AX`).
- O código pode vir cru ou com a moldura do editor de época (`A>EDLIN HELLO.ASM`, `*L`, `   12:*`, `*E`, `A>_`): a moldura é descartada e os erros usam o número de linha que o jogador vê (o `12`).
- O programa precisa de `END` (opcionalmente `END INICIO`, que diz onde começa). Dados (`DB`/`DW`) só podem ficar em **um** segmento.

## Modelo da máquina

Um modelo propositalmente simples, para as regras caberem em uma página:

- **Memória:** um único bloco de 64 KB (65.536 bytes). Os dados ficam a partir do endereço 0 (por isso `MOV SI, OFFSET NUMS` vale 0 em `DADOS` com `NUMS` primeiro). Os endereços dão a volta em 64 KB.
- **Segmentos:** existem como valores nos registradores (`DADOS` vale `0915H`, o segundo segmento `0916H`...), mas **não deslocam** os endereços. `CS` não pode ser alterado.
- **Pilha:** desce a partir do topo. `SP = 0000` significa pilha vazia (equivale a `10000H`); o primeiro `PUSH` grava em `FFFEH`. `POP`/`RET` com a pilha vazia é erro. Se a pilha desce até os dados, é erro de estouro de pilha.
- **Código:** não fica na memória. `CALL` empilha o **índice da próxima instrução** e `RET` volta para ele.
- **Registradores:** `AX BX CX DX SI DI BP SP` (e as metades `AL AH BL BH CL CH DL DH`) mais `DS ES SS CS`. No terminal do jogador começam em 0000. Nos testes escondidos, `AX BX CX DX SI DI BP` começam em `A5A5H` (e `SP` em 0), para pegar quem confia no valor inicial.
- **Flags:** `CF PF AF ZF SF OF`. `INC`/`DEC` não mexem em `CF`; `LOOP` e `JCXZ` não mexem em nenhuma; `XOR`/`OR` zeram `CF` e `OF`; `MUL` de 16 bits preenche `DX:AX` e acende `CF`/`OF` se `DX ≠ 0`; `DIV` deixa as flags como estavam.
- **`DIV`:** divide `DX:AX` por um operando de 16 bits (resto em `DX`) ou `AX` por um de 8 bits (quociente em `AL`, resto em `AH`). Divisão por zero e quociente que não cabe são erros em português.
- **Saída:** `INT 21H` função 02H acrescenta um byte à saída; `13` e `10` são CR e LF. No traço a saída é texto UTF-8 (os bytes acima de 127 são lidos como CP850, a página do Brasil).

### Limites

| Limite | Valor | O que acontece |
| --- | --- | --- |
| Instruções | 10.000 por execução | `status: "interrompido"`. A instrução 10.001 nunca roda. |
| Memória | 64 KB | Dados que passam disso são erro de montagem. A pilha batendo nos dados é erro de execução. |
| Saída | 64 KB | Erro de execução. |
| Fonte | 100 KB (a API limita o código a 20.000 caracteres) | Erro de montagem. |

## Definições usadas pelos testes escondidos

Estas definições existem para o corretor e o documento de testes dizerem a mesma coisa. "Instruções" é o número de passos do traço: `NOP` e `INT 21H` contam, as diretivas não, e correr além da última instrução termina sem contar nada a mais.

- **Fim da execução:** `INT 21H` com `AH = 4CH` (`encerramento: "int21_4c"`) ou passar da última instrução (`"fim_do_codigo"`). Passar de uma `PROC` para a seguinte é fluxo normal.
- **Profundidade da pilha:** o maior número de bytes empilhados, contando o primeiro `CALL` (`asm-4` com 5! dá 18 bytes: 2 do `CALL` do `INICIO` e 4 por nível).
- **Escritas na memória:** só `MOV`, `XCHG`, `ADD`, `XOR`, `OR`, `INC`, `DEC` e `POP` em operando de memória contam. `PUSH` e `CALL` vão para o campo `pilha` do traço e **não** entram em `memoria`.
- **Substituir dados:** o teste troca os valores de uma variável `DB`/`DW` **antes** de dar endereço a ela, então os `EQU` como `N EQU ($-NUMS)/2` são recalculados. Lista vazia vale. Se a variável não existe, o teste reprova com "O programa precisa declarar a variável X".
- **Rodar uma rotina:** `Maquina::chamarRotina('INVERTE', [...])` coloca os registradores, empilha um retorno especial e roda até o `RET` da rotina (`encerramento: "retorno_da_rotina"`). Serve para `asm-2-e2-t4`, `e3-t1` e `e3-t2`.
- **Rodar `INICIO` duas vezes:** `executar()`, mudar a memória (`poke`), `reiniciar()` e `executar()` de novo. Registradores e memória continuam (`asm-4-e3-t3`).
- **Quadro de chamada:** um `CALL` e o `RET` que devolve `SP` ao valor de antes dele. `asm-5-e3-t3` compara `BX`, `CX`, `SI` e `DI` entre os dois (ganchos `antes`/`depois` da `Maquina`).
- **Encontro dos ponteiros (`asm-2-e1-t3`):** algum passo termina com `SI = 2` e `DI = 2`.
- **Rotinas chamadas (`asm-5-e1-t3`):** pelo menos 6 rótulos diferentes entre os alvos de `CALL`.

Os casos ficam em `app/Montador/Testes/TestesAsm1..5.php`, por id (`asm-1-e2-t1`), e **não** são lidos de `docs/testes/*.md` em tempo de execução. Os testes de invariantes garantem: todo id do JSON tem caso e todo caso tem id; a `solucao` de cada tarefa passa em todos os casos; o `code` inicial reprova em pelo menos um; nenhuma mensagem de teste cita valores esperados, entradas ou `A5A5`.

## O traço (JSON)

`Maquina::executar()->traco->paraArray()` devolve (e a API manda em `exemplo`):

```json
{
  "versao": 1,
  "status": "concluido",
  "encerramento": "fim_do_codigo",
  "mensagem": null,
  "erro": null,
  "limites": {"instrucoes": 10000, "memoria": 65536},
  "instrucoes": [{"ip": 0, "linha": 7, "texto": "MOV AX, DADOS"}],
  "simbolos": {
    "dados": {"NUMS": {"endereco": 0, "tam": 2, "bytes": 10}},
    "rotulos": {"INICIO": 0, "SOMA": 4}
  },
  "inicial": {
    "registradores": {"AX": 0, "BX": 0, "CX": 0, "DX": 0, "SI": 0, "DI": 0, "BP": 0, "SP": 0, "DS": 2309, "ES": 2309, "SS": 2325, "CS": 2326},
    "flags": {"CF": 0, "PF": 0, "AF": 0, "ZF": 0, "SF": 0, "OF": 0},
    "memoria": {"inicio": 0, "bytes": [12, 0, 7, 0]},
    "saida": ""
  },
  "passos": [
    {"n": 1, "ip": 0, "linha": 7, "registradores": {"AX": [0, 2325]}}
  ],
  "final": {
    "registradores": {"AX": 55},
    "flags": {"CF": 0},
    "saida": "",
    "instrucoes": 28,
    "profundidade_da_pilha": 0
  }
}
```

- `status`: `"concluido"`, `"interrompido"` (passou do limite), `"erro"` (erro em tempo de execução) ou `"erro_de_montagem"` (nem montou: `passos` é `[]`, `inicial` e `final` são `null`). `encerramento` só vem preenchido quando `concluido`: `"int21_4c"` ou `"fim_do_codigo"`. `mensagem` é o texto em português para mostrar ao jogador quando o status não é `concluido`, e `erro` é `{"linha": 12, "mensagem": "..."}` (a linha é a que o jogador vê; `null` se o erro não tem linha).
- `instrucoes`: o programa montado, uma entrada por instrução (`ip` é o índice, `linha` a linha do jogador, `texto` o que ele escreveu). Serve para destacar a linha de cada passo.
- `simbolos.dados`: variáveis com endereço, tamanho do elemento (1 ou 2) e bytes ocupados. `simbolos.rotulos`: rótulo => `ip`. (Os dois são objetos JSON, também quando vazios.)
- `inicial`: o estado antes do primeiro passo. `memoria.bytes` é a imagem dos dados a partir do endereço `inicio`; o resto da memória começa em zero. A pilha começa vazia.
- `passos`: um por instrução executada, **só com o que mudou**. Chaves que não mudaram não aparecem.
  - `n`: 1, 2, 3...; `ip`: índice da instrução em `instrucoes`; `linha`: linha do jogador.
  - `registradores`: `{"AX": [antes, depois]}` só dos de 16 bits (um `MOV AL, 5` aparece como mudança de `AX`; `SP` aparece quando a pilha mexe).
  - `flags`: `{"CF": [antes, depois]}`, com 0 ou 1.
  - `memoria`: lista de `{"endereco", "antes", "depois"}`, **um byte por item** (um `MOV [SI], AX` gera dois). Escritas da pilha não entram aqui.
  - `pilha`: lista de `{"op": "empilhar", "endereco", "antes", "valor"}` (`antes` é a palavra que estava lá) e `{"op": "desempilhar", "endereco", "valor"}`. Um `CALL` empilha o índice da próxima instrução.
  - `saida`: o texto impresso naquele passo.
- `final`: estado depois do último passo (o mesmo formato dos campos de `inicial`, mais `instrucoes` e `profundidade_da_pilha`). `final.registradores` traz os 12 registradores.

**Reproduzir no navegador.** Para avançar, aplique os `depois` do passo; para voltar, aplique os `antes`. Para ir ao passo `k` pela primeira vez, parta de `inicial` e aplique os passos `1..k`. `pilha[].antes` desfaz um `empilhar` (a memória da pilha é separada da dos dados). Um teste (`LimitesETracoTest`) confere que essa reprodução, para frente e para trás, chega ao estado final e ao inicial.

O traço de um programa que roda 10.000 instruções tem 10.000 passos (cerca de 1 MB de JSON). O corretor só devolve o traço do **exemplo visível**.

## A API da tentativa

`POST /tarefas/{tarefa}/tentativas` (corpo `{"codigo", "chave"}`) devolve:

```json
{
  "situacao": "reprovada",
  "duracao_ms": 12,
  "resultados": [{"nome": "soma da lista de exemplo", "passou": true, "mensagem": null}],
  "etapas_concluidas": 1,
  "exemplo": {"versao": 1, "status": "concluido", "...": "..."}
}
```

- `resultados`: um por teste escondido, na ordem das etapas, **só com o nome do teste, se passou e uma mensagem curta**. A mensagem diz o que deu errado ("AX não terminou com o valor esperado.", "O programa passou do limite de 10.000 instruções...", "Linha 12: ...") e nunca traz entrada, saída esperada nem valor sujo.
- `etapas_concluidas`: quantas etapas, em ordem, tiveram todos os testes aprovados. Uma etapa só conta se as anteriores passaram.
- Não há `fim` na resposta: o `fim` das tarefas (terminal esperado, solução em várias fases) fica só no servidor. Se a tela precisar do terminal de fim de etapa, o servidor pode entregar o `fim.etapas[n]` só da etapa já concluída (uma mudança pequena em `TentativaController`), mas isso não foi feito.
- `exemplo`: o traço do código do jogador nos dados dele (registradores em 0), ou o traço de erro de montagem. Não é recalculado do banco: a resposta repetida (200, mesma `chave`) recalcula o traço a partir do código gravado, então o resultado é o mesmo.
- Se o código não monta, **todos** os testes reprovam com a mensagem `O programa não foi montado. Linha N: ...`.

## O que nunca vai para o navegador

`Tarefa::paraNavegador()` é uma lista fixa. O jogador recebe: `id`, `fase`, `versao`, `nome`, `desc`, `historia`, `enunciado`, `code`, `hl`, `dt`, `db`, `de` e `etapas` (`n`, `tipo`, `titulo`, `objetivo` e `testes[{id, nome}]`).

Ficam no servidor, mesmo que o arquivo ganhe campos novos, e **nem a resposta de `POST /tarefas/{tarefa}/tentativas` os devolve**: `solucao`, `fim` (todo, inclusive `fim.etapas[].code`), `etapas[].terminal`, `testes_arquivo`, `pistas` e qualquer dado de testes escondidos. Os testes `NadaEscondidoVaiAoNavegadorTest` percorrem as 6 fases e conferem que nenhuma chave nem texto desses campos aparece nas props do Inertia, e que a resposta de uma tentativa reprovada também não os traz.

`pistas` ficou de fora de propósito: a ideia do jogo é liberar um nível por tentativa falha, e mandar as três de uma vez entrega a resposta (`quase`). Quando a tela de pistas existir, o certo é um endpoint que libere uma por vez.

## Segurança

O código do jogador é hostil. O módulo `Montador` só interpreta texto: não usa `eval`, shell, arquivos, rede, `include` nem `unserialize` (um teste varre `app/Montador` atrás dessas funções). Os riscos e as proteções:

| Risco | Proteção |
| --- | --- |
| Laço infinito | 10.000 instruções por execução |
| Recursão sem fim | Estouro de pilha com erro, antes de passar da memória |
| Memória gigante (`DUP`) | O tamanho é calculado antes de gerar os bytes; passou de 64 KB, é erro |
| Expressão ou parênteses sem fim | Profundidade máxima de 60 níveis |
| Saída enorme | 64 KB |
| Bytes inválidos (UTF-8) | `mb_scrub` na entrada do corretor, e caractere não ASCII fora de texto é erro |
| Texto que tenta virar código PHP ou caminho de arquivo | É só dado: vira erro de montagem |
| Conta que estoura o inteiro do PHP (`0FFFFFFFFH*0FFFFFFFFH`) | A multiplicação confere o tamanho antes; qualquer exceção inesperada no exemplo vira um traço de erro, e no teste vira "não pôde ser executado" |
| Mensagem de erro que revela dados escondidos | Erro de montagem com os dados trocados por um teste vira uma frase genérica (nunca "40000 não cabe em um byte") |

## Decisões e limites conhecidos

- O corretor roda **todos** os testes de todas as etapas, mesmo que uma etapa anterior reprove, para a tela mostrar o que já passa. O jogo só avança a etapa quando as anteriores também passam (`etapas_concluidas`).
- O modelo de memória é plano (sem deslocar por segmento) e o código não fica na memória. Um programa que lê o próprio código ou monta salto indireto (`JMP AX`) não é suportado.
- Os testes escondidos supõem os nomes das variáveis e das rotinas do enunciado (`NUMS`, `TEXTO`, `VALOR`, `INVERTE`...). Se o jogador renomear, o teste reprova dizendo qual nome falta.
- Só um segmento pode ter dados. Um segmento `STACK` com `DB`/`DW` não é suportado (a pilha é automática).
- As funções `02H`, `09H` e `4CH` da `INT 21H`. Ler do teclado (`01H`, `0AH`) não existe na fase 1.
