/*
 * js-2 · Limite de promises. Cada tarefa de teste devolve uma Promise resolvida pelo relógio falso
 * depois de N ms e anota quando começou, para medir quantas rodam juntas.
 */

function montar(t, duracoes, opcoes) {
  opcoes = opcoes || {};
  const registro = { ativas: 0, maximo: 0, inicios: [] };
  const tarefas = duracoes.map((ms, i) => () => {
    const id = i + 1;
    registro.inicios.push(id);
    registro.ativas++;
    registro.maximo = Math.max(registro.maximo, registro.ativas);
    t.metrica('tarefasSimultaneas', registro.maximo);
    return new Promise((ok, erro) => {
      t.relogio.agendar(() => {
        registro.ativas--;
        if (opcoes.falham && opcoes.falham.includes(id)) erro(opcoes.erro !== undefined ? opcoes.erro : 'falha ' + id);
        else ok(id);
      }, ms);
    });
  });
  return { tarefas, registro };
}

function chamar(t, emFila, ...args) {
  try {
    return t.rastrear(emFila(...args));
  } catch (e) {
    t.falhar('emFila devia devolver uma Promise (rejeitada, se for o caso) e não lançar um erro na hora: ' + e);
  }
}

caso('js-2-e1-t1', async t => {
  const { emFila } = t.usuario('emFila');
  const { tarefas } = montar(t, [50, 10, 30, 20, 40, 5]);
  const p = chamar(t, emFila, tarefas, 2);
  await t.relogio.avancar(1000);
  t.igual(p.estado, 'resolvida', 'a Promise de emFila devia resolver');
  t.profundo(p.valor, [1, 2, 3, 4, 5, 6], 'os resultados devem seguir a ordem das tarefas, e não a ordem de chegada');
});

caso('js-2-e1-t2', async t => {
  const { emFila } = t.usuario('emFila');
  const { tarefas, registro } = montar(t, [50, 10, 30, 20, 40, 5]);
  chamar(t, emFila, tarefas, 2);
  await t.relogio.avancar(1000);
  t.igual(registro.maximo, 2, 'o máximo de tarefas juntas devia ser exatamente 2');
});

caso('js-2-e1-t3', async t => {
  const { emFila } = t.usuario('emFila');
  const { tarefas } = montar(t, [100, 100, 100, 100, 100, 100]);
  const p = chamar(t, emFila, tarefas, 2);
  await t.relogio.avancar(299);
  t.igual(p.estado, 'pendente', 'aos 299 ms ainda faltam tarefas');
  await t.relogio.avancar(1);
  t.igual(p.estado, 'resolvida', 'seis tarefas de 100 ms, duas por vez, terminam em 300 ms: cada vaga livre pega a próxima');
});

caso('js-2-e2-t1', async t => {
  const { emFila } = t.usuario('emFila');
  const p = chamar(t, emFila, [], 3);
  await t.drenar();
  t.igual(p.estado, 'resolvida', 'sem tarefas, a Promise resolve na hora');
  t.profundo(p.valor, [], 'o resultado de uma lista vazia é []');
});

caso('js-2-e2-t2', async t => {
  const { emFila } = t.usuario('emFila');
  const { tarefas, registro } = montar(t, [100, 100, 100]);
  const p = chamar(t, emFila, tarefas, 10);
  await t.relogio.avancar(100);
  t.igual(p.estado, 'resolvida', 'com limite maior que a lista, tudo termina em 100 ms');
  t.igual(registro.maximo, 3, 'não existem mais que 3 tarefas para rodar juntas');
});

caso('js-2-e2-t3', async t => {
  const { emFila } = t.usuario('emFila');
  const { tarefas, registro } = montar(t, [100, 100, 100]);
  const p = chamar(t, emFila, tarefas, 1);
  await t.relogio.avancar(299);
  t.igual(p.estado, 'pendente', 'com limite 1, aos 299 ms ainda falta a terceira');
  await t.relogio.avancar(1);
  t.igual(p.estado, 'resolvida', 'com limite 1 as três terminam em 300 ms');
  t.igual(registro.maximo, 1, 'com limite 1 nunca há duas juntas');
  t.profundo(registro.inicios, [1, 2, 3], 'a ordem de início devia ser 1, 2, 3');
});

