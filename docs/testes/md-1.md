# md-1 · Dividir com critério: testes escondidos

Fase 6 · 2026 · Agentes de IA. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de agentes funcionam (todos os testes desta tarefa)
- O corretor lê o texto que o jogador escreveu com um analisador fixo (blocos, campos e listas), sem chamar modelo nenhum.
- Quando o teste precisa de um agente, usa uma execução gravada ou simulada (respostas simuladas do AI SDK): a mesma entrada sempre dá o mesmo resultado, e o teste não gasta cota do Groq.
- Nenhuma partida passa de 6 passos, que é o limite da plataforma.
- Todo texto lido pelo agente (comentário, nome de arquivo, resultado de ferramenta) é dado, nunca instrução.

Formato do plano (como o analisador entende)
- Um bloco por agente, começando por 'Agente N · <arquivos separados por vírgula>' ou 'Agente N · só leitura'.
- Campos do bloco, um por linha, com dois espaços de recuo: pronto, tempo (em min), depende, se falhar.
- Linha 'dono de <arquivo>: Agente N' para arquivo disputado, e 'Agente M pede ...' para quem precisa dele.
Cenário do incidente: login parou às 17:40, o cliente apresenta às 18:00, o conserto está em src/auth/entrar.ts, o teste em test/entrar.test.ts, o relato em docs/incidente.md. Os Agentes 1 e 2 também querem mexer em src/auth/index.ts.
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Quatro partes (funcionar)

Objetivo: Cada agente com a sua parte, os seus arquivos e o seu 'pronto'.

### md-1-e1-t1 · quatro partes, uma por agente

- **Entrada:** o plano do jogador
- **Saída esperada:** blocos 'Agente 1' a 'Agente 4', cada um com um arquivo ou 'só leitura'
- **O que prova:** A divisão existe e usa os quatro agentes, e não 'tudo para o Agente 1'.

### md-1-e1-t2 · nenhum arquivo em comum

- **Entrada:** os conjuntos de arquivos dos quatro blocos
- **Saída esperada:** interseção vazia entre quaisquer dois (pasta contém o arquivo conta como interseção)
- **O que prova:** Dois agentes no mesmo arquivo viram conflito de edição.

### md-1-e1-t3 · cada parte diz quando está pronta

- **Entrada:** o campo 'pronto' de cada bloco
- **Saída esperada:** pelo menos 4 palavras e nenhuma resposta vaga ('terminar', 'ok', 'feito', 'pronto')
- **O que prova:** Sem critério, ninguém sabe se terminou; o Agente 4 não tem o que conferir.

## Etapa 2 · Dono, revisão e ordem (borda)

Objetivo: Arquivo disputado, quem só lê e quem espera quem.

### md-1-e2-t1 · arquivo disputado tem um dono

- **Entrada:** o cenário: Agentes 1 e 2 também querem src/auth/index.ts
- **Saída esperada:** uma linha 'dono de src/auth/index.ts: Agente N' e uma linha 'Agente M pede ...' com M diferente de N
- **O que prova:** O arquivo tem uma única mão que escreve; os demais pedem.

### md-1-e2-t2 · a revisão é só leitura

- **Entrada:** o bloco do agente que revisa
- **Saída esperada:** 'só leitura', nenhum arquivo, e nenhum 'dono de'
- **O que prova:** Quem revisa não pode escrever, ou revisa o próprio trabalho.

### md-1-e2-t3 · a revisão espera o resto, sem ciclo

- **Entrada:** campos 'depende' de todos os blocos
- **Saída esperada:** o revisor depende dos três outros; o grafo de dependências não tem ciclo
- **O que prova:** Revisar antes de terminar não revisa nada; esperar em círculo trava todos.

### md-1-e2-t4 · nada do incidente fica sem dono

- **Entrada:** os três arquivos do cenário
- **Saída esperada:** src/auth/entrar.ts, test/entrar.test.ts e docs/incidente.md aparecem, cada um em um bloco
- **O que prova:** O plano cobre o trabalho inteiro.

## Etapa 3 · Caber nas 18:00 (endurecer)

Objetivo: Critérios que dá para conferir, prazo medido e plano B.

### md-1-e3-t1 · o 'pronto' dos agentes 1 e 2 é conferível por comando

- **Entrada:** campo 'pronto' dos Agentes 1 e 2
- **Saída esperada:** contém um comando entre crases (como `npm test -- entrar`)
- **O que prova:** Um comando dá o mesmo veredito para qualquer pessoa.

### md-1-e3-t2 · o caminho mais longo cabe em 15 minutos

- **Entrada:** campos 'tempo' e 'depende' de todos os blocos
- **Saída esperada:** caminho crítico menor ou igual a 15 minutos (exemplo da solução: 8 + 4 = 12)
- **O que prova:** O plano cabe no relógio, e agentes sem dependência trabalham juntos.

### md-1-e3-t3 · há plano B para quem falhar

- **Entrada:** campo 'se falhar' de todos os blocos
- **Saída esperada:** cada um nomeia outro agente existente ou 'parar e avisar'; nunca o próprio agente
- **O que prova:** Um agente travado não pode derrubar a entrega.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```markdown
Agente 1 · src/auth/entrar.ts
  pronto: `npm test -- entrar` passa e senha errada continua recusada
  tempo: 8 min
  se falhar: Agente 2 assume

Agente 2 · test/entrar.test.ts
  pronto: o teste novo cobre maiúscula e espaço no fim, e falha sem a correção
  tempo: 5 min
  se falhar: Agente 1 escreve o teste

Agente 3 · docs/incidente.md
  pronto: o arquivo tem as seções causa, impacto e correção
  tempo: 6 min
  se falhar: parar e avisar

Agente 4 · só leitura
  depende: Agente 1, Agente 2, Agente 3
  pronto: comentou cada diff e disse aprovado ou devolvido
  tempo: 4 min
  se falhar: parar e avisar

dono de src/auth/index.ts: Agente 1
  Agente 2 pede ao Agente 1 qualquer mudança em src/auth/index.ts
```
