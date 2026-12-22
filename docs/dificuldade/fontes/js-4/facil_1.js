/* Etapa 1 · Um contador que se desenha sozinho.
   Uma class é uma forma de bolo: new Contador(botao) faz um contador novo. Dentro dela, "this" é "este contador".
   Regra de ouro: o texto na tela é SEMPRE desenhado a partir do estado (os dados). Troque cada ____. */
class Contador {
  constructor(raiz) {
    this.raiz = raiz;                           /* o botão onde o texto aparece */
    this.estado = { n: 0 };                     /* os dados: o número de cliques */
    /* addEventListener('click', f) manda rodar f a cada clique. A seta () => mantém o this deste contador. */
    raiz.addEventListener('click', () => {
      this.estado = { n: this.estado.n + ____ };    /* soma 1 */
      this.desenhar();
    });
    this.desenhar();                            /* desenha já na criação: "hello, 0" */
  }

  desenhar() {
    /* `...${ }...` (template) mistura texto e valores. textContent escreve TEXTO, nunca HTML. */
    this.raiz.____ = `hello, ${this.estado.n}`;
  }
}
