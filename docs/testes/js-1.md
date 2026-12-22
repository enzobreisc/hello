# js-1 · Debounce do zero: testes escondidos

Fase 5 · 2015 · JavaScript. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de JavaScript funcionam (todos os testes desta tarefa)
- O código do jogador roda em um Web Worker do navegador, sem acesso à página, com limite de 2 s reais.
- Os testes usam um relógio falso: setTimeout, clearTimeout e Date.now são trocados por versões que só avançam quando o teste manda ('avançar 300 ms'). Assim, esperar 5 s não demora 5 s, e o resultado é sempre o mesmo.
- fetch também é falso: o teste define, para cada URL, a sequência de respostas (status, cabeçalhos, JSON) e anota todos os pedidos e os instantes do relógio falso.
- O código é do dialeto de 2015 (ES2015: classes, arrow functions, Promise). async/await ainda não existe. O resultado não vale para o ranking (versão 2).
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Só a última (funcionar)

Objetivo: Várias chamadas seguidas viram uma só, depois da espera.

### js-1-e1-t1 · só a última chamada roda

- **Entrada:** buscar('h'), buscar('he'), buscar('hello') e avançar 300 ms
- **Saída esperada:** fn chamada 1 vez, com 'hello'
- **O que prova:** Cada chamada cancela o timer da anterior.

### js-1-e1-t2 · espera o tempo todo

- **Entrada:** uma chamada; avançar 299 ms, depois mais 1 ms
- **Saída esperada:** 0 chamadas aos 299 ms; 1 chamada aos 300 ms
- **O que prova:** O atraso é exato, não aproximado.

### js-1-e1-t3 · cada chamada adia

- **Entrada:** chamada em 0 ms, outra em 200 ms; avançar até 499 ms e depois até 500 ms
- **Saída esperada:** 0 chamadas até 499 ms; 1 chamada em 500 ms
- **O que prova:** A espera recomeça a cada chamada, e não a partir da primeira.

## Etapa 2 · this, argumentos e ciclos (borda)

Objetivo: Contexto preservado, várias rajadas e atraso zero.

### js-1-e2-t1 · mantém this e argumentos

- **Entrada:** obj.somar = debounce(function (a, b) { this.x = a + b; }, 100); obj.somar(2, 3)
- **Saída esperada:** obj.x = 5 depois de 100 ms
- **O que prova:** A função devolvida usa function (com this) e apply.

### js-1-e2-t2 · dispara de novo depois

- **Entrada:** duas rajadas separadas por 1 s
- **Saída esperada:** fn chamada 2 vezes, uma com o último argumento de cada rajada
- **O que prova:** O estado interno é limpo depois de cada disparo.

### js-1-e2-t3 · espera zero

- **Entrada:** debounce(fn, 0); chamar 3 vezes seguidas; avançar 0 ms
- **Saída esperada:** fn chamada 1 vez, com a última chamada
- **O que prova:** Mesmo com atraso zero, as chamadas do mesmo instante são juntadas.

## Etapa 3 · Cancelar, agora e limpar (endurecer)

Objetivo: Controle sobre a chamada pendente e nenhum timer esquecido.

### js-1-e3-t1 · cancelar

- **Entrada:** chamar; cancelar(); avançar 1 s
- **Saída esperada:** 0 chamadas; 0 timers pendentes
- **O que prova:** Dá para desistir (por exemplo, quando a tela fecha).

### js-1-e3-t2 · agora dispara uma vez só

- **Entrada:** chamar com 'x'; agora(); avançar 1 s
- **Saída esperada:** fn chamada 1 vez com 'x' (logo no agora()); nenhuma chamada depois
- **O que prova:** O disparo imediato cancela o pendente, para não repetir.

### js-1-e3-t3 · erro em fn não estraga o resto

- **Entrada:** fn lança um erro na 1ª rajada; depois outra rajada
- **Saída esperada:** a 2ª rajada ainda dispara fn
- **O que prova:** O estado é limpo antes de chamar fn, e um erro não deixa a função travada.

### js-1-e3-t4 · nenhum timer sobrando

- **Entrada:** todos os cenários acima, depois de avançar o relógio
- **Saída esperada:** contador de timers pendentes = 0
- **O que prova:** Quem cria timer limpa o timer.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```javascript
function debounce(fn, ms) {
  let espera, ultimo = null;

  function disparar() {
    const u = ultimo;
    espera = undefined;
    ultimo = null;
    if (u) fn.apply(u.ctx, u.args);
  }

  function debounced(...args) {
    ultimo = { ctx: this, args };
    clearTimeout(espera);
    espera = setTimeout(disparar, ms);
  }

  debounced.cancelar = function () {
    clearTimeout(espera);
    espera = undefined;
    ultimo = null;
  };

  debounced.agora = function () {
    clearTimeout(espera);
    disparar();
  };

  return debounced;
}
```
