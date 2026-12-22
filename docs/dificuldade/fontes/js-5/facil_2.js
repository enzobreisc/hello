/* Etapa 2 · Vazio, erro e fotos.
   Termo vazio limpa a lista SEM pedir nada. Se a busca falhar, mostre uma mensagem simples. Depois da lista, baixe a
   foto de cada pessoa, no máximo 2 por vez (emFila da tarefa 2); se uma foto falhar, a pessoa fica sem foto e a lista
   continua. Troque cada ____. */
const pausa = ms => new Promise(ok => setTimeout(ok, ms));

function debounce(fn, ms) {
  let espera;
  return function (...args) {
    clearTimeout(espera);
    espera = setTimeout(() => fn.apply(this, args), ms);
  };
}

/* Da tarefa 2: no máximo "limite" tarefas ao mesmo tempo, resultados na ordem. */
function emFila(tarefas, limite) {
  return new Promise(resolver => {
    const saida = [];
    let proxima = 0, ativas = 0, concluidas = 0;
    if (tarefas.length === 0) return resolver(saida);
    function iniciar() {
      while (ativas < limite && proxima < tarefas.length) {
        const n = proxima++;
        ativas++;
        tarefas[n]().then(valor => {
          saida[n] = valor;
          ativas--;
          concluidas++;
          if (concluidas === tarefas.length) resolver(saida);
          else iniciar();
        });
      }
    }
    iniciar();
  });
}

/* Da tarefa 3: até 3 tentativas, com espera de 500 ms e 1.000 ms; 4xx (menos 429) não repete. */
function pedir(url, tentativa = 1) {
  return fetch(url)
    .then(r => {
      if (r.ok) return r.json();
      const e = new Error(String(r.status));
      e.definitivo = r.status >= 400 && r.status < 500 && r.status !== 429;
      throw e;
    })
    .catch(erro => {
      if (erro.definitivo || tentativa >= 3) throw erro;
      return pausa(500 * Math.pow(2, tentativa - 1)).then(() => pedir(url, tentativa + 1));
    });
}

class Busca {
  constructor(raiz, api) {
    this.raiz = raiz;
    this.lista = api.lista;
    this.estado = { termo: '', carregando: false, erro: null, pessoas: [] };
    this.buscar = debounce(termo => this.carregar(termo), 300);
    raiz.addEventListener('input', e => this.buscar(e.target.value));
    this.desenhar();
  }

  mudar(parte) {
    this.estado = Object.assign({}, this.estado, parte);
    this.desenhar();
  }

  carregar(termo) {
    termo = termo.trim();
    /* Termo vazio: limpa a lista e NÃO faz pedido nenhum. */
    if (termo ____ '') return this.mudar({ termo, carregando: false, erro: null, pessoas: [] });
    this.mudar({ termo, carregando: true, erro: null });
    this.todas(termo)
      /* Depois da lista, uma foto por pessoa, 2 por vez. Foto que falha: a pessoa fica sem foto (o .then da falha devolve p). */
      .then(pessoas => emFila(pessoas.map(p => () => pedir('/api/foto/' + p.id).then(
        f => Object.assign({}, p, { foto: f.____ }),
        () => ____)), 2))
      .then(pessoas => this.mudar({ carregando: false, pessoas }))
      /* Qualquer falha da lista: mensagem simples para a pessoa. */
      .catch(() => this.mudar({ carregando: false, erro: '____' }));
  }

  todas(termo) {
    let lista = [];
    const pagina = n => n > 100 ? Promise.reject(new Error('limite de paginas')) :
      pedir('/api/pessoas?pagina=' + n + '&q=' + encodeURIComponent(termo))
        .then(({ itens, ultima }) => {
          lista = lista.concat(itens);
          return ultima ? lista : pagina(n + 1);
        });
    return pagina(1);
  }

  desenhar() {
    const e = this.estado;
    this.lista.textContent = e.erro ? e.erro : e.carregando ? 'Buscando...' : e.pessoas.map(p => p.nome).join(', ');
  }
}
