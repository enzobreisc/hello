/* Etapa 1 · Duas por vez, resultados na ordem. */
function emFila(tarefas, limite) {
  /* Devolvemos uma Promise que só termina quando a última tarefa terminar. */
  return new Promise(resolver => {
    const saida = [];                  /* resultados, cada um na posição da sua tarefa */
    let proxima = 0, ativas = 0, concluidas = 0;

    function iniciar() {
      /* Enquanto houver vaga (ativas < limite) E tarefas esperando, comece mais uma. */
      while (ativas < limite && proxima < tarefas.length) {
        const n = proxima++;           /* const dentro do while: cada volta guarda o SEU n */
        ativas++;
        tarefas[n]().then(valor => {
          saida[n] = valor;            /* a posição n garante a ordem, mesmo terminando fora de ordem */
          ativas--;
          concluidas++;
          /* Terminaram todas? Resolva. Senão, a vaga que abriu chama a próxima da fila. */
          if (concluidas === tarefas.length) resolver(saida);
          else iniciar();
        });
      }
    }

    iniciar();
  });
}
