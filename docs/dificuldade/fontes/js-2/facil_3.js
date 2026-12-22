/* Etapa 3 · Falhas e escala.
   Se uma tarefa falha, a fila rejeita e para de começar novas. Com { continuarNoErro: true }, anota o erro e segue.
   E uma tarefa pode LANÇAR um erro antes mesmo de devolver a Promise. Troque cada ____. */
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
        /* try/catch pega o erro lançado na largada e o transforma em promessa rejeitada. */
        try {
          p = Promise.resolve(tarefas[n]());
        } catch (e) {
          p = Promise.____(e);
        }
        /* .then(quandoDeuCerto, quandoDeuErrado) */
        p.then(
          valor => { saida[n] = opcoes.continuarNoErro ? { ok: true, valor } : valor; },
          erro => {
            if (opcoes.continuarNoErro) saida[n] = { ok: false, ____ };
            else if (!parou) { parou = true; rejeitar(erro); }
          }
        ).then(() => {
          ativas--;
          concluidas++;
          if (parou) return;
          if (concluidas === tarefas.length) resolver(saida);
          else iniciar();
        });
      }
    }

    iniciar();
  });
}
