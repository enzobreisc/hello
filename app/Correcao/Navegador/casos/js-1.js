/*
 * js-1 · Debounce do zero. Casos executados no navegador, dentro do Worker, com o relógio falso.
 * Cada caso recebe `t` (o ambiente do teste); veja resources/js/executores/ambiente.ts.
 */

caso('js-1-e1-t1', async t => {
  const { debounce } = t.usuario('debounce');
  const fn = t.espiar();
  const buscar = debounce(fn, 300);
  buscar('h');
  buscar('he');
  buscar('hello');
  await t.relogio.avancar(300);
  t.igual(fn.chamadas.length, 1, 'fn devia ser chamada 1 vez, só a última');
  t.igual(fn.chamadas[0].args[0], 'hello', 'fn devia receber o argumento da última chamada');
});

caso('js-1-e1-t2', async t => {
  const { debounce } = t.usuario('debounce');
  const fn = t.espiar();
  const buscar = debounce(fn, 300);
  buscar('x');
  await t.relogio.avancar(299);
  t.igual(fn.chamadas.length, 0, 'aos 299 ms fn ainda não pode ter rodado');
  await t.relogio.avancar(1);
  t.igual(fn.chamadas.length, 1, 'aos 300 ms fn devia ter rodado');
});

caso('js-1-e1-t3', async t => {
  const { debounce } = t.usuario('debounce');
  const fn = t.espiar();
  const buscar = debounce(fn, 300);
  buscar('a');
  await t.relogio.avancar(200);
  buscar('b');
  await t.relogio.avancar(299);
  t.igual(fn.chamadas.length, 0, 'até 499 ms nada pode rodar: a segunda chamada adiou a espera');
  await t.relogio.avancar(1);
  t.igual(fn.chamadas.length, 1, 'aos 500 ms (300 depois da última chamada) fn devia rodar');
  t.igual(fn.chamadas[0].args[0], 'b', 'fn devia receber o argumento da última chamada');
});

caso('js-1-e2-t1', async t => {
  const { debounce } = t.usuario('debounce');
  const obj = { x: 0 };
  obj.somar = debounce(function (a, b) {
    this.x = a + b;
  }, 100);
  obj.somar(2, 3);
  await t.relogio.avancar(100);
  t.igual(obj.x, 5, 'fn devia rodar com this = obj e com os argumentos 2 e 3');
});

caso('js-1-e2-t2', async t => {
  const { debounce } = t.usuario('debounce');
  const fn = t.espiar();
  const buscar = debounce(fn, 200);
  buscar('a');
  buscar('b');
  await t.relogio.avancar(1000);
  buscar('c');
  buscar('d');
  await t.relogio.avancar(1000);
  t.igual(fn.chamadas.length, 2, 'duas rajadas separadas devem chamar fn duas vezes');
  t.igual(fn.chamadas[0].args[0], 'b', 'a 1ª rajada termina em "b"');
  t.igual(fn.chamadas[1].args[0], 'd', 'a 2ª rajada termina em "d"');
});

caso('js-1-e2-t3', async t => {
  const { debounce } = t.usuario('debounce');
  const fn = t.espiar();
  const buscar = debounce(fn, 0);
  buscar(1);
  buscar(2);
  buscar(3);
  await t.relogio.avancar(0);
  t.igual(fn.chamadas.length, 1, 'com espera 0, as 3 chamadas do mesmo instante viram uma só');
  t.igual(fn.chamadas[0].args[0], 3, 'fn devia receber o argumento da última chamada');
});

caso('js-1-e3-t1', async t => {
  const { debounce } = t.usuario('debounce');
  const fn = t.espiar();
  const buscar = debounce(fn, 100);
  buscar('x');
  t.verdade(typeof buscar.cancelar === 'function', 'A função devolvida por debounce precisa ter o método cancelar().');
  buscar.cancelar();
  t.igual(t.relogio.pendentesDoJogador, 0, 'depois de cancelar() não pode sobrar timer pendente');
  await t.relogio.avancar(1000);
  t.igual(fn.chamadas.length, 0, 'cancelar() devia esquecer a chamada pendente');
});

caso('js-1-e3-t2', async t => {
  const { debounce } = t.usuario('debounce');
  const fn = t.espiar();
  const buscar = debounce(fn, 100);
  buscar('x');
  t.verdade(typeof buscar.agora === 'function', 'A função devolvida por debounce precisa ter o método agora().');
  buscar.agora();
  t.igual(fn.chamadas.length, 1, 'agora() devia chamar fn na hora');
  t.igual(fn.chamadas[0].args[0], 'x', 'agora() devia usar o argumento da chamada pendente');
  await t.relogio.avancar(1000);
  t.igual(fn.chamadas.length, 1, 'depois do agora(), a chamada não pode se repetir quando o tempo passa');
});

caso('js-1-e3-t3', async t => {
  const { debounce } = t.usuario('debounce');
  let primeira = true;
  const fn = t.espiar(() => {
    if (primeira) {
      primeira = false;
      throw new Error('boom');
    }
  });
  const buscar = debounce(fn, 100);
  buscar('a');
  await t.relogio.avancar(100);
  t.igual(fn.chamadas.length, 1, 'a 1ª rajada devia chamar fn (que lança um erro)');
  buscar('b');
  await t.relogio.avancar(100);
  t.igual(fn.chamadas.length, 2, 'um erro dentro de fn não pode travar as próximas rajadas');
});

caso('js-1-e3-t4', async t => {
  const { debounce } = t.usuario('debounce');
  const conferir = (cenario) => {
    const sobra = t.relogio.pendentesDoJogador;
    t.metrica('timersPendentesFinal', sobra);
    t.igual(sobra, 0, 'sobrou timer pendente depois de ' + cenario);
  };
  const fn = t.espiar();
  const a = debounce(fn, 100);
  a('x');
  a('y');
  await t.relogio.avancar(1000);
  conferir('uma rajada que disparou');
  const b = debounce(fn, 100);
  b('x');
  b.cancelar();
  conferir('cancelar()');
  const c = debounce(fn, 100);
  c('x');
  c.agora();
  conferir('agora()');
  let falhou = false;
  const d = debounce(() => {
    if (!falhou) {
      falhou = true;
      throw new Error('boom');
    }
  }, 50);
  d('x');
  await t.relogio.avancar(1000);
  conferir('um erro em fn');
});
