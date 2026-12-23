/* Etapa 1 · A busca de ponta a ponta.
   Peças que você já fez: debounce (esperar a pessoa parar de digitar), pedir (fetch) e a junção das páginas.
   Aqui elas se ligam: digitou -> espera 300 ms -> busca todas as páginas -> mostra os nomes.
   Regra do estado: a tela é desenhada SEMPRE a partir de this.estado, e o estado nunca é alterado no lugar.
   Troque cada ____. */
function debounce(fn, ms) {
  let espera;
  return function (...args) {
    clearTimeout(espera);
    espera = setTimeout(() => fn.apply(this, args), ms);
  };
}

function pedir(url) {
  return fetch(url).then(r => r.json());
}

class Busca {
  constructor(raiz, api) {
    this.raiz = raiz;                           /* o campo onde a pessoa digita */
    this.lista = api.lista;                     /* o lugar onde a lista aparece */
    this.estado = { termo: '', carregando: false, erro: null, pessoas: [] };
    /* Só busca 300 ms depois da última tecla. */
    this.buscar = debounce(termo => this.carregar(termo), ____);
    /* 'input' é o evento de "digitou"; e.target.value é o que está escrito no campo. */
    raiz.addEventListener('input', e => this.buscar(e.target.____));
    this.desenhar();
  }

  mudar(parte) {
    this.estado = Object.assign({}, this.estado, parte);      /* objeto NOVO, nunca o mesmo alterado */
    this.desenhar();
  }

  carregar(termo) {
    this.mudar({ termo, carregando: true, erro: null });
    this.todas(termo).then(pessoas => this.mudar({ carregando: false, ____ }));
  }

  todas(termo) {
    let lista = [];
    const pagina = n =>
      pedir('/api/pessoas?pagina=' + n + '&q=' + encodeURIComponent(termo))
        .then(({ itens, ultima }) => {
          lista = lista.concat(itens);
          return ultima ? lista : pagina(n + 1);
        });
    return pagina(1);
  }

  desenhar() {
    const e = this.estado;
    /* textContent: texto, nunca HTML. map pega o nome de cada pessoa; join junta com ", ". */
    this.lista.textContent = e.carregando ? 'Buscando...' : e.pessoas.map(p => p.____).join(', ');
  }
}
