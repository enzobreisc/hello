/*
 * js-5 · Busca de ponta a ponta. API de teste: GET /api/pessoas?pagina=N&q=TERMO (20 por página) e GET /api/foto/ID.
 * Termo "ana": 3 páginas, 57 pessoas. Termo "ab": 1 página, 5 pessoas (ids 101 a 105).
 */

function gente(termo) {
  if (termo === 'ana') return Array.from({ length: 57 }, (_, i) => ({ id: i + 1, nome: 'Pessoa ' + (i + 1) }));
  if (termo === 'ab') return Array.from({ length: 5 }, (_, i) => ({ id: 101 + i, nome: 'Abel ' + (101 + i) }));
  return [];
}

/** Liga a API falsa. opcoes: paginaMs (por termo), fotoMs, fotoFalha (id), lista (substitui a gente de um termo). */
function api(t, opcoes) {
  opcoes = opcoes || {};
  t.rede.definir(/^\/api\/pessoas\?/, url => {
    const m = /pagina=(\d+)&q=([^&]*)/.exec(url);
    const pagina = Number(m[1]);
    const termo = decodeURIComponent(m[2]);
    const todos = (opcoes.gente && opcoes.gente[termo]) || gente(termo);
    const itens = todos.slice((pagina - 1) * 20, pagina * 20);
    const atraso = typeof opcoes.paginaMs === 'function' ? opcoes.paginaMs(termo, pagina) : opcoes.paginaMs || 0;
    if (opcoes.paginaErro) return { status: opcoes.paginaErro };
    return { json: { itens, ultima: pagina * 20 >= todos.length }, atrasoMs: atraso };
  });
  return t.rede.definir(/^\/api\/foto\//, url => {
    const id = Number(url.split('/').pop());
    if (opcoes.fotoFalha === id) return { status: 404 };
    return { json: { url: '/fotos/' + id + '.jpg' }, atrasoMs: opcoes.fotoMs || 0 };
  });
}

function montar(t, Busca) {
  const raiz = t.documento.createElement('input');
  const lista = t.documento.createElement('div');
  const busca = new Busca(raiz, { lista });
  return { raiz, lista, busca };
}

const paginas = t => t.rede.pedidosA('/api/pessoas');

caso('js-5-e1-t1', async t => {
  const { Busca } = t.usuario('Busca');
  api(t);
  const { raiz } = montar(t, Busca);
  raiz.digitar('a');
  await t.relogio.avancar(50);
  raiz.digitar('an');
  await t.relogio.avancar(50);
  raiz.digitar('ana');
  await t.relogio.avancar(300);
  const termos = paginas(t).map(p => /q=([^&]*)/.exec(p.url)[1]);
  t.verdade(termos.length > 0 && termos.every(x => x === 'ana'), 'só o termo "ana" devia ser buscado, mas os pedidos foram: ' + t.formatar(paginas(t).map(p => p.url)));
  t.igual(paginas(t)[0].url, '/api/pessoas?pagina=1&q=ana', 'o primeiro pedido devia ser ?pagina=1&q=ana');
});

caso('js-5-e1-t2', async t => {
  const { Busca } = t.usuario('Busca');
  api(t);
  const { raiz, busca } = montar(t, Busca);
  raiz.digitar('ana');
  await t.relogio.avancar(5000);
  t.igual(busca.estado.pessoas.length, 57, 'estado.pessoas devia ter as 57 pessoas');
  t.verdade(busca.estado.pessoas.every((p, i) => p.id === i + 1), 'as pessoas devem seguir a ordem das páginas');
  t.igual(paginas(t).length, 3, 'devia haver 3 pedidos de página');
});

caso('js-5-e1-t3', async t => {
  const { Busca } = t.usuario('Busca');
  api(t, { paginaMs: 100 });
  const { raiz, lista } = montar(t, Busca);
  raiz.digitar('ana');
  await t.relogio.avancar(350);
  t.igual(lista.textContent, 'Buscando...', 'durante a busca a lista devia mostrar "Buscando..."');
  await t.relogio.avancar(5000);
  const texto = lista.textContent;
  t.verdade(texto.includes('Pessoa 1') && texto.includes('Pessoa 57') && texto.includes(','), 'depois da busca a lista devia mostrar os nomes separados por vírgula, mas mostra: ' + texto.slice(0, 80));
});

caso('js-5-e2-t1', async t => {
  const { Busca } = t.usuario('Busca');
  api(t);
  const { raiz, lista, busca } = montar(t, Busca);
  raiz.digitar('ana');
  await t.relogio.avancar(5000);
  const antes = t.rede.pedidos.length;
  raiz.digitar('');
  await t.relogio.avancar(300);
  const vazios = t.rede.pedidos.filter(p => /q=($|&)/.test(p.url)).length;
  t.metrica('pedidosComTermoVazio', vazios);
  t.igual(t.rede.pedidos.length, antes, 'com o campo vazio não pode haver pedido novo');
  t.igual(lista.textContent, '', 'a lista devia ficar vazia');
  t.igual(busca.estado.pessoas.length, 0, 'estado.pessoas devia ficar vazio');
});

