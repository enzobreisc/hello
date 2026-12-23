/* Etapa 2 · Tamanhos e limites estranhos. */
function emFila(tarefas, limite) {
  /* Limite inválido (0, negativo, NaN, 1.5, '2', undefined): rejeita com TypeError e não começa nada. */
  if (!(Number.isInteger(limite) && limite >= 1)) {
    return Promise.reject(new TypeError('limite invalido'));
  }

  return new Promise(resolver => {
    const saida = [];
    let proxima = 0, ativas = 0, concluidas = 0;

    /* Lista vazia: nenhuma tarefa vai terminar para chamar o resolver, então resolvemos já. */
    if (tarefas.length === 0) return resolver(saida);

    function iniciar() {
      /* Limite maior que a lista não atrapalha: proxima < tarefas.length para o laço. Limite 1 vira fila simples. */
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
