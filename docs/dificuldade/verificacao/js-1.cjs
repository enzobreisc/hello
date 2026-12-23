'use strict';
/* Testes de js-1 (espelham docs/testes/js-1.md). Uso: node js-1.js solucao.js etapa */
const { executar, prova, igual } = require('./js_vm.cjs');

function espiao() { const e = (...a) => { e.chamadas.push({ args: a, ctx: undefined }); }; e.chamadas = []; return e; }

const testes = [
  { id: 'js-1-e1-t1', etapa: 1, fn: async (m, { debounce }) => {
    const fn = espiao(); const b = debounce(fn, 300);
    b('h'); b('he'); b('hello'); await m.avancar(300);
    igual(fn.chamadas.map(c => c.args), [['hello']], 'devia chamar 1 vez com hello');
  } },
  { id: 'js-1-e1-t2', etapa: 1, fn: async (m, { debounce }) => {
    const fn = espiao(); const b = debounce(fn, 300);
    b('x'); await m.avancar(299); prova(fn.chamadas.length === 0, 'chamou antes dos 300 ms');
    await m.avancar(1); prova(fn.chamadas.length === 1, 'não chamou aos 300 ms');
  } },
  { id: 'js-1-e1-t3', etapa: 1, fn: async (m, { debounce }) => {
    const fn = espiao(); const b = debounce(fn, 300);
    b('a'); await m.avancar(200); b('b'); await m.avancar(299);
    prova(fn.chamadas.length === 0, 'chamou antes dos 500 ms');
    await m.avancar(1); prova(fn.chamadas.length === 1, 'não chamou aos 500 ms');
  } },
  { id: 'js-1-e2-t1', etapa: 2, fn: async (m, { debounce }) => {
    const obj = { x: 0 };
    obj.somar = debounce(function (a, b) { this.x = a + b; }, 100);
    obj.somar(2, 3); await m.avancar(100);
    igual(obj.x, 5, 'this/argumentos perdidos');
  } },
  { id: 'js-1-e2-t2', etapa: 2, fn: async (m, { debounce }) => {
    const fn = espiao(); const b = debounce(fn, 100);
    b(1); b(2); await m.avancar(100); await m.avancar(1000); b(3); b(4); await m.avancar(100);
    igual(fn.chamadas.map(c => c.args), [[2], [4]], 'duas rajadas');
  } },
  { id: 'js-1-e2-t3', etapa: 2, fn: async (m, { debounce }) => {
    const fn = espiao(); const b = debounce(fn, 0);
    b(1); b(2); b(3); await m.avancar(0);
    igual(fn.chamadas.map(c => c.args), [[3]], 'espera zero');
  } },
  { id: 'js-1-e3-t1', etapa: 3, fn: async (m, { debounce }) => {
    const fn = espiao(); const b = debounce(fn, 100);
    b('x'); b.cancelar(); await m.avancar(1000);
    prova(fn.chamadas.length === 0, 'cancelar não cancelou');
    prova(m.pendentes() === 0, 'sobrou timer');
  } },
  { id: 'js-1-e3-t2', etapa: 3, fn: async (m, { debounce }) => {
    const fn = espiao(); const b = debounce(fn, 100);
    b('x'); b.agora();
    igual(fn.chamadas.map(c => c.args), [['x']], 'agora() devia chamar logo');
    await m.avancar(1000);
    prova(fn.chamadas.length === 1, 'chamou de novo depois do agora()');
    b.agora(); prova(fn.chamadas.length === 1, 'agora() sem pendência não faz nada');
  } },
  { id: 'js-1-e3-t3', etapa: 3, fn: async (m, { debounce }) => {
    let n = 0; const vistos = [];
    const b = debounce(v => { vistos.push(v); if (n++ === 0) throw new Error('boom'); }, 100);
    b('a'); await m.avancar(100);
    b('b'); await m.avancar(100);
    igual(vistos, ['a', 'b'], 'a 2ª rajada devia disparar');
    b('c'); try { b.agora(); } catch (e) { /* tudo bem */ }
    b('d'); await m.avancar(100);
    prova(vistos[vistos.length - 1] === 'd', 'depois de erro, a próxima rajada devia disparar');
  } },
  { id: 'js-1-e3-t4', etapa: 3, fn: async (m, { debounce }) => {
    const fn = espiao(); const b = debounce(fn, 100);
    b(1); await m.avancar(100); b(2); b.cancelar(); b(3); b.agora(); b(4); await m.avancar(500);
    prova(m.pendentes() === 0, 'sobrou timer pendente');
  } }
];
executar(testes, ['debounce']);