caso('js-5-e2-t2', async t => {
  const { Busca } = t.usuario('Busca');
  api(t, { paginaErro: 503 });
  const { raiz, lista, busca } = montar(t, Busca);
  raiz.digitar('ana');
  await t.relogio.avancar(60000);
  t.igual(lista.textContent, 'Não foi possível buscar agora.', 'com erro persistente a lista devia mostrar a mensagem');
  t.igual(paginas(t).length, 3, 'devia tentar 3 vezes');
  t.igual(busca.estado.carregando, false, 'estado.carregando devia voltar a false');
});

caso('js-5-e2-t3', async t => {
  const { Busca } = t.usuario('Busca');
  const fotos = api(t, { fotoMs: 100 });
  const { raiz, busca } = montar(t, Busca);
  raiz.digitar('ab');
  await t.relogio.avancar(300);
  await t.relogio.avancar(299);
  t.igual(busca.estado.carregando, true, 'aos 599 ms as fotos ainda não terminaram (2 por vez, 100 ms cada)');
  await t.relogio.avancar(1);
  t.metrica('fotosSimultaneas', fotos.maximo);
  t.igual(fotos.maximo, 2, 'no máximo 2 fotos juntas (e chega a 2)');
  t.igual(busca.estado.carregando, false, 'as 5 fotos terminam em 300 ms');
  t.igual(busca.estado.pessoas.length, 5, 'as 5 pessoas devem aparecer');
});

caso('js-5-e2-t4', async t => {
  const { Busca } = t.usuario('Busca');
  api(t, { fotoFalha: 103 });
  const { raiz, busca } = montar(t, Busca);
  raiz.digitar('ab');
  await t.relogio.avancar(5000);
  const ps = busca.estado.pessoas;
  t.igual(ps.length, 5, 'uma foto que falha não pode derrubar a lista: 5 pessoas');
  t.verdade(!ps[2].foto, 'a 3ª pessoa devia ficar sem foto');
  t.verdade(ps[0].foto && ps[4].foto, 'as outras pessoas devem ter foto');
});

caso('js-5-e3-t1', async t => {
  const { Busca } = t.usuario('Busca');
  api(t, { paginaMs: (termo, pagina) => (termo === 'ana' && pagina === 1 ? 500 : termo === 'ab' ? 50 : 0) });
  const { raiz, lista, busca } = montar(t, Busca);
  raiz.digitar('ana');
  await t.relogio.avancar(350);
  raiz.digitar('ab');
  await t.relogio.avancar(10000);
  t.igual(busca.estado.pessoas.length, 5, 'a lista final devia ter as 5 pessoas de "ab": a resposta velha de "ana" tem de ser ignorada');
  t.verdade(lista.textContent.includes('Abel') && !lista.textContent.includes('Pessoa'), 'a tela devia mostrar só as pessoas de "ab"');
});

caso('js-5-e3-t2', async t => {
  const { Busca } = t.usuario('Busca');
  api(t, { paginaMs: 200 });
  const a = montar(t, Busca);
  t.verdade(typeof a.busca.destruir === 'function', 'a Busca precisa ter o método destruir()');
  a.raiz.digitar('ana');
  await t.relogio.avancar(100);
  a.busca.destruir();
  await t.relogio.avancar(5000);
  t.igual(t.rede.pedidos.length, 0, 'destruir antes dos 300 ms: nenhum pedido pode sair');
  t.igual(a.raiz.totalDeOuvintes, 0, 'não pode sobrar ouvinte na raiz');
  t.metrica('ouvintesFinais', a.raiz.totalDeOuvintes);
  t.metrica('timersPendentesFinal', t.relogio.pendentesDoJogador);
  t.igual(t.relogio.pendentesDoJogador, 0, 'não pode sobrar timer pendente');

  const b = montar(t, Busca);
  b.raiz.digitar('ana');
  await t.relogio.avancar(300);
  const antes = b.lista.textContent;
  b.busca.destruir();
  t.metrica('ouvintesFinais', b.raiz.totalDeOuvintes);
  t.metrica('timersPendentesFinal', t.relogio.pendentesDoJogador);
  t.igual(t.relogio.pendentesDoJogador, 0, 'destruir durante a busca não pode deixar timer pendente');
  await t.relogio.avancar(5000);
  t.igual(b.lista.textContent, antes, 'depois de destruir(), a tela não pode mudar');
  t.igual(b.raiz.totalDeOuvintes, 0, 'não pode sobrar ouvinte na raiz');
  t.metrica('pedidosComTermoVazio', t.rede.pedidos.filter(p => /q=($|&)/.test(p.url)).length);
});

caso('js-5-e3-t3', async t => {
  const { Busca } = t.usuario('Busca');
  const perigoso = '<img src=x onerror=alert(1)>';
  api(t, { gente: { ab: [{ id: 1, nome: perigoso }] } });
  const { raiz, lista } = montar(t, Busca);
  raiz.digitar('ab');
  await t.relogio.avancar(5000);
  t.verdade(lista.textContent.includes(perigoso), 'o nome devia aparecer como texto literal na lista');
  t.verdade(lista.innerHTML.includes('&lt;img') && !lista.innerHTML.includes('<img'), 'o nome é dado, não HTML: use textContent');
});
