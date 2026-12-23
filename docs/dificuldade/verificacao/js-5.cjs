'use strict';
/* Testes de js-5 (espelham docs/testes/js-5.md). */
const { executar, prova, igual } = require('./js_vm.cjs');

const gente = (prefixo, n, ini) => Array.from({ length: n }, (_, i) => ({ id: ini + i, nome: prefixo + (ini + i) }));
const termoDe = url => decodeURIComponent((/[?&]q=([^&]*)/.exec(url) || [])[1] || '');
const paginaDe = url => Number(/pagina=(\d+)/.exec(url)[1]);

/* API: 'ana' tem 3 páginas (57 pessoas), 'ab' tem 1 página (5 pessoas). Fotos: /api/foto/ID -> { url }. */
function montar(m, opc) {
  opc = opc || {};
  m.rotas = url => {
    if (url.indexOf('/api/foto/') === 0) {
      const id = Number(url.split('/').pop());
      if (opc.fotoFalha && opc.fotoFalha.indexOf(id) >= 0) return { status: 404 };
      return { status: 200, corpo: { url: '/f/' + id + '.png' }, atraso: opc.atrasoFoto || 0 };
    }
    const t = termoDe(url), p = paginaDe(url);
    if (opc.erroPagina1 && p === 1) return { status: 503 };
    const atraso = (opc.atraso && opc.atraso[t]) || 0;
    if (t === 'ana') return { status: 200, atraso, corpo: { itens: gente('Ana', p === 3 ? 17 : 20, (p - 1) * 20 + 1), ultima: p === 3 } };
    if (t === 'ab') return { status: 200, atraso, corpo: { itens: opc.nomesAb ? opc.nomesAb : gente('Ab', 5, 1000), ultima: true } };
    return { status: 200, corpo: { itens: [], ultima: true } };
  };
}
function nova(m, Busca) {
  const raiz = m.elemento(), lista = m.elemento();
  const b = new Busca(raiz, { lista });
  return { raiz, lista, b };
}
const pedidosDePagina = m => m.pedidos.filter(p => p.url.indexOf('/api/pessoas') === 0);
const fotos = m => m.pedidos.filter(p => p.url.indexOf('/api/foto/') === 0);
const nomes = lista => lista.textContent;

