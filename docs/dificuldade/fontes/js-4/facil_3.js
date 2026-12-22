/* Etapa 3 · Limpeza e um teste seu.
   destruir() tira o ouvinte do clique (para isso a função do ouvinte precisa ficar guardada em this.aoClicar).
   O rótulo vem de opcoes.rotulo. E testar(Contador) confere a classe com console.assert: ele só reclama quando
   a condição é FALSA. Um bom teste falha numa classe defeituosa. Troque cada ____. */
class Contador {
  constructor(raiz, opcoes) {
    this.raiz = raiz;
    this.rotulo = (opcoes && opcoes.rotulo) || 'hello';
    this.estado = { n: 0 };
    this.aoClicar = () => this.mudar({ n: this.estado.n + 1 });
    raiz.addEventListener('click', this.aoClicar);
    this.desenhar();
  }

  mudar(parte) {
    const novo = Object.assign({}, this.estado, parte);
    const igual = Object.keys(novo).every(k => novo[k] === this.estado[k]);
    if (igual) return;
    this.estado = novo;
    this.desenhar();
  }

  desenhar() {
    this.raiz.textContent = `${this.rotulo}, ${this.estado.n}`;
  }

  destruir() {
    this.raiz.____('click', this.aoClicar);     /* o contrário de addEventListener */
  }
}

function testar(Contador) {
  const novoBotao = () => document.createElement('button');
  const a = novoBotao(), b = novoBotao();
  const ca = new Contador(a), cb = new Contador(b);
  /* Cada console.assert(condição, "o que deu errado") só fala se a condição for falsa. */
  console.assert(a.textContent === 'hello, 0', 'deve começar em 0');
  a.click(); a.click();
  console.assert(a.textContent === ____, 'dois cliques dão 2');
  /* Escreva ao menos mais uma checagem para cada defeito: outro contador que muda sem querer (o b),
     e um estado antigo que muda no lugar (guarde ca.estado antes de um clique e compare depois). */
}
