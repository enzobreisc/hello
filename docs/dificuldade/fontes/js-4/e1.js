/* Etapa 1 · Clicar e redesenhar. */
class Contador {
  constructor(raiz) {
    this.raiz = raiz;
    this.estado = { n: 0 };
    /* O ouvinte de clique: toda vez que clicam, soma 1 e desenha de novo. */
    raiz.addEventListener('click', () => {
      this.estado = { n: this.estado.n + 1 };
      this.desenhar();
    });
    /* Desenha logo ao nascer, para aparecer "hello, 0" antes de qualquer clique. */
    this.desenhar();
  }

  desenhar() {
    /* textContent escreve TEXTO puro na tela (nunca HTML). */
    this.raiz.textContent = `hello, ${this.estado.n}`;
  }
}
