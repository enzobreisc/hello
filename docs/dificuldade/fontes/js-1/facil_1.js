/* Etapa 1 · Debounce: só a última chamada vale.
   Pense no elevador: a porta só fecha depois de ms milissegundos SEM ninguém novo entrando.
   Cada pessoa que chega faz a contagem recomeçar. Troque cada ____. */
function debounce(fn, ms) {
  /* "espera" guarda o número do timer que está contando agora. Fica aqui fora, de propósito:
     a função devolvida lá embaixo enxerga esta variável a cada chamada (isso se chama closure). */
  let espera;

  return function (...args) {          /* ...args junta tudo o que veio na chamada numa lista */
    /* 1) Chegou chamada nova: desligue o timer anterior. */
    ____(espera);
    /* 2) Agende fn para daqui a ms milissegundos, com os mesmos argumentos desta chamada. */
    espera = setTimeout(() => fn(____), ms);
  };
}
