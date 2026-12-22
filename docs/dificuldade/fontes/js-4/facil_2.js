/* Etapa 2 · Estado de verdade.
   Três regras: (1) cada contador tem o seu estado, (2) o estado nunca é ALTERADO no lugar: mudar cria um objeto
   NOVO, (3) se nada mudou de verdade, não redesenha. Troque cada ____. */
class Contador {
  constructor(raiz) {
    this.raiz = raiz;
    this.estado = { n: 0 };
    raiz.addEventListener('click', () => this.mudar({ n: this.estado.n + 1 }));
    this.desenhar();
  }

  mudar(parte) {
    /* Object.assign({}, a, b) cria um objeto NOVO com tudo de a e, por cima, tudo de b. */
    const novo = Object.assign({}, ____, parte);
    /* Todas as chaves do novo têm o mesmo valor que no estado atual? Então nada mudou. */
    const igual = Object.keys(novo).every(k => novo[k] === this.estado[k]);
    if (____) return;
    this.estado = novo;                         /* troca o objeto inteiro; o antigo fica como estava */
    this.desenhar();
  }

  desenhar() {
    this.raiz.textContent = `hello, ${this.estado.n}`;
  }
}
