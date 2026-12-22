/* Etapa 2 · Quando desistir: erros definitivos e resposta que não é JSON. */
function pedir(url, tentativa = 1) {
  return fetch(url)
    .then(r => {
      if (r.ok) {
        /* Corpo que não é JSON: r.json() falha. Marcamos como erro DEFINITIVO (repetir não conserta). */
        return r.json().catch(() => {
          const e = new Error('resposta invalida');
          e.definitivo = true;
          throw e;
        });
      }
      const e = new Error(String(r.status));
      /* 4xx é culpa de quem pediu (não repete), menos 429 ("muitos pedidos"), que passa com o tempo. */
      e.definitivo = r.status >= 400 && r.status < 500 && r.status !== 429;
      throw e;
    })
    .catch(erro => {
      if (erro.definitivo || tentativa >= 3) throw erro;
      return pedir(url, tentativa + 1);
    });
}

/* Uma página só (ultima: true) ou uma página com itens vazios: concat de lista vazia não estraga nada. */
function todas() {
  let lista = [];

  function pagina(n) {
    return pedir('/api/pessoas?pagina=' + n).then(({ itens, ultima }) => {
      lista = lista.concat(itens);
      return ultima ? lista : pagina(n + 1);
    });
  }

  return pagina(1);
}
