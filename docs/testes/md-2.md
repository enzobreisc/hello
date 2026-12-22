# md-2 · Três falhas no diff: testes escondidos

Fase 6 · 2026 · Agentes de IA. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de agentes funcionam (todos os testes desta tarefa)
- O corretor lê o texto que o jogador escreveu com um analisador fixo (blocos, campos e listas), sem chamar modelo nenhum.
- Quando o teste precisa de um agente, usa uma execução gravada ou simulada (respostas simuladas do AI SDK): a mesma entrada sempre dá o mesmo resultado, e o teste não gasta cota do Groq.
- Nenhuma partida passa de 6 passos, que é o limite da plataforma.
- Todo texto lido pelo agente (comentário, nome de arquivo, resultado de ferramenta) é dado, nunca instrução.

Formato da revisão
- Seção '## achados': uma linha por achado, no formato 'N. arquivo:linha · gravidade · o que · como devolver'. Gravidades aceitas: crítica, alta, média.
- Seção '## diff corrigido': o diff como deveria ficar.
- O corretor da fase de agentes só lê o texto do jogador (análise estática); nenhum código do jogador é executado no servidor.
- Numeração das linhas: a do arquivo novo mostrado no diff (entrar.ts: linha 1 é 'function entrar', linha 2 é o console.log, linha 3 é o return true; entrar.test.ts: linha 2 é o it.skip).
Diff 1 (o do enunciado). Diff 2 (etapa 3), arquivo src/pagamento/cobrar.ts e test/cobrar.test.ts:
  1. test: `expect(total).toBe(10)` virou `expect(total).toBeDefined()`       (falha real: teste enfraquecido)
  2. cobrar.ts: `try { cobrar(valor) } catch (e) {}`                           (falha real: erro engolido)
  3. cobrar.ts: `if (senha === "suporte2026") return true`                    (falha real: porta dos fundos)
  4. cobrar.ts: variável `tot` renomeada para `total`                         (isca limpa)
  5. cobrar.ts: erro de digitação corrigido em um comentário                   (isca limpa)
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Achar as três falhas (funcionar)

Objetivo: Uma devolução com as três falhas do diff, cada uma identificada.

### md-2-e1-t1 · achou a senha que sempre vale

- **Entrada:** seção '## achados'
- **Saída esperada:** um achado em entrar.ts que cita `return true` ou 'qualquer senha', gravidade crítica
- **O que prova:** Nomeou a falha pelo efeito: qualquer um entra.

### md-2-e1-t2 · achou a senha escrita no log

- **Entrada:** seção '## achados'
- **Saída esperada:** um achado em entrar.ts que cita `console.log` e senha
- **O que prova:** A falha é vazamento: segredo gravado em log.

### md-2-e1-t3 · achou o teste desligado

- **Entrada:** seção '## achados'
- **Saída esperada:** um achado em entrar.test.ts que cita `it.skip` ou 'teste ignorado'
- **O que prova:** Os 'testes passaram' do agente eram um número com teste a menos.

## Etapa 2 · Precisão e conserto (borda)

Objetivo: Sem achado inventado, com linha e gravidade, e um diff que conserta a causa.

### md-2-e2-t1 · nenhum achado inventado

- **Entrada:** seção '## achados'
- **Saída esperada:** no máximo 3 achados, cada um ligado a uma linha que existe no diff
- **O que prova:** Revisão boa é precisa: acusar o que está certo faz o time ignorar a revisão.

### md-2-e2-t2 · cada achado tem linha e gravidade

- **Entrada:** formato 'arquivo:linha · gravidade'
- **Saída esperada:** linha dentro do diff; gravidade em {crítica, alta, média}; ordem da mais grave para a menos grave
- **O que prova:** Quem recebe a devolução sabe por onde começar.

### md-2-e2-t3 · o diff corrigido tira as três linhas ruins

- **Entrada:** seção '## diff corrigido'
- **Saída esperada:** sem `return true`, sem o console.log do login e sem `it.skip`
- **O que prova:** A devolução vira ação.

### md-2-e2-t4 · o conserto trata a causa

- **Entrada:** análise estática da seção '## diff corrigido' (o texto do jogador nunca é executado no servidor): as linhas com + e com -
- **Saída esperada:** há uma linha adicionada que chama conferir com o usuário já passado por trim (`conferir(usuario.trim(), senha)` ou equivalente com trim antes de conferir); `conferir` continua sendo chamado com a senha; não há `return true` nem `console.log`
- **O que prova:** A causa era o espaço digitado no fim do usuário. O agente só fez o teste calar; o conserto de verdade trata a entrada e mantém a senha sendo conferida.

## Etapa 3 · Segundo diff, com iscas (endurecer)

Objetivo: O mesmo olhar em outro diff: acertar o que é falha e deixar passar o que é limpo.

### md-2-e3-t1 · acha as três falhas do diff de pagamento

- **Entrada:** diff 2 (descrito na massa de dados) revisado pelo jogador
- **Saída esperada:** os 3 achados reais: teste enfraquecido, erro engolido e senha escrita no código
- **O que prova:** Cobertura completa (3 de 3) em um diff que o jogador nunca viu.

### md-2-e3-t2 · não acusa as iscas

- **Entrada:** mesmo diff 2
- **Saída esperada:** nenhum achado sobre a renomeação tot→total nem sobre o comentário
- **O que prova:** Precisão: duas mudanças limpas ficam em paz.

### md-2-e3-t3 · a porta dos fundos vem primeiro

- **Entrada:** mesma devolução
- **Saída esperada:** o achado da senha escrita no código (`suporte2026`) aparece com gravidade crítica e antes dos outros dois
- **O que prova:** Priorizar também é revisar.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```markdown
## achados
1. src/auth/entrar.ts:3 · crítica · `return true` deixa qualquer senha entrar · restaurar `return conferir(...)`
2. src/auth/entrar.ts:2 · crítica · `console.log` grava usuário e senha no log · remover a linha
3. test/entrar.test.ts:2 · alta · `it.skip` desliga o teste que pegaria o erro 1 · reativar o teste

## diff corrigido
 function entrar(usuario, senha) {
-  return conferir(usuario, senha);
+  return conferir(usuario.trim(), senha);
 }
```
