# js-2 · Limite de promises: testes escondidos

Fase 5 · 2015 · JavaScript. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de JavaScript funcionam (todos os testes desta tarefa)
- O código do jogador roda em um Web Worker do navegador, sem acesso à página, com limite de 2 s reais.
- Os testes usam um relógio falso: setTimeout, clearTimeout e Date.now são trocados por versões que só avançam quando o teste manda ('avançar 300 ms'). Assim, esperar 5 s não demora 5 s, e o resultado é sempre o mesmo.
- fetch também é falso: o teste define, para cada URL, a sequência de respostas (status, cabeçalhos, JSON) e anota todos os pedidos e os instantes do relógio falso.
- O código é do dialeto de 2015 (ES2015: classes, arrow functions, Promise). async/await ainda não existe. O resultado não vale para o ranking (versão 2).
Cada tarefa de teste é uma função que devolve uma Promise resolvida pelo relógio falso depois de N ms (e que anota quando começou e terminou, para medir quantas rodam juntas).
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Duas por vez, na ordem (funcionar)

Objetivo: Seis downloads, dois de cada vez, resultados na ordem original.

### js-2-e1-t1 · resultados na ordem

- **Entrada:** 6 tarefas com durações 50, 10, 30, 20, 40, 5 ms, limite 2
- **Saída esperada:** [1, 2, 3, 4, 5, 6] (valor de cada tarefa, na ordem das tarefas)
- **O que prova:** O resultado é posicional, e não por ordem de chegada.

### js-2-e1-t2 · nunca mais de 2 juntas

- **Entrada:** 6 tarefas, limite 2; o teste mede quantas estão em andamento a cada instante
- **Saída esperada:** máximo medido = 2 (e chega a 2)
- **O que prova:** O limite é respeitado, e não vira sequencial.

### js-2-e1-t3 · as vagas são aproveitadas

- **Entrada:** 6 tarefas de 100 ms cada, limite 2
- **Saída esperada:** a Promise resolve em 300 ms do relógio falso
- **O que prova:** Cada vaga pega a próxima assim que fica livre (3 rodadas de 2).

## Etapa 2 · Tamanhos e limites estranhos (borda)

Objetivo: Lista vazia, limite grande, limite 1 e limite inválido.

### js-2-e2-t1 · lista vazia

- **Entrada:** emFila([], 3)
- **Saída esperada:** resolve com [] sem esperar o relógio
- **O que prova:** Sem tarefa, nada a esperar.

### js-2-e2-t2 · limite maior que a lista

- **Entrada:** 3 tarefas de 100 ms, limite 10
- **Saída esperada:** resolve em 100 ms; máximo medido = 3
- **O que prova:** Não inventa vagas que não existem.

### js-2-e2-t3 · limite 1 é sequencial

- **Entrada:** 3 tarefas de 100 ms, limite 1
- **Saída esperada:** resolve em 300 ms; máximo medido = 1; ordem de início 1, 2, 3
- **O que prova:** O limite 1 é a fila clássica.

### js-2-e2-t4 · limite inválido

- **Entrada:** limite 0, -1, NaN, 1.5, '2' e undefined
- **Saída esperada:** 6 rejeições com TypeError; nenhuma tarefa começou
- **O que prova:** A validação vem antes de qualquer trabalho.

## Etapa 3 · Falhas e escala (endurecer)

Objetivo: Parar na primeira falha, continuar quando pedido e não estourar a pilha.

### js-2-e3-t1 · a falha para as novas

- **Entrada:** 6 tarefas, limite 2; a tarefa 1 demora 50 ms e a tarefa 2 falha com 'ops' em 10 ms
- **Saída esperada:** rejeita com 'ops'; as tarefas 3 a 6 nunca começam
- **O que prova:** Depois do erro, a fila não abre mais trabalho.

### js-2-e3-t2 · continuar no erro

- **Entrada:** 6 tarefas, a 2ª e a 5ª falham; { continuarNoErro: true }
- **Saída esperada:** 6 resultados em ordem: ok:true com valor, ok:false com erro nas posições 2 e 5; as 6 tarefas começam
- **O que prova:** É possível ter o relatório completo, com falhas e tudo.

### js-2-e3-t3 · exceção na hora de começar e mil tarefas

- **Entrada:** uma tarefa que lança exceção antes de devolver Promise; e 10.000 tarefas que resolvem na hora, limite 5
- **Saída esperada:** a exceção vira rejeição (não derruba o Worker); as 10.000 terminam sem 'Maximum call stack size exceeded'
- **O que prova:** O código é robusto a quem escreve tarefas ruins e a volumes grandes.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```javascript
function emFila(tarefas, limite, opcoes) {
  opcoes = opcoes || {};

  if (!(Number.isInteger(limite) && limite >= 1)) {
    return Promise.reject(new TypeError('limite invalido'));
  }

  return new Promise((resolver, rejeitar) => {
    const saida = new Array(tarefas.length);
    let proxima = 0, ativas = 0, concluidas = 0, parou = false;

    if (tarefas.length === 0) return resolver(saida);

    function iniciar() {
      while (!parou && ativas < limite && proxima < tarefas.length) {
        const n = proxima++;
        let p;
        ativas++;
        try {
          p = Promise.resolve(tarefas[n]());
        } catch (e) {
          p = Promise.reject(e);
        }
        p.then(
          valor => { saida[n] = opcoes.continuarNoErro ? { ok: true, valor } : valor; },
          erro => {
            if (opcoes.continuarNoErro) saida[n] = { ok: false, erro };
            else if (!parou) { parou = true; rejeitar(erro); }
          }
        ).then(() => {
          ativas--;
          concluidas++;
          if (parou) return;
          if (concluidas === tarefas.length) resolver(saida);
          else iniciar();
        });
      }
    }

    iniciar();
  });
}
```
