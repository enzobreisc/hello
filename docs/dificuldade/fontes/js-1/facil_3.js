/* Etapa 3 · cancelar(), agora() e nenhum timer sobrando.
   Funções também são objetos: dá para pendurar métodos nelas (debounced.cancelar = ...). Troque cada ____. */
function debounce(fn, ms) {
  let espera, ultimo = null;           /* ultimo: o this e os argumentos da última chamada */

  function disparar() {
    const u = ultimo;
    /* Limpe o estado ANTES de chamar fn: se fn lançar um erro, as próximas chamadas começam do zero. */
    espera = undefined;
    ultimo = null;
    if (u) fn.apply(u.ctx, u.args);
  }

  function debounced(...args) {
    ultimo = { ctx: this, args };
    clearTimeout(espera);
    espera = setTimeout(disparar, ms);
  }

  /* cancelar(): desliga o timer e esquece a chamada pendente. */
  debounced.cancelar = function () {
    clearTimeout(____);
    espera = undefined;
    ultimo = ____;
  };

  /* agora(): desliga o timer e dispara já (se não houver nada pendente, disparar não faz nada). */
  debounced.agora = function () {
    clearTimeout(espera);
    ____();
  };

  return debounced;
}
