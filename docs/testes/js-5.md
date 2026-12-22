# js-5 · Desafio: a busca de pessoas: testes escondidos

Fase 5 · 2015 · JavaScript · DESAFIO DE FASE (chefe). **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de JavaScript funcionam (todos os testes desta tarefa)
- O código do jogador roda em um Web Worker do navegador, sem acesso à página, com limite de 2 s reais.
- Os testes usam um relógio falso: setTimeout, clearTimeout e Date.now são trocados por versões que só avançam quando o teste manda ('avançar 300 ms'). Assim, esperar 5 s não demora 5 s, e o resultado é sempre o mesmo.
- fetch também é falso: o teste define, para cada URL, a sequência de respostas (status, cabeçalhos, JSON) e anota todos os pedidos e os instantes do relógio falso.
- O código é do dialeto de 2015 (ES2015: classes, arrow functions, Promise). async/await ainda não existe. O resultado não vale para o ranking (versão 2).

API de teste: GET /api/pessoas?pagina=N&q=TERMO (20 itens por página; { itens: [{ id, nome }], ultima }), GET /api/foto/ID (devolve { url }). Termo 'ana': 3 páginas, 57 pessoas. Termo 'ab': 1 página, 5 pessoas. O mini-DOM é o da tarefa 4 e a Busca recebe a raiz (um input falso, com um evento 'input' que carrega e.target.value) e um elemento para a lista (api.lista). Cada teste conta timers pendentes, pedidos e quantas fotos baixam juntas.
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · A busca de ponta a ponta (funcionar)

Objetivo: Digitar, esperar, carregar as páginas e mostrar a lista.

### js-5-e1-t1 · digitar espera 300 ms

- **Entrada:** digitar 'a', 'an', 'ana' em 50 ms cada; avançar 300 ms depois da última
- **Saída esperada:** 1 busca só, com o termo 'ana' (primeiro pedido: ?pagina=1&q=ana)
- **O que prova:** O debounce da tarefa 1 está ligado ao componente.

### js-5-e1-t2 · lista as pessoas de todas as páginas

- **Entrada:** termo 'ana' (3 páginas, 57 pessoas)
- **Saída esperada:** estado.pessoas com 57 pessoas na ordem das páginas; 3 pedidos de página
- **O que prova:** A paginação da tarefa 3 está ligada à busca.

### js-5-e1-t3 · carregando e depois resultado

- **Entrada:** observar o texto da lista durante a busca
- **Saída esperada:** 'Buscando...' enquanto carrega; depois os nomes separados por vírgula
- **O que prova:** A tela vem do estado, passando por 'carregando'.

## Etapa 2 · Vazio, erro e fotos (borda)

Objetivo: Termo vazio, falha da rede e o limite de downloads.

### js-5-e2-t1 · campo vazio limpa sem pedir

- **Entrada:** digitar 'ana', esperar o resultado; apagar tudo e esperar 300 ms
- **Saída esperada:** lista vazia; nenhum pedido novo
- **O que prova:** Sem termo, não há busca.

### js-5-e2-t2 · erro persistente mostra a mensagem

- **Entrada:** a página 1 devolve 503 três vezes
- **Saída esperada:** texto 'Não foi possível buscar agora.'; 3 pedidos; estado.carregando = false
- **O que prova:** A rede ruim não deixa o app em 'Buscando...' para sempre.

### js-5-e2-t3 · fotos: no máximo 2 juntas

- **Entrada:** termo 'ab' (5 pessoas); cada foto demora 100 ms; o teste mede as fotos em andamento
- **Saída esperada:** máximo medido = 2; as 5 fotos terminam em 300 ms
- **O que prova:** A fila da tarefa 2 está ligada à busca.

### js-5-e2-t4 · uma foto que falha não derruba a lista

- **Entrada:** a foto da 3ª pessoa devolve 404
- **Saída esperada:** 5 pessoas na lista, a 3ª sem foto
- **O que prova:** O erro fica contido na peça que falhou.

## Etapa 3 · Corrida, limpeza e HTML (endurecer)

Objetivo: Resposta velha descartada, destruir sem sobras e nomes como texto.

### js-5-e3-t1 · resposta velha não vence

- **Entrada:** digitar 'ana' (resposta em 500 ms) e, 350 ms depois, 'ab' (resposta em 50 ms)
- **Saída esperada:** a lista final tem as 5 pessoas de 'ab'; a resposta de 'ana' é ignorada ao chegar
- **O que prova:** O número da busca descarta o resultado desatualizado.

### js-5-e3-t2 · destruir cancela tudo

