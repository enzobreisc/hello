/* Etapa 1 · Juntar as páginas e tentar de novo.
   O servidor entrega as pessoas em páginas de 20. Você pede a página 1, depois a 2... até uma página dizer
   ultima: true. Quando o servidor tem um problema passageiro (erro 503), vale pedir de novo, até 3 vezes no total.
   fetch(url) devolve uma Promise com a resposta; r.ok diz se o status foi de sucesso; r.json() lê o corpo. Troque cada ____. */
function pedir(url, tentativa = 1) {
  return fetch(url)
    .then(r => {
      if (r.____) return r.json();               /* ok: devolve o conteúdo */
      throw new Error(String(r.status));         /* senão: vira erro (a mensagem é o status, como "503") */
    })
    .catch(erro => {
      /* terceira tentativa? Desiste. */
      if (tentativa >= ____) throw erro;
      return pedir(url, tentativa + ____);       /* senão, tenta de novo contando mais uma */
    });
}

function todas() {
  let lista = [];

  function pagina(n) {
    return pedir('/api/pessoas?pagina=' + n).then(({ itens, ultima }) => {
      lista = lista.concat(itens);               /* concat junta duas listas numa nova */
      return ultima ? lista : pagina(____);      /* última? entrega. Senão, a próxima página */
    });
  }

  return pagina(1);
}
