/* Etapa 2 · Estado de verdade: nunca alterar no lugar, e só redesenhar se mudou. */
class Contador {
  constructor(raiz) {
    this.raiz = raiz;
    this.estado = { n: 0 };       /* cada Contador tem o SEU objeto de estado */
    /* O clique agora só pede uma mudança; quem muda de verdade é o método mudar. */
    raiz.addEventListener('click', () => this.mudar({ n: this.estado.n + 1 }));
    this.desenhar();
  }

  /* mudar(parte): cria um objeto NOVO com tudo do estado antigo, e por cima as partes novas. */
  mudar(parte) {
    const novo = Object.assign({}, this.estado, parte);
    /* Nada mudou de verdade? Não redesenha. */
    const igual = Object.keys(novo).every(k => novo[k] === this.estado[k]);
    if (igual) return;
    this.estado = novo;            /* troca o objeto inteiro (o antigo fica intacto) */
    this.desenhar();
  }

  desenhar() {
    this.raiz.textContent = `hello, ${this.estado.n}`;
  }
}
