/* Etapa 3 · Esperar com educação e não pedir para sempre.
   Entre uma tentativa e outra, espere: 500 ms antes da 2ª, 1.000 ms antes da 3ª. Se o servidor mandar o
   cabeçalho Retry-After (em SEGUNDOS), obedeça. E um servidor com defeito pode nunca dizer ultima: true:
   desista depois de 100 páginas. Troque cada ____. */

/* pausa(ms): uma Promise que termina daqui a ms milissegundos. */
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
      /* r.headers.get('Retry-After') vem em segundos (texto); multiplique para virar milissegundos. */
      e.espera = Number(r.headers && r.headers.get && r.headers.get('Retry-After')) * ____;
      e.definitivo = r.status >= 400 && r.status < 500 && r.status !== 429;
      throw e;
    })
    .catch(erro => {
      if (erro.definitivo || tentativa >= 3) throw erro;
      /* Se o servidor mandou um tempo (maior que 0), use-o; senão: 500 na 1ª falha, 1000 na 2ª. */
      const espera = erro.espera > 0 ? erro.espera : 500 * Math.pow(2, tentativa - ____);
      return pausa(espera).then(() => pedir(url, tentativa + 1));
    });
}

function todas(opcoes) {
  const limite = (opcoes && opcoes.limitePaginas) || ____;     /* 100 por padrão */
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
