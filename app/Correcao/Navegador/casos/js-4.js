/*
 * js-4 · Contador com estado. Mini-DOM: document.createElement, addEventListener, removeEventListener, click(),
 * textContent e innerHTML (textContent escapa para innerHTML).
 */

function novoBotao(t) {
  return t.documento.createElement('button');
}

/** Contadores de mentira: a versão correta e os três mutantes do teste do jogador. */
function fabricar(tipo) {
  const compartilhado = { n: 0 };
  return class Contador {
    constructor(raiz, opcoes) {
      this.raiz = raiz;
      this.rotulo = (opcoes && opcoes.rotulo) || 'hello';
      this.estado = tipo === 'M2' ? compartilhado : { n: 0 };
      this.aoClicar = () => this.mudar({ n: this.estado.n + 1 });
      raiz.addEventListener('click', this.aoClicar);
      this.desenhar();
    }
    mudar(parte) {
      if (tipo === 'M2' || tipo === 'M3') {
        Object.assign(this.estado, parte);
        this.desenhar();
        return;
      }
      const novo = Object.assign({}, this.estado, parte);
      if (Object.keys(novo).every(k => novo[k] === this.estado[k])) return;
      this.estado = novo;
      if (tipo !== 'M1') this.desenhar();
    }
    desenhar() {
      this.raiz.textContent = this.rotulo + ', ' + this.estado.n;
    }
    destruir() {
      this.raiz.removeEventListener('click', this.aoClicar);
    }
  };
}

caso('js-4-e1-t1', async t => {
  const { Contador } = t.usuario('Contador');
  const b = novoBotao(t);
  new Contador(b);
  t.igual(b.textContent, 'hello, 0', 'o primeiro desenho acontece no construtor');
});

caso('js-4-e1-t2', async t => {
  const { Contador } = t.usuario('Contador');
  const b = novoBotao(t);
  new Contador(b);
  b.click();
  t.igual(b.textContent, 'hello, 1', 'depois de um clique');
});

caso('js-4-e1-t3', async t => {
  const { Contador } = t.usuario('Contador');
  const b = novoBotao(t);
  new Contador(b);
  b.click();
  b.click();
  t.igual(b.textContent, 'hello, 2', 'depois de dois cliques');
});

caso('js-4-e2-t1', async t => {
  const { Contador } = t.usuario('Contador');
  const a = novoBotao(t);
  const b = novoBotao(t);
  new Contador(a);
  new Contador(b);
  a.click();
  a.click();
  b.click();
  t.igual(a.textContent, 'hello, 2', 'o primeiro contador teve 2 cliques');
  t.igual(b.textContent, 'hello, 1', 'o segundo contador teve 1 clique: cada instância tem o seu estado');
});

caso('js-4-e2-t2', async t => {
  const { Contador } = t.usuario('Contador');
  const b = novoBotao(t);
  const c = new Contador(b);
  const antes = c.estado;
  b.click();
  t.igual(antes.n, 0, 'o objeto de estado antigo não pode mudar');
  t.verdade(c.estado !== antes, 'depois do clique, c.estado devia ser outro objeto');
});

caso('js-4-e2-t3', async t => {
  const { Contador } = t.usuario('Contador');
  const b = novoBotao(t);
  const c = new Contador(b);
  b.click();
  b.click();
  t.verdade(typeof c.mudar === 'function', 'o Contador precisa ter o método mudar(parte)');
  c.mudar({ x: 1 });
  t.profundo(c.estado, { n: 2, x: 1 }, 'mudar({ x: 1 }) devia juntar ao estado, e não substituir');
  t.igual(b.textContent, 'hello, 2', 'o texto continua mostrando n');
});

caso('js-4-e2-t4', async t => {
  const { Contador } = t.usuario('Contador');
  const b = novoBotao(t);
  const c = new Contador(b);
  b.click();
  const original = c.desenhar;
  t.verdade(typeof original === 'function', 'o Contador precisa ter o método desenhar()');
  let chamadas = 0;
  c.desenhar = function () {
    chamadas++;
    return original.apply(this, arguments);
  };
  c.mudar({ n: c.estado.n });
  t.metrica('redesenhosSemMudanca', chamadas);
  t.igual(chamadas, 0, 'mudar sem mudança real não devia redesenhar');
});

caso('js-4-e3-t1', async t => {
  const { Contador } = t.usuario('Contador');
  const b = novoBotao(t);
  const c = new Contador(b);
  b.click();
  t.verdade(typeof c.destruir === 'function', 'o Contador precisa ter o método destruir()');
  c.destruir();
  t.metrica('ouvintesFinais', b.totalDeOuvintes);
  b.click();
  t.igual(b.textContent, 'hello, 1', 'depois de destruir(), o clique não pode mudar nada');
  t.igual(b.totalDeOuvintes, 0, 'não pode sobrar ouvinte na raiz');
});

caso('js-4-e3-t2', async t => {
  const { Contador } = t.usuario('Contador');
  const b = novoBotao(t);
  new Contador(b, { rotulo: '<b>oi</b>' });
  t.igual(b.textContent, '<b>oi</b>, 0', 'o rótulo é texto');
  t.verdade(b.innerHTML.includes('&lt;b&gt;'), 'innerHTML devia ter o texto escapado (&lt;b&gt;): use textContent, nunca innerHTML');
});

caso('js-4-e3-t3', async t => {
  const { Contador, testar } = t.usuario('Contador', 'testar');
  const antes = t.asserts.length;
  testar(Contador);
  t.igual(t.asserts.length, antes, 'o seu testar() reprovou o Contador correto: ' + (t.asserts[antes] || ''));
  for (const [tipo, defeito] of [['M1', 'não redesenha depois de mudar o estado'], ['M2', 'todos os contadores compartilham o mesmo estado'], ['M3', 'altera o objeto de estado antigo']]) {
    const n = t.asserts.length;
    try {
      testar(fabricar(tipo));
    } catch (e) {
      // Erro no teste do jogador não conta como pegar o defeito.
    }
    t.verdade(t.asserts.length > n, 'o seu testar() não percebeu o defeito ' + tipo + ': ' + defeito);
  }
});
