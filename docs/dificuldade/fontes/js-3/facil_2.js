/* Etapa 2 · Quando desistir.
   Repetir só ajuda quando o problema é do servidor e passageiro. Um erro 404 ("não existe") ou 400 ("pedido
   errado") vai dar o mesmo resultado sempre: repetir só desperdiça. O 429 ("muitos pedidos") é uma exceção: passa
   com o tempo. E resposta que não é JSON também não melhora sozinha. Troque cada ____. */
function pedir(url, tentativa = 1) {
  return fetch(url)
    .then(r => {
      if (r.ok) {
        /* r.json() falha se o corpo não for JSON. Transformamos essa falha num erro "definitivo". */
        return r.json().catch(() => {
          const e = new Error('resposta invalida');
          e.definitivo = ____;
          throw e;
        });
      }
      const e = new Error(String(r.status));
      /* definitivo: status de 400 a 499, MENOS o 429 */
      e.definitivo = r.status >= 400 && r.status < 500 && r.status !== ____;
      throw e;
    })
    .catch(erro => {
      if (erro.definitivo || tentativa >= 3) throw erro;
      return pedir(url, tentativa + 1);
    });
}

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
