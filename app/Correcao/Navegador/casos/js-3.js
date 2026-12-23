/*
 * js-3 · Paginação com tentativas. A API de teste devolve páginas de 20 pessoas ({ itens, ultima }).
 */

function pessoas(de, quantas) {
  const lista = [];
  for (let i = 0; i < quantas; i++) lista.push({ id: de + i, nome: 'Pessoa ' + (de + i) });
  return lista;
}

/** Define /api/pessoas?pagina=N para cada página; `extra[n]` troca a sequência de respostas da página n. */
function api(t, tamanhos, extra) {
  extra = extra || {};
  let inicio = 1;
  tamanhos.forEach((qtd, i) => {
    const n = i + 1;
    const ok = { json: { itens: pessoas(inicio, qtd), ultima: n === tamanhos.length } };
    inicio += qtd;
    t.rede.definir(url => url === '/api/pessoas?pagina=' + n, extra[n] ? extra[n].concat([ok]) : [ok]);
  });
}

function chamarTodas(t, todas) {
  try {
    return t.rastrear(todas());
  } catch (e) {
    t.falhar('todas() devia devolver uma Promise e não lançar um erro na hora: ' + e);
  }
}

const urls = t => t.rede.pedidos.map(p => p.url);

caso('js-3-e1-t1', async t => {
  const { todas } = t.usuario('todas');
  api(t, [20, 20, 17]);
  const p = chamarTodas(t, todas);
  await t.relogio.avancar(10000);
  t.igual(p.estado, 'resolvida', 'todas() devia resolver com a lista');
  t.igual(p.valor.length, 57, 'a lista devia ter 57 pessoas');
  t.verdade(p.valor.every((x, i) => x.id === i + 1), 'as pessoas devem seguir a ordem das páginas');
});

caso('js-3-e1-t2', async t => {
  const { todas } = t.usuario('todas');
  api(t, [20, 20, 17]);
  chamarTodas(t, todas);
  await t.relogio.avancar(10000);
  t.profundo(urls(t), ['/api/pessoas?pagina=1', '/api/pessoas?pagina=2', '/api/pessoas?pagina=3'], 'os pedidos devem ser às páginas 1, 2 e 3, nessa ordem e sem pedido a mais');
});

caso('js-3-e1-t3', async t => {
  const { todas } = t.usuario('todas');
  api(t, [20, 20, 17], { 2: [{ status: 503 }] });
  const p = chamarTodas(t, todas);
  await t.relogio.avancar(10000);
  t.igual(p.estado, 'resolvida', 'um 503 isolado devia ser tentado de novo');
  t.igual(p.valor.length, 57, 'a lista devia ter 57 pessoas');
  t.profundo(urls(t).map(u => u.slice(-1)), ['1', '2', '2', '3'], 'os pedidos devem ser às páginas 1, 2, 2 e 3');
});

caso('js-3-e2-t1', async t => {
  const { todas } = t.usuario('todas');
  t.rede.definir(url => url === '/api/pessoas?pagina=1', { status: 503 });
  const p = chamarTodas(t, todas);
  await t.relogio.avancar(60000);
  t.igual(p.estado, 'rejeitada', 'com 503 sempre, todas() devia desistir e rejeitar');
  t.verdade(p.erro && String(p.erro.message).includes('503'), 'a mensagem do erro devia conter 503');
  t.igual(t.rede.pedidos.length, 3, 'devia desistir na terceira tentativa (3 pedidos)');
});

caso('js-3-e2-t2', async t => {
  const { todas } = t.usuario('todas');
  t.rede.definir(url => url === '/api/pessoas?pagina=1', { status: 404 });
  const p = chamarTodas(t, todas);
  await t.relogio.avancar(60000);
  t.igual(p.estado, 'rejeitada', 'um 404 devia rejeitar');
  t.verdade(p.erro && String(p.erro.message).includes('404'), 'a mensagem do erro devia conter 404');
  t.igual(t.rede.pedidos.length, 1, 'um 404 não muda: não devia ser repetido (1 pedido)');
});

caso('js-3-e2-t3', async t => {
  const { todas } = t.usuario('todas');
  api(t, [5]);
  const a = chamarTodas(t, todas);
  await t.relogio.avancar(10000);
  t.igual(a.estado, 'resolvida', 'com uma página só, todas() devia resolver');
  t.igual(a.valor.length, 5, 'a lista devia ter 5 pessoas');
  t.rede.definir(url => url === '/api/pessoas?pagina=1', { json: { itens: [], ultima: true } });
  const b = chamarTodas(t, todas);
  await t.relogio.avancar(10000);
  t.igual(b.estado, 'resolvida', 'com a página vazia, todas() devia resolver');
  t.profundo(b.valor, [], 'a lista devia ser vazia');
});

caso('js-3-e2-t4', async t => {
  const { todas } = t.usuario('todas');
  t.rede.definir(url => url === '/api/pessoas?pagina=1', { status: 200, corpo: 'oi' });
  const p = chamarTodas(t, todas);
  await t.relogio.avancar(60000);
  t.igual(p.estado, 'rejeitada', 'uma resposta que não é JSON devia rejeitar');
  t.verdade(p.erro && String(p.erro.message).includes('resposta invalida'), 'a mensagem devia ser "resposta invalida"');
  t.igual(t.rede.pedidos.length, 1, 'esse defeito não passa sozinho: 1 pedido só');
});

caso('js-3-e3-t1', async t => {
  const { todas } = t.usuario('todas');
  api(t, [3], { 1: [{ status: 503 }, { status: 503 }] });
  const p = chamarTodas(t, todas);
  await t.relogio.avancar(10000);
  t.igual(p.estado, 'resolvida', 'a terceira tentativa devia funcionar');
  t.profundo(t.rede.pedidos.map(x => x.em), [0, 500, 1500], 'os pedidos devem sair aos 0 ms, 500 ms e 1.500 ms (a espera dobra)');
});

caso('js-3-e3-t2', async t => {
  const { todas } = t.usuario('todas');
  api(t, [3], { 1: [{ status: 429, cabecalhos: { 'Retry-After': '2' } }] });
  const p = chamarTodas(t, todas);
  await t.relogio.avancar(10000);
  t.igual(p.estado, 'resolvida', 'depois do 429 devia tentar de novo e funcionar');
  t.igual(t.rede.pedidos.length, 2, 'devia haver 2 pedidos');
  t.verdade(t.rede.pedidos[1].em >= 2000, 'o 2º pedido devia esperar o Retry-After (2 s), mas saiu aos ' + t.rede.pedidos[1].em + ' ms');
});

caso('js-3-e3-t3', async t => {
  const { todas } = t.usuario('todas');
  t.rede.definir(url => url.startsWith('/api/pessoas'), { json: { itens: [{ id: 1, nome: 'x' }], ultima: false } });
  const p = chamarTodas(t, todas);
  await t.relogio.avancar(60000);
  t.igual(p.estado, 'rejeitada', 'uma API que nunca termina devia acabar rejeitando');
  t.verdade(p.erro && String(p.erro.message).includes('limite de paginas'), 'a mensagem devia ser "limite de paginas"');
  t.verdade(!/call stack/i.test(String(p.erro.message)), 'sem estouro de pilha');
  t.verdade(t.rede.pedidos.length <= 101, 'passou de 100 páginas sem parar');
});
