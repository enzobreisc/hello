/* Etapa 1: só a última chamada vale, depois de esperar. */
function debounce(fn, ms) {
  /* "espera" guarda o número do timer que está contando agora (ou nada). */
  let espera;

  /* Esta é a função que o resto do programa vai chamar no lugar de fn. */
  return function (...args) {
    /* Chegou chamada nova: apaga o timer anterior, a espera recomeça do zero. */
    clearTimeout(espera);
    /* Agenda fn para daqui a ms milissegundos, com os argumentos desta chamada. */
    espera = setTimeout(() => fn(...args), ms);
  };
}
