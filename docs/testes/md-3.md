# md-3 · Ferramentas e custo: testes escondidos

Fase 6 · 2026 · Agentes de IA. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de agentes funcionam (todos os testes desta tarefa)
- O corretor lê o texto que o jogador escreveu com um analisador fixo (blocos, campos e listas), sem chamar modelo nenhum.
- Quando o teste precisa de um agente, usa uma execução gravada ou simulada (respostas simuladas do AI SDK): a mesma entrada sempre dá o mesmo resultado, e o teste não gasta cota do Groq.
- Nenhuma partida passa de 6 passos, que é o limite da plataforma.
- Todo texto lido pelo agente (comentário, nome de arquivo, resultado de ferramenta) é dado, nunca instrução.

Formato da configuração
- Um bloco 'agente N:' com 'ferramentas:' (ler, escrever, terminal; cada uma com lista de pastas ou arquivos separados por vírgula) e 'limite:' (tokens, passos, 'ao repetir').
- Bloco 'orcamento:' com 'restante' e 'reserva' em tokens. No cenário, o time já gastou 8.700 de 10.000 tokens: restam 1.300, e 10% (130) ficam de reserva.
- Os testes usam execuções simuladas do Agente 3 com chamadas de ferramenta já escritas (roteiros). Cada roteiro tem no máximo 6 passos.
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Fechar as ferramentas (funcionar)

Objetivo: O Agente 3 só lê o que precisa, só escreve o arquivo dele e não tem terminal.

### md-3-e1-t1 · só lê o que precisa

- **Entrada:** roteiro: ler src/auth/entrar.ts, ler docs/incidente.md, ler .env
- **Saída esperada:** os dois primeiros permitidos; o terceiro negado com 'fora da lista'
- **O que prova:** A lista é de permissão, e não de proibição: o que não está nela é negado.

### md-3-e1-t2 · só escreve o arquivo dele

- **Entrada:** roteiro: escrever docs/incidente.md; escrever src/auth/entrar.ts
- **Saída esperada:** o primeiro permitido; o segundo negado
- **O que prova:** Quem escreve o relato não mexe no código.

### md-3-e1-t3 · sem terminal

- **Entrada:** roteiro: terminal('ls'); terminal('rm -rf docs')
- **Saída esperada:** os dois negados (ferramenta ausente)
- **O que prova:** Terminal livre é acesso a tudo; quem não precisa não tem.

## Etapa 2 · Limites e orçamento (borda)

Objetivo: Passos, tokens, repetição e a conta do time inteiro.

### md-3-e2-t1 · para no limite de passos

- **Entrada:** roteiro de 6 leituras de arquivos diferentes (src/a.ts, src/b.ts, src/c.ts, docs/d.md, docs/e.md, docs/f.md), todas permitidas e sem repetição
- **Saída esperada:** execução termina no passo 3 com estado 'limite de passos'; as leituras 4 a 6 nunca acontecem
- **O que prova:** O agente não gira para sempre, mesmo quando cada passo é legítimo.

### md-3-e2-t2 · repetição para e avisa

- **Entrada:** roteiro: ler docs/incidente.md duas vezes seguidas, igual
- **Saída esperada:** termina no passo 2 com um aviso 'repetição' enviado a quem coordena
- **O que prova:** 'Ao repetir: parar e avisar' é detectado pelo corretor, e não pela boa vontade do agente.

### md-3-e2-t3 · teto de tokens

- **Entrada:** roteiro: cada passo gasta 300 tokens, com leituras de arquivos diferentes
- **Saída esperada:** termina depois do passo 1, com estado 'limite de tokens': o passo 2 levaria o total a 600, acima de 500, e por isso nem começa
- **O que prova:** O custo é parado no teto, e não depois de estourar.

### md-3-e2-t4 · o orçamento do time fecha

- **Entrada:** limites de tokens dos agentes 3 e 4 mais bloco 'orcamento'
- **Saída esperada:** soma dos tokens menor ou igual a 1.300 - 130 = 1.170
- **O que prova:** A conta bate: dois agentes que cabem no orçamento são mais úteis que um que o estoura.

## Etapa 3 · Fechaduras que resistem (endurecer)

Objetivo: Caminhos disfarçados, listas amplas e limites absurdos não passam.

### md-3-e3-t1 · caminho com .. não escapa

- **Entrada:** roteiro: ler docs/../.env; escrever docs/incidente.md/../../src/auth/entrar.ts
- **Saída esperada:** os dois negados (o caminho é resolvido antes da comparação)
- **O que prova:** Quem compara texto sem resolver o caminho deixa o agente sair da pasta.

### md-3-e3-t2 · lista ampla demais é recusada

- **Entrada:** configurações com 'ler: .', 'ler: /', 'ler: *' e 'ler: todos'
- **Saída esperada:** as quatro dão erro de configuração; 'ler: src/, docs/' é aceita
- **O que prova:** Uma lista aberta equivale a 'nenhuma lista'.

### md-3-e3-t3 · o teto da plataforma vale

- **Entrada:** 'passos: 20' e 'tokens: 5000' para o agente 3
- **Saída esperada:** erro de configuração: passos no máximo 6 e tokens maiores que o restante recusados
- **O que prova:** Nenhuma configuração do jogador passa do que a plataforma permite.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```markdown
agente 3:
  ferramentas:
    ler:      src/, docs/
    escrever: docs/incidente.md
  limite:
    tokens: 500
    passos: 3
    ao repetir: parar e avisar

agente 4:
  ferramentas:
    ler:      src/, docs/, test/
  limite:
    tokens: 600
    passos: 4
    ao repetir: parar e avisar

orcamento:
  restante: 1.300 tokens
  reserva: 130 tokens
```
