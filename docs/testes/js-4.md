# js-4 · Componente com estado: testes escondidos

Fase 5 · 2015 · JavaScript. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de JavaScript funcionam (todos os testes desta tarefa)
- O código do jogador roda em um Web Worker do navegador, sem acesso à página, com limite de 2 s reais.
- Os testes usam um relógio falso: setTimeout, clearTimeout e Date.now são trocados por versões que só avançam quando o teste manda ('avançar 300 ms'). Assim, esperar 5 s não demora 5 s, e o resultado é sempre o mesmo.
- fetch também é falso: o teste define, para cada URL, a sequência de respostas (status, cabeçalhos, JSON) e anota todos os pedidos e os instantes do relógio falso.
- O código é do dialeto de 2015 (ES2015: classes, arrow functions, Promise). async/await ainda não existe. O resultado não vale para o ranking (versão 2).

Ambiente de teste: um mini-DOM com document.createElement, addEventListener, removeEventListener, click() e textContent/innerHTML (textContent escapa para innerHTML).
Na etapa 3, o corretor roda a função testar(Contador) escrita pelo jogador em 4 versões: a correta (nenhuma asserção pode falhar) e três versões com defeito, os 'mutantes':
  M1: não redesenha depois de mudar o estado;
  M2: todos os contadores compartilham o mesmo objeto de estado;
  M3: altera o objeto de estado antigo em vez de criar um novo.
Cada mutante precisa fazer pelo menos uma asserção do jogador falhar. console.assert falho é capturado pelo corretor.
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Clicar e redesenhar (funcionar)

Objetivo: O contador mostra o estado, e cada clique soma um.

### js-4-e1-t1 · começa em 0

- **Entrada:** new Contador(botao)
- **Saída esperada:** textContent = 'hello, 0'
- **O que prova:** O primeiro desenho acontece no construtor.

### js-4-e1-t2 · um clique soma um

- **Entrada:** um clique
- **Saída esperada:** textContent = 'hello, 1'
- **O que prova:** O clique muda o estado e redesenha.

### js-4-e1-t3 · dois cliques

- **Entrada:** dois cliques
- **Saída esperada:** textContent = 'hello, 2'
- **O que prova:** O exemplo da tarefa original.

## Etapa 2 · Estado de verdade (borda)

Objetivo: Contadores independentes, estado antigo imutável e redesenho só quando precisa.

### js-4-e2-t1 · dois contadores não se misturam

- **Entrada:** c1 recebe 2 cliques e c2 recebe 1
- **Saída esperada:** 'hello, 2' e 'hello, 1'
- **O que prova:** Cada instância tem o seu estado.

### js-4-e2-t2 · o estado antigo não muda

- **Entrada:** guardar c.estado, clicar, comparar
- **Saída esperada:** o objeto guardado continua com n = 0; c.estado é outro objeto
- **O que prova:** Estado imutável: cada mudança cria um objeto novo.

### js-4-e2-t3 · parte desconhecida não apaga o resto

- **Entrada:** c.mudar({ x: 1 }) depois de 2 cliques
- **Saída esperada:** estado = { n: 2, x: 1 }; texto 'hello, 2'
- **O que prova:** Object.assign junta, e não substitui.

### js-4-e2-t4 · sem mudança, sem redesenho

- **Entrada:** c.mudar({ n: c.estado.n }); contar chamadas a desenhar
- **Saída esperada:** 0 chamadas novas a desenhar
- **O que prova:** Redesenhar à toa é o que as bibliotecas existem para evitar.

## Etapa 3 · Limpeza e teste de verdade (endurecer)

Objetivo: Sem ouvinte esquecido, sem HTML injetado e um teste do jogador que pega defeitos.

### js-4-e3-t1 · destruir remove o clique

- **Entrada:** c.destruir(); botao.click()
- **Saída esperada:** o texto não muda e o número de ouvintes da raiz é 0
- **O que prova:** Quem registra ouvinte tira o ouvinte.

### js-4-e3-t2 · o texto é texto

- **Entrada:** new Contador(b, { rotulo: '<b>oi</b>' })
- **Saída esperada:** textContent = '<b>oi</b>, 0'; innerHTML contém '&lt;b&gt;'
- **O que prova:** textContent nunca interpreta HTML.

### js-4-e3-t3 · o teste do jogador pega os três mutantes

- **Entrada:** testar(Contador) rodado na versão correta e nos mutantes M1 (não redesenha), M2 (estado compartilhado) e M3 (muda o estado antigo)
- **Saída esperada:** nenhuma asserção falha na correta; cada mutante falha em pelo menos uma
- **O que prova:** Um teste que não reprova nada com defeito não prova nada.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```javascript
class Contador {
  constructor(raiz, opcoes) {
    this.raiz = raiz;
    this.rotulo = (opcoes && opcoes.rotulo) || 'hello';
    this.estado = { n: 0 };
    this.aoClicar = () => this.mudar({ n: this.estado.n + 1 });
    raiz.addEventListener('click', this.aoClicar);
    this.desenhar();
  }

  mudar(parte) {
    const novo = Object.assign({}, this.estado, parte);
    const igual = Object.keys(novo).every(k => novo[k] === this.estado[k]);
    if (igual) return;
    this.estado = novo;
    this.desenhar();
  }

  desenhar() {
    this.raiz.textContent = `${this.rotulo}, ${this.estado.n}`;
  }

  destruir() {
    this.raiz.removeEventListener('click', this.aoClicar);
  }
}

function testar(Contador) {
  const novoBotao = () => document.createElement('button');
  const a = novoBotao(), b = novoBotao();
  const ca = new Contador(a), cb = new Contador(b);
  console.assert(a.textContent === 'hello, 0', 'deve começar em 0');
  a.click(); a.click();
  console.assert(a.textContent === 'hello, 2', 'dois cliques dão 2');
  console.assert(b.textContent === 'hello, 0', 'outro contador não muda');
  const antes = ca.estado;
  a.click();
  console.assert(antes.n === 2 && ca.estado !== antes, 'o estado antigo não pode mudar');
}
```
