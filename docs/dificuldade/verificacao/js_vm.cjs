'use strict';
/* Ambiente de teste de JavaScript (ES2015) para conferir as soluções no computador.
 * Imita o corretor da versão 2: relógio falso, fetch falso e mini-DOM.
 * O código do jogador roda em um contexto do módulo vm, sem acesso ao resto. */
const vm = require('vm');
const fs = require('fs');

const solta = () => new Promise(r => setImmediate(r));

function novoMundo(opcoes) {
  opcoes = opcoes || {};
  const m = { agora: 0, timers: [], proximoId: 1, pedidos: [], avisos: [], falhasAssert: [] };

  /* Relógio falso: setTimeout/clearTimeout só andam quando o teste manda. */
  m.setTimeout = (fn, ms, ...args) => {
    const t = { id: m.proximoId++, quando: m.agora + Math.max(0, Number(ms) || 0), fn, args, seq: m.proximoId };
    m.timers.push(t);
    return t.id;
  };
  m.clearTimeout = id => { m.timers = m.timers.filter(t => t.id !== id); };
  m.pendentes = () => m.timers.length;
  m.avancar = async ms => {
    const alvo = m.agora + ms;
    await solta();
    for (;;) {
      m.timers.sort((a, b) => a.quando - b.quando || a.seq - b.seq);
      const t = m.timers[0];
      if (!t || t.quando > alvo) break;
      m.timers.shift();
      m.agora = t.quando;
      try { t.fn(...t.args); } catch (e) { m.avisos.push('timer lançou: ' + e.message); }
      await solta();
    }
    m.agora = alvo;
    await solta();
  };
  m.esgotar = async () => { for (let i = 0; i < 1000 && m.timers.length; i++) await m.avancar(1000); };

  /* fetch falso: rotas(url, n) devolve { status, corpo, cabecalhos, atraso, json:false } */
  m.contagem = {};
  m.rotas = () => ({ status: 404, corpo: null });
  m.fetch = url => {
    const n = (m.contagem[url] = (m.contagem[url] || 0) + 1);
    m.pedidos.push({ url, em: m.agora });
    const r = m.rotas(url, n, m.pedidos.length) || { status: 404 };
    return new Promise((resolve, reject) => {
      const responder = () => {
        if (r.rede) return reject(new TypeError('Failed to fetch'));
        const cab = r.cabecalhos || {};
        resolve({
          ok: r.status >= 200 && r.status < 300,
          status: r.status,
          headers: { get: k => (k in cab ? String(cab[k]) : (k.toLowerCase() in cab ? String(cab[k.toLowerCase()]) : null)) },
          json: () => (r.naoJson ? Promise.reject(new SyntaxError('Unexpected token o in JSON')) : Promise.resolve(JSON.parse(JSON.stringify(r.corpo)))),
          text: () => Promise.resolve(typeof r.corpo === 'string' ? r.corpo : JSON.stringify(r.corpo))
        });
      };
      if (r.atraso) m.setTimeout(responder, r.atraso); else responder();
    });
  };

  /* Mini-DOM */
  const escapar = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  m.elemento = () => {
    const el = { ouvintes: {}, _texto: '', value: '' };
    el.addEventListener = (tipo, fn) => { (el.ouvintes[tipo] = el.ouvintes[tipo] || []).push(fn); };
    el.removeEventListener = (tipo, fn) => { el.ouvintes[tipo] = (el.ouvintes[tipo] || []).filter(f => f !== fn); };
    el.numOuvintes = () => Object.keys(el.ouvintes).reduce((s, k) => s + el.ouvintes[k].length, 0);
    el.disparar = (tipo, extra) => (el.ouvintes[tipo] || []).slice().forEach(f => f(Object.assign({ target: el, type: tipo }, extra)));
    el.click = () => el.disparar('click');
    el.digitar = v => { el.value = v; el.disparar('input'); };
    el.desenhos = 0;
    Object.defineProperty(el, 'textContent', { get: () => el._texto, set: v => { el._texto = String(v); el.desenhos++; } });
    Object.defineProperty(el, 'innerHTML', { get: () => escapar(el._texto), set: v => { el._texto = String(v); el.desenhos++; } });
    return el;
  };

  const consoleFalso = {
    log: () => {}, error: () => {}, warn: () => {},
    assert: (cond, msg) => { if (!cond) m.falhasAssert.push(String(msg)); }
  };
  const contexto = vm.createContext({
    setTimeout: m.setTimeout, clearTimeout: m.clearTimeout, fetch: m.fetch, console: consoleFalso,
    Date: Object.assign(function () {}, { now: () => m.agora }),
    document: { createElement: () => m.elemento() }
  });

  /* Roda o código do jogador e devolve os nomes pedidos. */
  m.carregar = (codigo, nomes) => {
    const lista = nomes.map(n => `${n}: typeof ${n} !== 'undefined' ? ${n} : undefined`).join(', ');
    return vm.runInContext(`"use strict";\n${codigo}\n;({ ${lista} })`, contexto, { timeout: 2000 });
  };
  m.rodar = (codigo) => vm.runInContext(codigo, contexto, { timeout: 2000 });
  return m;
}

/* Executa a lista de testes: argv[2] = arquivo da solução, argv[3] = etapa máxima. */
async function executar(testes, nomes) {
  const arquivo = process.argv[2];
  const ate = Number(process.argv[3] || 3);
  const codigo = fs.readFileSync(arquivo, 'utf8');
  let falhas = 0;
  for (const t of testes) {
    if (t.etapa > ate) continue;
    const m = novoMundo();
    let lim;
    try {
      const api = m.carregar(codigo, nomes);
      await Promise.race([
        t.fn(m, api),
        new Promise((_, rej) => { lim = setTimeout(() => rej(new Error('passou de 2 s reais')), 2000); })
      ]);
      console.log('OK ' + t.id);
    } catch (e) {
      falhas++;
      console.log('FALHOU ' + t.id + ': ' + (e && e.message ? e.message : e));
    } finally { clearTimeout(lim); }
  }
  process.exit(falhas ? 1 : 0);
}

function prova(cond, msg) { if (!cond) throw new Error(msg); }
function igual(a, b, msg) {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg} (veio ${JSON.stringify(a)}, esperado ${JSON.stringify(b)})`);
}
module.exports = { novoMundo, executar, prova, igual, solta };
