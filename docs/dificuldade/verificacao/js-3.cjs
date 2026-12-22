'use strict';
/* Testes de js-3 (espelham docs/testes/js-3.md). */
const { executar, prova, igual } = require('./js_vm.cjs');

const itensDe = (p, qtd) => Array.from({ length: qtd }, (_, i) => ({ id: (p - 1) * 20 + i + 1, nome: 'P' + ((p - 1) * 20 + i + 1) }));
const numPagina = url => Number(/pagina=(\d+)/.exec(url)[1]);
/* API normal: 3 páginas (20, 20, 17). `falhas[p]` = lista de respostas de erro a devolver antes de funcionar. */
function api(m, falhas) {
  falhas = falhas || {};
  const usadas = {};
  m.rotas = url => {
    const p = numPagina(url);
    const f = falhas[p];
    usadas[p] = (usadas[p] || 0);
    if (f && usadas[p] < f.length) return f[usadas[p]++];
    return { status: 200, corpo: { itens: itensDe(p, p === 3 ? 17 : 20), ultima: p === 3 } };
  };
}
const resultado = (m, p) => { const r = { estado: 'pendente' };
  p.then(v => { r.estado = 'ok'; r.valor = v; }, e => { r.estado = 'erro'; r.erro = e; }); return r; };
const paginas = m => m.pedidos.map(p => numPagina(p.url));

const testes = [
  { id: 'js-3-e1-t1', etapa: 1, fn: async (m, { todas }) => {
    api(m); const r = resultado(m, todas()); await m.avancar(5000);
    prova(r.estado === 'ok' && r.valor.length === 57, 'esperado 57 pessoas, veio ' + (r.valor && r.valor.length) + ' ' + r.estado);
    igual(r.valor.map(p => p.id), Array.from({ length: 57 }, (_, i) => i + 1), 'ordem das páginas');
  } },
  { id: 'js-3-e1-t2', etapa: 1, fn: async (m, { todas }) => {
    api(m); todas(); await m.avancar(5000);
    igual(paginas(m), [1, 2, 3], 'pedidos');
  } },
  { id: 'js-3-e1-t3', etapa: 1, fn: async (m, { todas }) => {
    api(m, { 2: [{ status: 503 }] }); const r = resultado(m, todas()); await m.avancar(5000);
    prova(r.estado === 'ok' && r.valor.length === 57, 'devia dar 57 pessoas');
    igual(paginas(m), [1, 2, 2, 3], 'pedidos');
  } },
  { id: 'js-3-e2-t1', etapa: 2, fn: async (m, { todas }) => {
    api(m, { 1: [{ status: 503 }, { status: 503 }, { status: 503 }, { status: 503 }] }); const r = resultado(m, todas()); await m.avancar(10000);
    prova(r.estado === 'erro' && /503/.test(r.erro.message), 'devia rejeitar com 503');
    igual(m.pedidos.length, 3, 'exatamente 3 pedidos');
  } },
  { id: 'js-3-e2-t2', etapa: 2, fn: async (m, { todas }) => {
    api(m, { 1: [{ status: 404 }] }); const r = resultado(m, todas()); await m.avancar(10000);
    prova(r.estado === 'erro' && /404/.test(r.erro.message), 'devia rejeitar com 404');
    igual(m.pedidos.length, 1, 'exatamente 1 pedido');
  } },
  { id: 'js-3-e2-t3', etapa: 2, fn: async (m, { todas }) => {
    m.rotas = () => ({ status: 200, corpo: { itens: itensDe(1, 5), ultima: true } });
    const r = resultado(m, todas()); await m.avancar(1000); igual(r.valor && r.valor.length, 5, 'lista de 5');
    m.rotas = () => ({ status: 200, corpo: { itens: [], ultima: true } });
    m.pedidos.length = 0;
    const r2 = resultado(m, todas()); await m.avancar(1000); igual(r2.valor, [], 'lista vazia');
  } },
  { id: 'js-3-e2-t4', etapa: 2, fn: async (m, { todas }) => {
    m.rotas = () => ({ status: 200, naoJson: true, corpo: 'oi' });
    const r = resultado(m, todas()); await m.avancar(10000);
    prova(r.estado === 'erro' && /resposta invalida/.test(r.erro.message), 'devia rejeitar com resposta invalida');
    igual(m.pedidos.length, 1, '1 pedido');
  } },
  { id: 'js-3-e3-t1', etapa: 3, fn: async (m, { todas }) => {
    api(m, { 1: [{ status: 503 }, { status: 503 }] }); const r = resultado(m, todas()); await m.avancar(5000);
    prova(r.estado === 'ok', 'devia dar certo na 3ª tentativa');
    igual(m.pedidos.slice(0, 3).map(p => p.em), [0, 500, 1500], 'instantes dos 3 primeiros pedidos');
  } },
  { id: 'js-3-e3-t2', etapa: 3, fn: async (m, { todas }) => {
    api(m, { 1: [{ status: 429, cabecalhos: { 'Retry-After': 2 } }] }); const r = resultado(m, todas()); await m.avancar(5000);
    prova(r.estado === 'ok', 'devia dar certo');
    prova(m.pedidos[1].em >= 2000, 'o 2º pedido devia esperar 2000 ms, veio em ' + m.pedidos[1].em);
  } },
  { id: 'js-3-e3-t3', etapa: 3, fn: async (m, { todas }) => {
    m.rotas = url => ({ status: 200, corpo: { itens: itensDe(numPagina(url), 1), ultima: false } });
    const r = resultado(m, todas()); await m.avancar(5000);
    prova(r.estado === 'erro' && /limite de paginas/.test(r.erro.message), 'devia rejeitar com limite de paginas: ' + r.estado);
    igual(m.pedidos.length, 100, '100 páginas pedidas');
  } }
];
executar(testes, ['pedir', 'todas']);
