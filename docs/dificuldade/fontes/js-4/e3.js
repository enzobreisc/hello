/* Etapa 3 · Limpeza, opções e o teste que pega defeitos. */
class Contador {
  constructor(raiz, opcoes) {
    this.raiz = raiz;
    /* O rótulo vem da opção, ou "hello" se não houver. */
    this.rotulo = (opcoes && opcoes.rotulo) || 'hello';
    this.estado = { n: 0 };
    /* Guardamos a função do ouvinte numa propriedade: só assim dá para removê-la depois. */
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
    /* textContent: o texto nunca vira HTML, mesmo que o rótulo traga <b>. */
    this.raiz.textContent = `${this.rotulo}, ${this.estado.n}`;
  }

  /* destruir(): tira o ouvinte, para o botão não continuar mexendo num contador que não existe mais. */
  destruir() {
    this.raiz.removeEventListener('click', this.aoClicar);
  }
}

/* testar(Contador): recebe a classe e confere o comportamento com console.assert (que só reclama se a condição for falsa). */
function testar(Contador) {
  const novoBotao = () => document.createElement('button');
  const a = novoBotao(), b = novoBotao();
  const ca = new Contador(a), cb = new Contador(b);
  /* Pega o defeito "não redesenha": o texto inicial e depois dos cliques tem de aparecer. */
  console.assert(a.textContent === 'hello, 0', 'deve começar em 0');
  a.click(); a.click();
  console.assert(a.textContent === 'hello, 2', 'dois cliques dão 2');
  /* Pega o defeito "estado compartilhado": o outro contador tem estado e texto próprios. */
  console.assert(b.textContent === 'hello, 0' && cb.estado.n === 0, 'outro contador não muda');
  b.click();
  console.assert(b.textContent === 'hello, 1', 'o outro contador conta a partir do seu próprio zero');
  /* Pega o defeito "muda o estado antigo": o objeto guardado antes não pode mudar. */
  const antes = ca.estado;
  a.click();
  console.assert(antes.n === 2 && ca.estado !== antes, 'o estado antigo não pode mudar');
}