- **Entrada:** digitar, destruir() antes dos 300 ms; e outro caso, destruir() durante a busca
- **Saída esperada:** 0 pedidos no primeiro caso; no segundo, a tela não muda depois; 0 timers pendentes; 0 ouvintes na raiz
- **O que prova:** Um componente morto não escreve na tela nem deixa trabalho solto.

### js-5-e3-t3 · o nome é texto, e não HTML

- **Entrada:** uma pessoa chamada '<img src=x onerror=alert(1)>'
- **Saída esperada:** textContent da lista contém o texto literal; innerHTML tem '&lt;img'
- **O que prova:** Dado da API é dado: nunca vira código.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```javascript
const pausa = ms => new Promise(ok => setTimeout(ok, ms));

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
  debounced.cancelar = function () { clearTimeout(espera); espera = undefined; ultimo = null; };
  debounced.agora = function () { clearTimeout(espera); disparar(); };
  return debounced;
}

function emFila(tarefas, limite, opcoes) {
  opcoes = opcoes || {};
  if (!(Number.isInteger(limite) && limite >= 1)) return Promise.reject(new TypeError('limite invalido'));
  return new Promise((resolver, rejeitar) => {
    const saida = new Array(tarefas.length);
    let proxima = 0, ativas = 0, concluidas = 0, parou = false;
    if (tarefas.length === 0) return resolver(saida);
    function iniciar() {
      while (!parou && ativas < limite && proxima < tarefas.length) {
        const n = proxima++;
        let p;
        ativas++;
        try { p = Promise.resolve(tarefas[n]()); } catch (e) { p = Promise.reject(e); }
        p.then(
          valor => { saida[n] = opcoes.continuarNoErro ? { ok: true, valor } : valor; },
          erro => {
            if (opcoes.continuarNoErro) saida[n] = { ok: false, erro };
            else if (!parou) { parou = true; rejeitar(erro); }
          }
        ).then(() => {
          ativas--; concluidas++;
          if (parou) return;
          if (concluidas === tarefas.length) resolver(saida); else iniciar();
        });
      }
    }
    iniciar();
  });
}

function pedir(url, tentativa = 1) {
  return fetch(url)
    .then(r => {
      if (r.ok) return r.json();
      const e = new Error(String(r.status));
      e.definitivo = r.status >= 400 && r.status < 500 && r.status !== 429;
      throw e;
    })
    .catch(erro => {
      if (erro.definitivo || tentativa >= 3) throw erro;
      return pausa(500 * Math.pow(2, tentativa - 1)).then(() => pedir(url, tentativa + 1));
    });
}

class Busca {
  constructor(raiz, api) {
    this.raiz = raiz;
    this.lista = api && api.lista ? api.lista : raiz;
    this.estado = { termo: '', carregando: false, erro: null, pessoas: [] };
    this.rodada = 0;
    this.vivo = true;
    this.buscar = debounce(termo => this.carregar(termo), 300);
    this.aoDigitar = e => this.buscar(e.target.value);
    raiz.addEventListener('input', this.aoDigitar);
    this.desenhar();
  }

  mudar(parte) {
    this.estado = Object.assign({}, this.estado, parte);
    this.desenhar();
  }

  carregar(termo) {
    const minha = ++this.rodada;
    termo = termo.trim();
    if (termo === '') return this.mudar({ termo, carregando: false, erro: null, pessoas: [] });
    this.mudar({ termo, carregando: true, erro: null });
    this.todas(termo)
      .then(pessoas => emFila(pessoas.map(p => () => pedir('/api/foto/' + p.id).then(
        f => Object.assign({}, p, { foto: f.url }), () => p)), 2))
      .then(pessoas => { if (this.vivo && minha === this.rodada) this.mudar({ carregando: false, pessoas }); })
      .catch(() => { if (this.vivo && minha === this.rodada) this.mudar({ carregando: false, erro: 'Não foi possível buscar agora.' }); });
  }

  todas(termo) {
    let lista = [];
    const pagina = n => n > 100 ? Promise.reject(new Error('limite de paginas')) :
      pedir('/api/pessoas?pagina=' + n + '&q=' + encodeURIComponent(termo))
        .then(({ itens, ultima }) => { lista = lista.concat(itens); return ultima ? lista : pagina(n + 1); });
    return pagina(1);
  }

  desenhar() {
    const e = this.estado;
    this.lista.textContent = e.erro ? e.erro : e.carregando ? 'Buscando...' : e.pessoas.map(p => p.nome).join(', ');
  }

  destruir() {
    this.vivo = false;
    this.buscar.cancelar();
    this.raiz.removeEventListener('input', this.aoDigitar);
  }
}
```
