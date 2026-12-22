/* Etapa 3 · Corrida, limpeza e HTML.
   Se a pessoa digita de novo antes de a busca anterior terminar, o resultado ANTIGO pode chegar depois do novo e
   sobrescrever a tela. A cura: cada busca recebe um número, e só a do número mais recente pode desenhar.
   destruir() desliga tudo: o debounce, o ouvinte e qualquer desenho futuro. Troque cada ____. */
const pausa = ms => new Promise(ok => setTimeout(ok, ms));

/* debounce completo (tarefa 1): cancelar() esquece a espera pendente. */
function debounce(fn, ms) {
  let espera, ultimo = null;
  function disparar() {
    const u = ultimo;
    espera = undefined;
    ultimo = null;
    if (u) fn.apply(u.ctx, u.args);
  }
  function debounced(...args) {
    ultimo = { ctx: this, args };
    clearTimeout(espera);
    espera = setTimeout(disparar, ms);
  }
  debounced.cancelar = function () { clearTimeout(espera); espera = undefined; ultimo = null; };
  debounced.agora = function () { clearTimeout(espera); disparar(); };
  return debounced;
}

function emFila(tarefas, limite, opcoes) {
  opcoes = opcoes || {};
  if (!(Number.isInteger(limite) && limite >= 1)) return Promise.reject(new TypeError('limite invalido'));
  return new Promise((resolver, rejeitar) => {
    const saida = new Array(tarefas.length);
    let proxima = 0, ativas = 0, concluidas = 0, parou = false;
    if (tarefas.length === 0) return resolver(saida);
    function iniciar() {
      while (!parou && ativas < limite && proxima < tarefas.length) {
        const n = proxima++;
        let p;
        ativas++;
        try { p = Promise.resolve(tarefas[n]()); } catch (e) { p = Promise.reject(e); }
        p.then(
          valor => { saida[n] = opcoes.continuarNoErro ? { ok: true, valor } : valor; },
          erro => {
            if (opcoes.continuarNoErro) saida[n] = { ok: false, erro };
            else if (!parou) { parou = true; rejeitar(erro); }
          }
        ).then(() => {
          ativas--; concluidas++;
          if (parou) return;
          if (concluidas === tarefas.length) resolver(saida); else iniciar();
        });
      }
    }
    iniciar();
  });
}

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
    this.lista = api && api.lista ? api.lista : raiz;
    this.estado = { termo: '', carregando: false, erro: null, pessoas: [] };
    this.rodada = 0;          /* número da busca mais recente: uma busca velha descobre que ficou para trás */
    this.vivo = true;         /* vira false em destruir() */
    this.buscar = debounce(termo => this.carregar(termo), 300);
    this.aoDigitar = e => this.buscar(e.target.value);   /* guardada para poder ser removida */
    raiz.addEventListener('input', this.aoDigitar);
    this.desenhar();
  }

  mudar(parte) {
    this.estado = Object.assign({}, this.estado, parte);
    this.desenhar();
  }

  carregar(termo) {
    const minha = ____this.rodada;        /* esta busca é a número "minha" */
    termo = termo.trim();
    if (termo === '') return this.mudar({ termo, carregando: false, erro: null, pessoas: [] });
    this.mudar({ termo, carregando: true, erro: null });
    this.todas(termo)
      .then(pessoas => emFila(pessoas.map(p => () => pedir('/api/foto/' + p.id).then(
        f => Object.assign({}, p, { foto: f.url }), () => p)), 2))
      /* Só desenha se ainda estiver vivo E esta ainda for a busca mais recente. Senão, o resultado velho é descartado. */
      .then(pessoas => { if (this.vivo && minha === ____) this.mudar({ carregando: false, pessoas }); })
      .catch(() => { if (this.vivo && minha === this.rodada) this.mudar({ carregando: false, erro: 'Não foi possível buscar agora.' }); });
  }

  todas(termo) {
    let lista = [];
    const pagina = n => n > 100 ? Promise.reject(new Error('limite de paginas')) :
      pedir('/api/pessoas?pagina=' + n + '&q=' + encodeURIComponent(termo))
        .then(({ itens, ultima }) => { lista = lista.concat(itens); return ultima ? lista : pagina(n + 1); });
    return pagina(1);
  }

  desenhar() {
    const e = this.estado;
    this.lista.textContent = e.erro ? e.erro : e.carregando ? 'Buscando...' : e.pessoas.map(p => p.nome).join(', ');
  }

  /* destruir(): nenhuma tecla futura, nenhuma resposta pendente, nenhum timer. */
  destruir() {
    this.vivo = ____;
    this.buscar.____();
    this.raiz.removeEventListener('input', this.aoDigitar);
  }
}