const testes = [
  { id: 'js-5-e1-t1', etapa: 1, fn: async (m, { Busca }) => {
    montar(m); const { raiz } = nova(m, Busca);
    raiz.digitar('a'); await m.avancar(50); raiz.digitar('an'); await m.avancar(50); raiz.digitar('ana'); await m.avancar(300); await m.avancar(0);
    const ps = pedidosDePagina(m);
    prova(ps.length >= 1 && ps[0].url === '/api/pessoas?pagina=1&q=ana', 'primeiro pedido: ' + (ps[0] && ps[0].url));
    prova(ps.every(p => termoDe(p.url) === 'ana'), 'só o termo ana devia ser buscado');
  } },
  { id: 'js-5-e1-t2', etapa: 1, fn: async (m, { Busca }) => {
    montar(m); const { raiz, b } = nova(m, Busca);
    raiz.digitar('ana'); await m.avancar(300); await m.avancar(5000);
    igual(b.estado.pessoas.length, 57, 'pessoas no estado');
    igual(pedidosDePagina(m).map(p => paginaDe(p.url)), [1, 2, 3], 'pedidos de página');
  } },
  { id: 'js-5-e1-t3', etapa: 1, fn: async (m, { Busca }) => {
    montar(m, { atraso: { ana: 100 } }); const { raiz, lista } = nova(m, Busca);
    raiz.digitar('ana'); await m.avancar(300); await m.avancar(50);
    igual(nomes(lista), 'Buscando...', 'durante a busca');
    await m.avancar(5000);
    prova(nomes(lista).indexOf('Ana1, Ana2') === 0 && nomes(lista).split(', ').length === 57, 'depois: nomes separados por vírgula');
  } },
  { id: 'js-5-e2-t1', etapa: 2, fn: async (m, { Busca }) => {
    montar(m); const { raiz, lista } = nova(m, Busca);
    raiz.digitar('ana'); await m.avancar(300); await m.avancar(5000);
    const antes = m.pedidos.length; raiz.digitar(''); await m.avancar(300); await m.avancar(1000);
    igual(nomes(lista), '', 'lista vazia'); igual(m.pedidos.length, antes, 'nenhum pedido novo');
  } },
  { id: 'js-5-e2-t2', etapa: 2, fn: async (m, { Busca }) => {
    montar(m, { erroPagina1: true }); const { raiz, lista, b } = nova(m, Busca);
    raiz.digitar('ana'); await m.avancar(300); await m.avancar(5000);
    igual(nomes(lista), 'Não foi possível buscar agora.', 'mensagem'); igual(pedidosDePagina(m).length, 3, '3 pedidos');
    igual(b.estado.carregando, false, 'carregando');
  } },
  { id: 'js-5-e2-t3', etapa: 2, fn: async (m, { Busca }) => {
    montar(m, { atrasoFoto: 100 }); const { raiz } = nova(m, Busca);
    raiz.digitar('ab'); await m.avancar(300); await m.avancar(1000);
    const fs = fotos(m); igual(fs.length, 5, '5 fotos');
    let max = 0; fs.forEach(f => { const n = fs.filter(g => g.em <= f.em && g.em + 100 > f.em).length; max = Math.max(max, n); });
    igual(max, 2, 'máximo de fotos juntas');
    igual(fs[4].em + 100 - fs[0].em, 300, 'as 5 fotos terminam em 300 ms');
  } },
  { id: 'js-5-e2-t4', etapa: 2, fn: async (m, { Busca }) => {
    montar(m, { fotoFalha: [1002] }); const { raiz, b, lista } = nova(m, Busca);
    raiz.digitar('ab'); await m.avancar(300); await m.avancar(5000);
    igual(b.estado.pessoas.length, 5, '5 pessoas'); prova(!b.estado.pessoas[2].foto && b.estado.pessoas[0].foto, 'a 3ª sem foto, as outras com');
    igual(nomes(lista), 'Ab1000, Ab1001, Ab1002, Ab1003, Ab1004', 'a lista continua');
  } },
  { id: 'js-5-e3-t1', etapa: 3, fn: async (m, { Busca }) => {
    montar(m, { atraso: { ana: 500, ab: 50 } }); const { raiz, lista, b } = nova(m, Busca);
    raiz.digitar('ana'); await m.avancar(350); raiz.digitar('ab'); await m.avancar(300); await m.avancar(5000);
    igual(b.estado.pessoas.length, 5, 'só as 5 de ab');
    igual(nomes(lista), 'Ab1000, Ab1001, Ab1002, Ab1003, Ab1004', 'a lista final');
  } },
  { id: 'js-5-e3-t2', etapa: 3, fn: async (m, { Busca }) => {
    montar(m); let o = nova(m, Busca);
    o.raiz.digitar('ana'); await m.avancar(100); o.b.destruir(); await m.avancar(1000);
    igual(m.pedidos.length, 0, 'nenhum pedido no 1º caso'); igual(m.pendentes(), 0, 'timers'); igual(o.raiz.numOuvintes(), 0, 'ouvintes');
  } },
  { id: 'js-5-e3-t3', etapa: 3, fn: async (m, { Busca }) => {
    const feio = '<img src=x onerror=alert(1)>';
    montar(m, { nomesAb: [{ id: 1, nome: feio }] }); const { raiz, lista } = nova(m, Busca);
    raiz.digitar('ab'); await m.avancar(300); await m.avancar(2000);
    prova(lista.textContent.indexOf(feio) >= 0, 'o texto literal devia aparecer'); prova(lista.innerHTML.indexOf('&lt;img') >= 0, 'innerHTML devia ter &lt;img');
  } }
];
/* O 2º caso do e3-t2 (destruir durante a busca) roda como teste próprio, no mesmo id. */
const t2 = testes.find(t => t.id === 'js-5-e3-t2');
const original = t2.fn;
t2.fn = async (m, api) => {
  await original(m, api);
  const { novoMundo } = require('./js_vm.cjs');
  const w = novoMundo(); const API = w.carregar(require('fs').readFileSync(process.argv[2], 'utf8'), ['Busca']);
  montar(w, { atraso: { ana: 200 } });
  const o = nova(w, API.Busca);
  o.raiz.digitar('ana'); await w.avancar(300); await w.avancar(100);
  const antes = o.lista.textContent; o.b.destruir(); await w.avancar(5000);
  igual(o.lista.textContent, antes, 'a tela não devia mudar depois de destruir()');
  igual(w.pendentes(), 0, 'timers pendentes'); igual(o.raiz.numOuvintes(), 0, 'ouvintes');
};
executar(testes, ['Busca']);
