'use strict';
/* Testes de js-4 (espelham docs/testes/js-4.md). */
const { executar, prova, igual } = require('./js_vm.cjs');

/* Defeitos (mutantes) para o testar() do jogador: M1 não redesenha, M2 estado compartilhado, M3 muda o estado antigo. */
const classe = (extra) => `(function () {
  ${extra.antes || ''}
  class Contador {
    constructor(raiz, opcoes) {
      this.raiz = raiz; this.rotulo = (opcoes && opcoes.rotulo) || 'hello';
      this.estado = ${extra.estadoInicial || '{ n: 0 }'};
      raiz.addEventListener('click', () => this.mudar({ n: this.estado.n + 1 }));
      this.desenhar();
    }
    mudar(parte) { ${extra.mudar} }
    desenhar() { this.raiz.textContent = this.rotulo + ', ' + this.estado.n; }
  }
  return Contador;
})()`;
const M1 = classe({ mudar: 'this.estado = Object.assign({}, this.estado, parte);' });
const M2 = classe({ antes: 'const COMPARTILHADO = { n: 0 };', estadoInicial: 'COMPARTILHADO', mudar: 'Object.assign(COMPARTILHADO, parte); this.desenhar();' });
const M3 = classe({ mudar: 'this.estado.n = parte.n; this.desenhar();' });

const testes = [
  { id: 'js-4-e1-t1', etapa: 1, fn: async (m, { Contador }) => { const b = m.elemento(); new Contador(b); igual(b.textContent, 'hello, 0', 'texto inicial'); } },
  { id: 'js-4-e1-t2', etapa: 1, fn: async (m, { Contador }) => { const b = m.elemento(); new Contador(b); b.click(); igual(b.textContent, 'hello, 1', 'um clique'); } },
  { id: 'js-4-e1-t3', etapa: 1, fn: async (m, { Contador }) => { const b = m.elemento(); new Contador(b); b.click(); b.click(); igual(b.textContent, 'hello, 2', 'dois cliques'); } },
  { id: 'js-4-e2-t1', etapa: 2, fn: async (m, { Contador }) => {
    const b1 = m.elemento(), b2 = m.elemento(); new Contador(b1); new Contador(b2);
    b1.click(); b1.click(); b2.click(); igual([b1.textContent, b2.textContent], ['hello, 2', 'hello, 1'], 'contadores separados'); } },
  { id: 'js-4-e2-t2', etapa: 2, fn: async (m, { Contador }) => {
    const b = m.elemento(); const c = new Contador(b); const antes = c.estado; b.click();
    prova(antes.n === 0 && c.estado !== antes, 'o objeto de estado devia ser outro, e o antigo continuar com n = 0'); } },
  { id: 'js-4-e2-t3', etapa: 2, fn: async (m, { Contador }) => {
    const b = m.elemento(); const c = new Contador(b); b.click(); b.click(); c.mudar({ x: 1 });
    igual(c.estado, { n: 2, x: 1 }, 'estado'); igual(b.textContent, 'hello, 2', 'texto'); } },
  { id: 'js-4-e2-t4', etapa: 2, fn: async (m, { Contador }) => {
    const b = m.elemento(); const c = new Contador(b); const antes = b.desenhos; c.mudar({ n: c.estado.n });
    igual(b.desenhos, antes, 'não devia redesenhar sem mudança'); } },
  { id: 'js-4-e3-t1', etapa: 3, fn: async (m, { Contador }) => {
    const b = m.elemento(); const c = new Contador(b); c.destruir(); b.click();
    igual(b.textContent, 'hello, 0', 'o texto não devia mudar'); igual(b.numOuvintes(), 0, 'ouvintes'); } },
  { id: 'js-4-e3-t2', etapa: 3, fn: async (m, { Contador }) => {
    const b = m.elemento(); new Contador(b, { rotulo: '<b>oi</b>' });
    igual(b.textContent, '<b>oi</b>, 0', 'texto'); prova(b.innerHTML.indexOf('&lt;b&gt;') >= 0, 'innerHTML devia ter &lt;b&gt;'); } },
  { id: 'js-4-e3-t3', etapa: 3, fn: async (m, { Contador, testar }) => {
    prova(typeof testar === 'function', 'falta a função testar');
    m.falhasAssert.length = 0; testar(Contador);
    igual(m.falhasAssert, [], 'o testar() não pode falhar na classe correta');
    [[M1, 'M1 (não redesenha)'], [M2, 'M2 (estado compartilhado)'], [M3, 'M3 (muda o estado antigo)']].forEach(([codigo, nome]) => {
      m.falhasAssert.length = 0;
      testar(m.rodar(codigo));
      prova(m.falhasAssert.length > 0, 'o testar() devia falhar no mutante ' + nome);
    });
  } }
];
executar(testes, ['Contador', 'testar']);
