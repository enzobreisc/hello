/* Etapa 1 · Duas tarefas por vez, resultados na ordem.
   Pense no caixa do banco: no máximo "limite" clientes sendo atendidos ao mesmo tempo; quando um termina,
   o próximo da fila senta. Cada tarefa é uma função que, quando chamada, COMEÇA o trabalho e devolve uma Promise
   (uma "promessa de resultado"). Troque cada ____. */
function emFila(tarefas, limite) {
  return new Promise(resolver => {
    const saida = [];                          /* o resultado de cada tarefa, na posição dela */
    let proxima = 0, ativas = 0, concluidas = 0;

    function iniciar() {
      /* Enquanto houver vaga E tarefa esperando, comece mais uma. */
      while (ativas < ____ && proxima < tarefas.length) {
        const n = proxima++;                   /* qual tarefa estou começando */
        ativas++;
        /* tarefas[n]() COMEÇA a tarefa. .then(...) diz o que fazer quando ela terminar. */
        tarefas[n]().then(valor => {
          saida[____] = valor;                 /* a posição n garante a ordem */
          ativas--;
          concluidas++;
          /* Acabaram todas? Entregue a lista. Senão, a vaga que abriu chama a próxima. */
          if (concluidas === tarefas.length) resolver(saida);
          else ____();
        });
      }
    }

    iniciar();
  });
}
