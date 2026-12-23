/* Etapa 2 · O this e os argumentos continuam valendo.
   Quando alguém chama obj.somar(2, 3), dentro da função o "this" é o obj. O debounce precisa
   entregar o mesmo this e os mesmos argumentos para fn. Troque cada ____. */
function debounce(fn, ms) {
  let espera;

  /* Aqui tem de ser "function" (e não seta): só ela ganha um this próprio a cada chamada. */
  return ____ (...args) {
    clearTimeout(espera);
    /* A seta () => dentro do setTimeout não cria this novo: ela usa o da função de fora.
       fn.apply(isto, lista) chama fn com "isto" como this e os itens da lista como argumentos. */
    espera = setTimeout(() => fn.apply(____, args), ms);
  };
}
