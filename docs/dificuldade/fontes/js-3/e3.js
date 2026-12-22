/* Etapa 3 · Esperar com educação e não pedir para sempre. */

/* pausa(ms): uma Promise que termina depois de ms milissegundos. */
const pausa = ms => new Promise(ok => setTimeout(ok, ms));

function pedir(url, tentativa = 1) {
  return fetch(url)
    .then(r => {
      if (r.ok) {
        return r.json().catch(() => {
          const e = new Error('resposta invalida');
          e.definitivo = true;
          throw e;
        });
      }
      const e = new Error(String(r.status));
      e.status = r.status;
      /* Retry-After vem em SEGUNDOS: o servidor diz quanto quer que esperemos. Sem o cabeçalho, vira NaN (e é ignorado). */
      e.espera = Number(r.headers && r.headers.get && r.headers.get('Retry-After')) * 1000;
      e.definitivo = r.status >= 400 && r.status < 500 && r.status !== 429;
      throw e;
    })
    .catch(erro => {
      if (erro.definitivo || tentativa >= 3) throw erro;
      /* Espera o que o servidor mandou; senão, 500 ms na 1ª falha e 1.000 ms na 2ª (dobra a cada tentativa). */
      const espera = erro.espera > 0 ? erro.espera : 500 * Math.pow(2, tentativa - 1);
      return pausa(espera).then(() => pedir(url, tentativa + 1));
    });
}

function todas(opcoes) {
  /* Um servidor com defeito pode nunca dizer ultima: true; por isso há um limite de páginas (100 por padrão). */
  const limite = (opcoes && opcoes.limitePaginas) || 100;
  let lista = [];

  function pagina(n) {
    if (n > limite) return Promise.reject(new Error('limite de paginas'));
    return pedir('/api/pessoas?pagina=' + n).then(({ itens, ultima }) => {
      lista = lista.concat(itens);
      return ultima ? lista : pagina(n + 1);
    });
  }

  return pagina(1);
}
