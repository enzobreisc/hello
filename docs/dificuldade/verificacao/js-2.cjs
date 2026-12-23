'use strict';
/* Testes de js-2 (espelham docs/testes/js-2.md). */
const { executar, prova, igual } = require('./js_vm.cjs');

/* tarefa(m, rotulo, ms, opcoes): devolve uma função que, ao ser chamada, anota o início e termina depois de ms (relógio falso). */
function criar(m) {
  const reg = { inicios: [], fins: [], ativas: 0, max: 0 };
  reg.tarefa = (valor, ms, falha) => () => {
    reg.inicios.push(valor); reg.ativas++; reg.max = Math.max(reg.max, reg.ativas);
    return new Promise((ok, erro) => m.setTimeout(() => {
      reg.ativas--; reg.fins.push(valor);
      if (falha) erro(falha); else ok(valor);
    }, ms));
  };
  return reg;
}
const resultado = (m, p) => { const r = { fim: null, valor: undefined, erro: undefined, estado: 'pendente' };
  p.then(v => { r.estado = 'ok'; r.valor = v; r.fim = m.agora; }, e => { r.estado = 'erro'; r.erro = e; r.fim = m.agora; }); return r; };

const testes = [
  { id: 'js-2-e1-t1', etapa: 1, fn: async (m, { emFila }) => {
    const r = criar(m); const ds = [50, 10, 30, 20, 40, 5];
    const res = resultado(m, emFila(ds.map((d, i) => r.tarefa(i + 1, d)), 2));
    await m.avancar(500);
    igual(res.valor, [1, 2, 3, 4, 5, 6], 'ordem dos resultados');
  } },
  { id: 'js-2-e1-t2', etapa: 1, fn: async (m, { emFila }) => {
    const r = criar(m); const ds = [50, 10, 30, 20, 40, 5];
    emFila(ds.map((d, i) => r.tarefa(i + 1, d)), 2); await m.avancar(500);
    igual(r.max, 2, 'máximo de tarefas juntas');
  } },
  { id: 'js-2-e1-t3', etapa: 1, fn: async (m, { emFila }) => {
    const r = criar(m); const res = resultado(m, emFila([1, 2, 3, 4, 5, 6].map(i => r.tarefa(i, 100)), 2));
    await m.avancar(1000); igual(res.fim, 300, 'tempo total');
  } },
  { id: 'js-2-e2-t1', etapa: 2, fn: async (m, { emFila }) => {
    const res = resultado(m, emFila([], 3)); await m.avancar(0);
    igual(res.valor, [], 'lista vazia'); igual(res.fim, 0, 'sem esperar o relógio');
  } },
  { id: 'js-2-e2-t2', etapa: 2, fn: async (m, { emFila }) => {
    const r = criar(m); const res = resultado(m, emFila([1, 2, 3].map(i => r.tarefa(i, 100)), 10));
    await m.avancar(500); igual(res.fim, 100, 'tempo'); igual(r.max, 3, 'máximo');
  } },
  { id: 'js-2-e2-t3', etapa: 2, fn: async (m, { emFila }) => {
    const r = criar(m); const res = resultado(m, emFila([1, 2, 3].map(i => r.tarefa(i, 100)), 1));
    await m.avancar(500); igual(res.fim, 300, 'tempo'); igual(r.max, 1, 'máximo'); igual(r.inicios, [1, 2, 3], 'ordem de início');
  } },
  { id: 'js-2-e2-t4', etapa: 2, fn: async (m, { emFila }) => {
    const r = criar(m);
    for (const lim of [0, -1, NaN, 1.5, '2', undefined]) {
      const res = resultado(m, emFila([r.tarefa(1, 10)], lim)); await m.avancar(0);
      prova(res.estado === 'erro' && res.erro && res.erro.name === 'TypeError', 'limite ' + String(lim) + ' devia rejeitar com TypeError');
    }
    prova(r.inicios.length === 0, 'nenhuma tarefa devia começar');
  } },
  { id: 'js-2-e3-t1', etapa: 3, fn: async (m, { emFila }) => {
    const r = criar(m);
    const ts = [r.tarefa(1, 50), r.tarefa(2, 10, new Error('ops')), r.tarefa(3, 10), r.tarefa(4, 10), r.tarefa(5, 10), r.tarefa(6, 10)];
    const res = resultado(m, emFila(ts, 2)); await m.avancar(500);
    prova(res.estado === 'erro' && res.erro.message === 'ops', 'devia rejeitar com ops');
    igual(r.inicios, [1, 2], 'as tarefas 3 a 6 não deviam começar');
  } },
  { id: 'js-2-e3-t2', etapa: 3, fn: async (m, { emFila }) => {
    const r = criar(m);
    const ts = [1, 2, 3, 4, 5, 6].map(i => r.tarefa(i, 10 * i, (i === 2 || i === 5) ? new Error('e' + i) : undefined));
    const res = resultado(m, emFila(ts, 2, { continuarNoErro: true })); await m.avancar(1000);
    prova(res.estado === 'ok' && res.valor.length === 6, 'devia resolver com 6 resultados');
    igual(res.valor.map(x => x.ok), [true, false, true, true, false, true], 'ok/falha por posição');
    igual(res.valor[0].valor, 1, 'valor'); igual(res.valor[1].erro.message, 'e2', 'erro');
    igual(r.inicios.length, 6, 'as 6 tarefas devem começar');
  } },
  { id: 'js-2-e3-t3', etapa: 3, fn: async (m, { emFila }) => {
    const res = resultado(m, emFila([() => { throw new Error('na largada'); }, () => Promise.resolve(2)], 1));
    await m.avancar(0);
    prova(res.estado === 'erro' && res.erro.message === 'na largada', 'exceção na largada devia virar rejeição');
    const mil = []; for (let i = 0; i < 10000; i++) mil.push(() => Promise.resolve(i));
    const res2 = resultado(m, emFila(mil, 5)); await m.avancar(0);
    prova(res2.estado === 'ok' && res2.valor.length === 10000 && res2.valor[9999] === 9999, 'as 10.000 devem terminar: ' + res2.estado + ' ' + (res2.erro && res2.erro.message));
  } }
];
executar(testes, ['emFila']);
