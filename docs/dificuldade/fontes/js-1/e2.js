/* Etapa 2: mantém o this e os argumentos da última chamada. */
function debounce(fn, ms) {
  let espera;

  /* function (e não seta) para ter o próprio "this": quem chama como obj.f() deixa obj aqui. */
  return function (...args) {
    clearTimeout(espera);
    /* A seta () => dentro do setTimeout herda o this de cima, e apply entrega ele a fn. */
    espera = setTimeout(() => fn.apply(this, args), ms);
  };
}
