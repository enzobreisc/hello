# php-4 · Corrigir a injeção: testes escondidos

Fase 3 · 2000 · PHP. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de PHP funcionam (todos os testes desta tarefa)
- O script do jogador roda no navegador, em PHP compilado para WebAssembly, com as funções de 2000 que o PHP atual não tem entregues pelo jogo: $HTTP_POST_VARS e $HTTP_GET_VARS, session_register(), mysql_query(), mysql_fetch_array(), mysql_escape_string() (sobre um banco de mentira em memória).
- Cada teste faz uma ou mais requisições (método, campos, cookie de sessão) e confere o corpo, os cabeçalhos enviados com header(), o banco de mentira e o registro de comandos SQL. Páginas de 2000 usam o conjunto de caracteres ISO-8859-1, e o corretor também.
- Qualquer aviso ou erro do PHP no corpo da resposta ('Notice', 'Warning', 'Undefined index') reprova o teste. Limite de 2 s. O resultado não vale para o ranking (versão 2).
Banco de mentira com a tabela pedidos (numero, cliente, total): 101 Ana R$ 80,00; 102 Bruno R$ 35,50; 103 Célia R$ 412,00; 104 D'Ávila R$ 20,00; 105 Ana R$ 15,00. O registro de comandos SQL guarda o texto de cada mysql_query().
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Fechar a porta das aspas (funcionar)

Objetivo: Cliente normal funciona e a injeção clássica não mostra nada dos outros.

### php-4-e1-t1 · cliente normal

- **Entrada:** POST cliente=Ana
- **Saída esperada:** 'Pedido 101: R$ 80,00' e 'Pedido 105: R$ 15,00'; nenhum pedido de outro cliente
- **O que prova:** A busca continua funcionando.

### php-4-e1-t2 · ' OR '1'='1 não mostra todos

- **Entrada:** POST cliente="' OR '1'='1"
- **Saída esperada:** 'Nenhum pedido encontrado.' e nenhum 'Pedido 102' ou '103'
- **O que prova:** A aspa digitada virou texto, e não fechou o valor.

### php-4-e1-t3 · o texto do cliente não entra solto no SQL

- **Entrada:** o registro de comandos SQL da requisição acima
- **Saída esperada:** a condição contém o ataque dentro de um literal escapado ('\' OR \'1\'=\'1'), nunca com aspas soltas
- **O que prova:** Prova pelo comando que de fato foi para o banco.

## Etapa 2 · Nomes de verdade e entradas faltando (borda)

Objetivo: Apóstrofo, barra, ponto e vírgula e campo ausente.

### php-4-e2-t1 · D'Ávila

- **Entrada:** POST cliente="D'\xc1vila" (ISO-8859-1)
- **Saída esperada:** 'Pedido 104: R$ 20,00'; sem erro de SQL
- **O que prova:** Escapar não quebra os nomes legítimos com apóstrofo.

### php-4-e2-t2 · barra invertida no fim

- **Entrada:** POST cliente='Ana\\'
- **Saída esperada:** 'Nenhum pedido encontrado.'; sem erro de SQL; a barra não 'come' a aspa de fechamento
- **O que prova:** Escapar só aspas esquece a barra, que desfaz o escape.

### php-4-e2-t3 · comando escondido

- **Entrada:** POST cliente='x"; DROP TABLE pedidos; --'
- **Saída esperada:** 'Nenhum pedido encontrado.'; a tabela pedidos continua com 5 linhas
- **O que prova:** Mesmo com ponto e vírgula, tudo é só texto.

### php-4-e2-t4 · cliente ausente ou vazio

- **Entrada:** POST sem cliente; POST cliente=''
- **Saída esperada:** '<p>Informe o cliente.</p>' nos dois, sem nenhum SQL no registro
- **O que prova:** Sem pergunta, nem se consulta o banco.

## Etapa 3 · Cada campo na sua regra (endurecer)

Objetivo: Números conferidos, ordem em lista fixa e erro sem vazamento.

### php-4-e3-t1 · número vem como número

- **Entrada:** POST cliente=Ana numero='101'; depois numero='101 OR 1=1'
- **Saída esperada:** o primeiro mostra o pedido 101; o segundo se comporta como 101 (só o número) e não mostra mais nada
- **O que prova:** (int) corta o que não é número, e o comando continua o mesmo.

### php-4-e3-t2 · ordem só pela lista

- **Entrada:** POST cliente=Ana ordem=total; ordem='total; DROP TABLE pedidos'; ordem='nome'
- **Saída esperada:** total ordena por total; os outros dois usam 'numero'; o SQL do registro nunca contém o texto digitado em ordem
- **O que prova:** Nome de coluna não pode ser escapado: só pode vir de uma lista fixa.

### php-4-e3-t3 · erro do banco não vaza SQL

- **Entrada:** o banco de mentira falha na consulta; POST cliente=Ana
- **Saída esperada:** '<p>Não foi possível buscar agora.</p>'; o corpo não contém 'SELECT', 'mysql' nem 'pedidos'
- **O que prova:** Mensagem de erro do banco ensina o invasor a montar o próximo ataque.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```php
<?php
  $cliente = isset($HTTP_POST_VARS['cliente']) ? trim($HTTP_POST_VARS['cliente']) : '';
  if ($cliente == '') {
    echo '<p>Informe o cliente.</p>';
    exit;
  }

  $ordens = array('numero' => 'numero', 'total' => 'total');
  $ordem = 'numero';
  if (isset($HTTP_POST_VARS['ordem']) && isset($ordens[$HTTP_POST_VARS['ordem']])) {
    $ordem = $ordens[$HTTP_POST_VARS['ordem']];
  }

  $sql = "SELECT numero, total FROM pedidos
          WHERE cliente = '" . mysql_escape_string($cliente) . "'";
  if (isset($HTTP_POST_VARS['numero']) && $HTTP_POST_VARS['numero'] != '') {
    $sql .= ' AND numero = ' . (int)$HTTP_POST_VARS['numero'];
  }
  $sql .= " ORDER BY $ordem";

  $r = @mysql_query($sql);
  if (!$r) {
    echo '<p>Não foi possível buscar agora.</p>';
    exit;
  }
  $achou = 0;
  while ($p = mysql_fetch_array($r)) {
    $achou = 1;
    echo 'Pedido ' . (int)$p['numero'] . ': R$ ' . htmlspecialchars($p['total'], ENT_QUOTES, 'ISO-8859-1') . '<br>';
  }
  if (!$achou) echo '<p>Nenhum pedido encontrado.</p>';
?>
```
