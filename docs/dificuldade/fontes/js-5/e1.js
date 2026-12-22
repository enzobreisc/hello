/* Etapa 1 · A busca de ponta a ponta: digitar, esperar, pedir todas as páginas e mostrar. */

/* Da tarefa 1: só a última digitação vale, depois de esperar ms sem nova tecla. */
function debounce(fn, ms) {
  let espera;
  return function (...args) {
    clearTimeout(espera);
    espera = setTimeout(() => fn.apply(this, args), ms);
  };
}

/* Da tarefa 3 (versão curta desta etapa): pede e devolve o JSON. */
function pedir(url) {
  return fetch(url).then(r => r.json());
}

class Busca {
  constructor(raiz, api) {
    this.raiz = raiz;
    /* api.lista é o elemento onde a lista aparece. */
    this.lista = api.lista;
    this.estado = { termo: '', carregando: false, erro: null, pessoas: [] };
    /* Só dispara a busca 300 ms depois da última tecla. */
    this.buscar = debounce(termo => this.carregar(termo), 300);
    raiz.addEventListener('input', e => this.buscar(e.target.value));
    this.desenhar();
  }

  /* Nunca altera o estado no lugar: cria um objeto novo e redesenha. */
  mudar(parte) {
    this.estado = Object.assign({}, this.estado, parte);
    this.desenhar();
  }

  carregar(termo) {
    this.mudar({ termo, carregando: true, erro: null });
    this.todas(termo).then(pessoas => this.mudar({ carregando: false, pessoas }));
  }

  /* Da tarefa 3: junta as páginas, uma depois da outra, até ultima: true. */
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

  /* A tela sai SEMPRE do estado. textContent escreve texto, nunca HTML. */
  desenhar() {
    const e = this.estado;
    this.lista.textContent = e.carregando ? 'Buscando...' : e.pessoas.map(p => p.nome).join(', ');
  }
}
