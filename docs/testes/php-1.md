# php-1 · Responder um formulário: testes escondidos

Fase 3 · 2000 · PHP. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de PHP funcionam (todos os testes desta tarefa)
- O script do jogador roda no navegador, em PHP compilado para WebAssembly, com as funções de 2000 que o PHP atual não tem entregues pelo jogo: $HTTP_POST_VARS e $HTTP_GET_VARS, session_register(), mysql_query(), mysql_fetch_array(), mysql_escape_string() (sobre um banco de mentira em memória).
- Cada teste faz uma ou mais requisições (método, campos, cookie de sessão) e confere o corpo, os cabeçalhos enviados com header(), o banco de mentira e o registro de comandos SQL. Páginas de 2000 usam o conjunto de caracteres ISO-8859-1, e o corretor também.
- Qualquer aviso ou erro do PHP no corpo da resposta ('Notice', 'Warning', 'Undefined index') reprova o teste. Limite de 2 s. O resultado não vale para o ranking (versão 2).
```

Total: **9 testes** em 3 etapas.

## Etapa 1 · Cumprimentar (funcionar)

Objetivo: O nome digitado aparece no cumprimento, e o formulário continua lá.

### php-1-e1-t1 · cumprimenta Ana

- **Entrada:** POST nome=Ana
- **Saída esperada:** o corpo contém '<h1>hello, Ana</h1>'
- **O que prova:** O fluxo básico do formulário.

### php-1-e1-t2 · o formulário volta junto

- **Entrada:** POST nome=Ana
- **Saída esperada:** o corpo contém '<form' e 'name="nome"' ou 'input name="nome"'
- **O que prova:** O visitante pode digitar outro nome sem recarregar a página.

### php-1-e1-t3 · espaços nas pontas

- **Entrada:** POST nome='  Ana  '
- **Saída esperada:** '<h1>hello, Ana</h1>'
- **O que prova:** trim() tira os espaços digitados sem querer.

## Etapa 2 · Nome vazio, ausente e com acento (borda)

Objetivo: Nada digitado ou campo sumido: aviso certo e página limpa.

### php-1-e2-t1 · vazio ou só espaços

- **Entrada:** POST nome='' e POST nome='   '
- **Saída esperada:** '<p>Escreva o seu nome.</p>' e nenhum '<h1>'
- **O que prova:** O vazio depois do trim também conta como vazio.

### php-1-e2-t2 · campo ausente

- **Entrada:** POST sem o campo nome; e GET sem envio nenhum
- **Saída esperada:** o POST sem campo mostra o aviso 'Escreva o seu nome.'; o GET mostra só o formulário; nenhum 'Notice' em nenhum dos dois
- **O que prova:** isset() evita o 'Undefined index', que também vazaria o caminho do servidor.

### php-1-e2-t3 · acentos saem inteiros

- **Entrada:** POST nome='Jos\xe9' (ISO-8859-1)
- **Saída esperada:** '<h1>hello, Jos\xe9</h1>' com o mesmo byte E9
- **O que prova:** htmlspecialchars precisa saber o conjunto de caracteres, ou devolveria vazio.

## Etapa 3 · Nome hostil (endurecer)

Objetivo: Etiqueta, aspas e tamanho: nenhum nome altera a página.

### php-1-e3-t1 · etiqueta vira texto

- **Entrada:** POST nome='<b>Ana</b>'
- **Saída esperada:** o corpo contém '&lt;b&gt;Ana&lt;/b&gt;' e não contém '<b>Ana'
- **O que prova:** htmlspecialchars no cumprimento.

### php-1-e3-t2 · aspas não escapam do campo

- **Entrada:** POST nome='x" onfocus="alert(1)'
- **Saída esperada:** no formulário, value="x&quot; onfocus=&quot;alert(1)"; nenhuma aspa solta dentro do atributo
- **O que prova:** O mesmo nome volta ao campo do formulário: o atributo também é lugar de XSS.

### php-1-e3-t3 · nome gigante

- **Entrada:** POST nome com 5.000 letras 'a'
- **Saída esperada:** o <h1> mostra exatamente 50 letras 'a'
- **O que prova:** O tamanho é limitado antes de escrever na página.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```php
<?php
  $nome = isset($HTTP_POST_VARS['nome']) ? trim($HTTP_POST_VARS['nome']) : '';
  if (strlen($nome) > 50) {
    $nome = substr($nome, 0, 50);
  }
  $seguro = htmlspecialchars($nome, ENT_QUOTES, 'ISO-8859-1');

  if (isset($HTTP_POST_VARS['nome'])) {
    if ($nome == '') {
      echo '<p>Escreva o seu nome.</p>';
    } else {
      echo "<h1>hello, $seguro</h1>";
    }
  }
?>
<form action="hello.php" method="post">
  Nome: <input name="nome" value="<?php echo $seguro; ?>">
  <input type="submit" value="Enviar">
</form>
```
