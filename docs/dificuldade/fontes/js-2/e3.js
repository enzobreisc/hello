/* Etapa 3 · Falhas e escala. */
function emFila(tarefas, limite, opcoes) {
  opcoes = opcoes || {};

  if (!(Number.isInteger(limite) && limite >= 1)) {
    return Promise.reject(new TypeError('limite invalido'));
  }

  return new Promise((resolver, rejeitar) => {
    const saida = new Array(tarefas.length);
    let proxima = 0, ativas = 0, concluidas = 0, parou = false;

    if (tarefas.length === 0) return resolver(saida);

    function iniciar() {
      while (!parou && ativas < limite && proxima < tarefas.length) {
        const n = proxima++;
        let p;
        ativas++;
        /* A tarefa pode LANÇAR uma exceção antes de devolver a Promise: try/catch a transforma em rejeição. */
        try {
          p = Promise.resolve(tarefas[n]());
        } catch (e) {
          p = Promise.reject(e);
        }
        p.then(
          /* Deu certo: guarda o valor (ou { ok: true, valor } no modo continuarNoErro). */
          valor => { saida[n] = opcoes.continuarNoErro ? { ok: true, valor } : valor; },
          /* Deu errado: ou guarda o erro e segue, ou rejeita a fila inteira e para de iniciar novas. */
          erro => {
            if (opcoes.continuarNoErro) saida[n] = { ok: false, erro };
            else if (!parou) { parou = true; rejeitar(erro); }
          }
        ).then(() => {
          ativas--;
          concluidas++;
          if (parou) return;
          if (concluidas === tarefas.length) resolver(saida);
          else iniciar();   /* cada .then roda numa volta nova da fila de microtarefas: a pilha não cresce */
        });
      }
    }

    iniciar();
  });
}
