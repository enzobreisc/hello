/* Etapa 3: cancelar, agora e nada de timer sobrando. */
function debounce(fn, ms) {
  /* espera: timer em andamento; ultimo: o que a última chamada trouxe (this e argumentos). */
  let espera, ultimo = null;

  function disparar() {
    const u = ultimo;
    /* Limpa o estado ANTES de chamar fn: se fn lançar erro, as próximas chamadas começam do zero. */
    espera = undefined;
    ultimo = null;
    if (u) fn.apply(u.ctx, u.args);
  }

  function debounced(...args) {
    /* Guarda o this e os argumentos desta chamada, e reinicia a contagem. */
    ultimo = { ctx: this, args };
    clearTimeout(espera);
    espera = setTimeout(disparar, ms);
  }

  /* cancelar(): esquece a chamada pendente e desliga o timer. */
  debounced.cancelar = function () {
    clearTimeout(espera);
    espera = undefined;
    ultimo = null;
  };

  /* agora(): desliga o timer e dispara já. Sem pendência, disparar() não faz nada. */
  debounced.agora = function () {
    clearTimeout(espera);
    disparar();
  };

  return debounced;
}