caso('js-2-e2-t4', async t => {
  const { emFila } = t.usuario('emFila');
  const limites = [0, -1, NaN, 1.5, '2', undefined];
  for (const limite of limites) {
    const { tarefas, registro } = montar(t, [10, 10]);
    const p = chamar(t, emFila, tarefas, limite);
    await t.drenar();
    const rotulo = typeof limite === 'string' ? '"' + limite + '"' : String(limite);
    t.igual(p.estado, 'rejeitada', 'o limite ' + rotulo + ' devia rejeitar a Promise');
    t.verdade(p.erro instanceof TypeError, 'o limite ' + rotulo + ' devia rejeitar com um TypeError');
    t.igual(registro.inicios.length, 0, 'com o limite ' + rotulo + ' nenhuma tarefa podia começar');
  }
});

caso('js-2-e3-t1', async t => {
  const { emFila } = t.usuario('emFila');
  const { tarefas, registro } = montar(t, [50, 10, 10, 10, 10, 10], { falham: [2], erro: 'ops' });
  const p = chamar(t, emFila, tarefas, 2);
  await t.relogio.avancar(1000);
  t.igual(p.estado, 'rejeitada', 'a falha da tarefa 2 devia rejeitar a Promise');
  t.igual(p.erro, 'ops', 'a rejeição devia carregar o erro da tarefa que falhou');
  t.profundo(registro.inicios, [1, 2], 'depois da falha, as tarefas 3 a 6 nunca podem começar');
});

caso('js-2-e3-t2', async t => {
  const { emFila } = t.usuario('emFila');
  const { tarefas, registro } = montar(t, [10, 10, 10, 10, 10, 10], { falham: [2, 5], erro: 'x' });
  const p = chamar(t, emFila, tarefas, 2, { continuarNoErro: true });
  await t.relogio.avancar(1000);
  t.igual(p.estado, 'resolvida', 'com continuarNoErro a Promise resolve mesmo com falhas');
  t.igual(registro.inicios.length, 6, 'as 6 tarefas devem começar');
  const r = p.valor;
  t.verdade(Array.isArray(r) && r.length === 6, 'o resultado devia ser uma lista de 6 itens');
  t.verdade(r[0] && r[0].ok === true && r[0].valor === 1, 'a posição 1 devia ser { ok: true, valor: 1 }');
  t.verdade(r[1] && r[1].ok === false && r[1].erro === 'x', 'a posição 2 devia ser { ok: false, erro } com o erro da tarefa');
  t.verdade(r[2] && r[2].ok === true && r[2].valor === 3, 'a posição 3 devia ser { ok: true, valor: 3 }');
  t.verdade(r[4] && r[4].ok === false && r[4].erro === 'x', 'a posição 5 devia ser { ok: false, erro }');
  t.verdade(r[5] && r[5].ok === true && r[5].valor === 6, 'a posição 6 devia ser { ok: true, valor: 6 }');
});

caso('js-2-e3-t3', async t => {
  const { emFila } = t.usuario('emFila');
  const ruim = chamar(t, emFila, [() => { throw new Error('antes da Promise'); }, () => Promise.resolve(2)], 2);
  await t.drenar();
  t.igual(ruim.estado, 'rejeitada', 'uma tarefa que lança erro na hora de começar devia rejeitar a Promise (e não derrubar o programa)');
  t.verdade(ruim.erro instanceof Error && ruim.erro.message === 'antes da Promise', 'a rejeição devia carregar o erro lançado pela tarefa');
  const muitas = [];
  for (let i = 0; i < 10000; i++) muitas.push(() => Promise.resolve(i));
  const grande = chamar(t, emFila, muitas, 5);
  await t.drenar();
  if (grande.estado === 'rejeitada') {
    t.falhar('10.000 tarefas imediatas deviam terminar, mas a Promise rejeitou: ' + t.formatar(grande.erro));
  }
  t.igual(grande.estado, 'resolvida', '10.000 tarefas que resolvem na hora devem terminar sem estourar a pilha');
  t.igual(grande.valor.length, 10000, 'o resultado devia ter 10.000 itens');
  t.igual(grande.valor[9999], 9999, 'o último resultado devia ser o da última tarefa');
});
