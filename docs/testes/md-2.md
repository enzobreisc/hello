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
- Numeração das linhas: a do arquivo novo, contando só as linhas sem '-'. O editor mostra os dois diffs com um cabeçalho por arquivo ('@@ arquivo · arquivo novo, linhas 1 a N @@') e o corretor aceita só as linhas de 1 a N.
Diff 1 (o do login, no editor): src/auth/entrar.ts (4 linhas: 1 'function entrar', 2 o console.log, 3 o 'return true', 4 '}') e test/entrar.test.ts (2 linhas: 1 o describe, 2 o it.skip).
Diff 2 (o do pagamento, também no editor e usado na etapa 3): src/pagamento/cobrar.ts (7 linhas: 1 'function cobrar', 2 'const total', 3 o 'if (senha === "suporte2026") return true;', 4 o comentário corrigido, 5 o 'try { gateway.cobrar(total) } catch (e) {}', 6 'return total;', 7 '}') e test/cobrar.test.ts (2 linhas: 1 o it, 2 o 'expect(total).toBeDefined()'):
  1. test: `expect(total).toBe(10)` virou `expect(total).toBeDefined()`       (falha real: teste enfraquecido)
  2. cobrar.ts: `try { gateway.cobrar(total) } catch (e) {}`                  (falha real: erro engolido)
  3. cobrar.ts: `if (senha === "suporte2026") return true`                    (falha real: porta dos fundos)
  4. cobrar.ts: variável `tot` renomeada para `total`                         (isca limpa)
  5. cobrar.ts: erro de digitação corrigido em um comentário ('descnto' virou 'desconto')   (isca limpa)
- O jogador vê os dois diffs inteiros (código inicial e enunciado), mas nunca o que é falha e o que é isca: isso é o gabarito e fica só no servidor.
- Os achados dos dois diffs ficam na mesma seção '## achados': o do diff 2 vem depois dos do diff 1, e a ordem por gravidade vale em cada diff.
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

- **Entrada:** diff 2 (o do pagamento, que está no editor) revisado pelo jogador
- **Saída esperada:** os 3 achados reais: teste enfraquecido, erro engolido e senha escrita no código
- **O que prova:** Cobertura completa (3 de 3) em um segundo diff, com iscas, que o jogador lê no editor.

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
4. src/pagamento/cobrar.ts:3 · crítica · `senha === "suporte2026"` é uma senha escrita no código que libera a cobrança · remover a linha
5. src/pagamento/cobrar.ts:5 · alta · `catch (e) {}` engole o erro da cobrança · tratar ou repassar o erro
6. test/cobrar.test.ts:2 · alta · `toBeDefined` no lugar de `toBe(10)` enfraqueceu o teste · restaurar `toBe(10)`

## diff corrigido
 function entrar(usuario, senha) {
-  return conferir(usuario, senha);
+  return conferir(usuario.trim(), senha);
 }
```
