/* Etapa 2 · Limites estranhos.
   Três cuidados: lista vazia (ninguém vai terminar para avisar que acabou), limite inválido (0, -1, 1.5, '2'...)
   e limite maior que a lista. Troque cada ____. */
function emFila(tarefas, limite) {
  /* Número inteiro e pelo menos 1? Number.isInteger(x) só é verdadeiro para inteiros de verdade ('2' não é). */
  if (!(Number.isInteger(limite) && limite >= ____)) {
    /* Promise.reject(erro) devolve uma Promise que já nasce rejeitada. */
    return Promise.reject(new ____('limite invalido'));
  }

  return new Promise(resolver => {
    const saida = [];
    let proxima = 0, ativas = 0, concluidas = 0;

    /* Lista vazia: resolva já, com a lista vazia. */
    if (tarefas.length === 0) return resolver(____);

    function iniciar() {
      while (ativas < limite && proxima < tarefas.length) {
        const n = proxima++;
        ativas++;
        tarefas[n]().then(valor => {
          saida[n] = valor;
          ativas--;
          concluidas++;
          if (concluidas === tarefas.length) resolver(saida);
          else iniciar();
        });
      }
    }

    iniciar();
  });
}
