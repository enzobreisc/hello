# js-3 · API paginada: testes escondidos

Fase 5 · 2015 · JavaScript. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de JavaScript funcionam (todos os testes desta tarefa)
- O código do jogador roda em um Web Worker do navegador, sem acesso à página, com limite de 2 s reais.
- Os testes usam um relógio falso: setTimeout, clearTimeout e Date.now são trocados por versões que só avançam quando o teste manda ('avançar 300 ms'). Assim, esperar 5 s não demora 5 s, e o resultado é sempre o mesmo.
- fetch também é falso: o teste define, para cada URL, a sequência de respostas (status, cabeçalhos, JSON) e anota todos os pedidos e os instantes do relógio falso.
- O código é do dialeto de 2015 (ES2015: classes, arrow functions, Promise). async/await ainda não existe. O resultado não vale para o ranking (versão 2).
A API de teste devolve páginas de 20 pessoas ({ itens: [...], ultima: bool }). Em fetch falso, cada resposta tem status, cabeçalhos (get('Retry-After')) e corpo; o teste anota o instante de cada pedido.
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Juntar as páginas (funcionar)

Objetivo: Três páginas viram uma lista de 57 pessoas, mesmo com um erro 503 no caminho.

### js-3-e1-t1 · junta as 3 páginas

- **Entrada:** páginas de 20, 20 e 17 pessoas
- **Saída esperada:** lista com 57 pessoas, na ordem das páginas
- **O que prova:** O fluxo básico de paginação.

### js-3-e1-t2 · pede as páginas na ordem

- **Entrada:** mesma API
- **Saída esperada:** pedidos a /api/pessoas?pagina=1, =2 e =3, nessa ordem, 3 no total
- **O que prova:** Nenhum pedido a mais.

### js-3-e1-t3 · 503 é tentado de novo

- **Entrada:** a página 2 devolve 503 uma vez e depois funciona
- **Saída esperada:** lista de 57 pessoas; 4 pedidos no total (1, 2, 2, 3)
- **O que prova:** O erro HTTP vira exceção e a segunda tentativa traz a página.

## Etapa 2 · Quando desistir (borda)

Objetivo: Erros que não passam, páginas vazias e respostas estranhas.

### js-3-e2-t1 · desiste na terceira

- **Entrada:** a página 1 devolve 503 sempre
- **Saída esperada:** rejeita com erro cuja mensagem tem '503'; exatamente 3 pedidos
- **O que prova:** Tentar para sempre é pior do que desistir.

### js-3-e2-t2 · 404 não repete

- **Entrada:** a página 1 devolve 404
- **Saída esperada:** rejeita com erro '404'; exatamente 1 pedido
- **O que prova:** Repetir um erro que não muda só gasta tempo.

### js-3-e2-t3 · uma página só e página vazia

- **Entrada:** página 1 com 5 itens e ultima: true; e outra API com itens: [] e ultima: true
- **Saída esperada:** lista de 5; e lista vazia []
- **O que prova:** O caso mínimo e o caso sem dados.

### js-3-e2-t4 · resposta que não é JSON

- **Entrada:** status 200 com corpo 'oi'
- **Saída esperada:** rejeita com 'resposta invalida'; 1 pedido
- **O que prova:** Um defeito de contrato não passa sozinho.

## Etapa 3 · Esperar com educação (endurecer)

Objetivo: Espera crescente, Retry-After e teto de páginas.

### js-3-e3-t1 · a espera cresce entre as tentativas

- **Entrada:** a página 1 devolve 503, 503 e depois funciona; relógio falso
- **Saída esperada:** pedidos aos 0 ms, 500 ms e 1.500 ms do relógio falso
- **O que prova:** A espera dobra: não martela um servidor que está em apuros.

### js-3-e3-t2 · Retry-After manda

- **Entrada:** a página 1 devolve 429 com Retry-After: 2; depois funciona
- **Saída esperada:** o segundo pedido acontece a partir de 2.000 ms
- **O que prova:** O servidor sabe melhor que o cliente quando voltar.

### js-3-e3-t3 · API que nunca termina

- **Entrada:** toda página devolve ultima: false
- **Saída esperada:** depois de 100 páginas rejeita com 'limite de paginas'; sem estouro de pilha
- **O que prova:** Um servidor com defeito não prende o cliente para sempre.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```javascript
const pausa = ms => new Promise(ok => setTimeout(ok, ms));

function pedir(url, tentativa = 1) {
  return fetch(url)
    .then(r => {
      if (r.ok) {
        return r.json().catch(() => {
          const e = new Error('resposta invalida');
          e.definitivo = true;
          throw e;
        });
      }
      const e = new Error(String(r.status));
      e.status = r.status;
      e.espera = Number(r.headers && r.headers.get && r.headers.get('Retry-After')) * 1000;
      e.definitivo = r.status >= 400 && r.status < 500 && r.status !== 429;
      throw e;
    })
    .catch(erro => {
      if (erro.definitivo || tentativa >= 3) throw erro;
      const espera = erro.espera > 0 ? erro.espera : 500 * Math.pow(2, tentativa - 1);
      return pausa(espera).then(() => pedir(url, tentativa + 1));
    });
}

function todas(opcoes) {
  const limite = (opcoes && opcoes.limitePaginas) || 100;
  let lista = [];

  function pagina(n) {
    if (n > limite) return Promise.reject(new Error('limite de paginas'));
    return pedir('/api/pessoas?pagina=' + n).then(({ itens, ultima }) => {
      lista = lista.concat(itens);
      return ultima ? lista : pagina(n + 1);
    });
  }

  return pagina(1);
}
```
