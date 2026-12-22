/* Etapa 1 · Juntar as páginas, tentando de novo quando o servidor falha. */

/* pedir(url): devolve o JSON da resposta; se falhar, tenta de novo (até 3 vezes no total). */
function pedir(url, tentativa = 1) {
  return fetch(url)
    .then(r => {
      /* r.ok é verdadeiro para status 200 a 299. Senão, transformamos o status num erro. */
      if (r.ok) return r.json();
      throw new Error(String(r.status));
    })
    .catch(erro => {
      /* Já foi a terceira tentativa? Desiste e passa o erro adiante. */
      if (tentativa >= 3) throw erro;
      /* Senão, pede de novo, contando mais uma tentativa. */
      return pedir(url, tentativa + 1);
    });
}

/* todas(): pede a página 1, depois a 2, e assim por diante, até uma página dizer ultima: true. */
function todas() {
  let lista = [];

  function pagina(n) {
    return pedir('/api/pessoas?pagina=' + n).then(({ itens, ultima }) => {
      lista = lista.concat(itens);                 /* junta, na ordem */
      return ultima ? lista : pagina(n + 1);       /* ultima? entrega tudo. Senão, a próxima página */
    });
  }

  return pagina(1);
}
