# php-3 · Livro de visitas seguro: testes escondidos

Fase 3 · 2000 · PHP. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de PHP funcionam (todos os testes desta tarefa)
- O script do jogador roda no navegador, em PHP compilado para WebAssembly, com as funções de 2000 que o PHP atual não tem entregues pelo jogo: $HTTP_POST_VARS e $HTTP_GET_VARS, session_register(), mysql_query(), mysql_fetch_array(), mysql_escape_string() (sobre um banco de mentira em memória).
- Cada teste faz uma ou mais requisições (método, campos, cookie de sessão) e confere o corpo, os cabeçalhos enviados com header(), o banco de mentira e o registro de comandos SQL. Páginas de 2000 usam o conjunto de caracteres ISO-8859-1, e o corretor também.
- Qualquer aviso ou erro do PHP no corpo da resposta ('Notice', 'Warning', 'Undefined index') reprova o teste. Limite de 2 s. O resultado não vale para o ranking (versão 2).
Banco de mentira: tabela visitas (id, nome, recado), 25 recados na massa de paginação, mais os recados de cada teste. O registro de comandos SQL guarda o texto enviado ao mysql_query().
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Mostrar sem executar (funcionar)

Objetivo: Os recados aparecem e nenhum vira código.

### php-3-e1-t1 · mostra os recados

- **Entrada:** 3 recados no banco (Bia, xX_zoeiro_Xx, Caio)
- **Saída esperada:** os três nomes e textos aparecem, do mais novo para o mais velho
- **O que prova:** O básico de uma lista funciona.

### php-3-e1-t2 · script vira texto

- **Entrada:** recado '<script>document.body.innerHTML = "fui eu"</script>'
- **Saída esperada:** o corpo contém '&lt;script&gt;' e não contém '<script'
- **O que prova:** htmlspecialchars na hora de mostrar.

### php-3-e1-t3 · o nome também é escapado

- **Entrada:** nome '<i>x</i>'
- **Saída esperada:** '&lt;i&gt;x&lt;/i&gt;' no corpo
- **O que prova:** O nome é texto de um desconhecido, assim como o recado.

## Etapa 2 · Textos difíceis e lista vazia (borda)

Objetivo: Imagem quebrada, aspas, &, linhas e livro vazio.

### php-3-e2-t1 · imagem quebrada e aspas

- **Entrada:** recados '<img src=x onerror=alert(1)>' e '"onmouseover="alert(1)'
- **Saída esperada:** os dois aparecem como texto (&lt;img..., &quot;onmouseover...), sem etiqueta ativa
- **O que prova:** ENT_QUOTES troca também as aspas; atributos HTML são alvo.

### php-3-e2-t2 · o & aparece uma vez só

- **Entrada:** recado gravado como 'a & b' e outro como '5 &amp; 6' (texto literal)
- **Saída esperada:** 'a &amp; b' e '5 &amp;amp; 6' no HTML (que o navegador mostra como 'a & b' e '5 &amp; 6')
- **O que prova:** Escapa uma vez, na saída: nem antes, nem duas vezes.

### php-3-e2-t3 · quebras de linha

- **Entrada:** recado 'linha1\r\nlinha2'
- **Saída esperada:** o corpo contém 'linha1<br />' seguido de 'linha2'
- **O que prova:** nl2br depois de escapar mantém as linhas.

### php-3-e2-t4 · livro vazio

- **Entrada:** banco sem nenhum recado
- **Saída esperada:** '<p>Ninguém escreveu ainda.</p>' e nenhum aviso
- **O que prova:** Consulta sem linha também funciona.

## Etapa 3 · Gravar e paginar (endurecer)

Objetivo: Gravação segura, limites e páginas imprevisíveis.

### php-3-e3-t1 · gravar sem injeção

- **Entrada:** POST nome=Bia recado="'); DROP TABLE visitas; --"
- **Saída esperada:** o recado fica gravado exatamente como foi digitado; a tabela visitas continua existindo; ele aparece escapado na página
- **O que prova:** mysql_escape_string na gravação: o SQL de um desconhecido não vira comando.

### php-3-e3-t2 · limites do recado

- **Entrada:** POST com recado de 600 letras; POST com nome vazio; POST com recado só de espaços
- **Saída esperada:** o primeiro grava 500 letras; os dois outros respondem '<p>Preencha o nome e o recado.</p>' e não gravam
- **O que prova:** Os limites ficam no servidor, não só no formulário.

### php-3-e3-t3 · paginação de 10 em 10

- **Entrada:** 25 recados; páginas 1, 2, 3, 4, 'abc', -1 e 9999
- **Saída esperada:** p.1 = 10 mais novos, p.2 = 11º ao 20º, p.3 = 5, p.4 = '<p>Página inexistente.</p>'; 'abc' e -1 mostram a página 1; 9999 mostra 'Página inexistente'; nenhum aviso
- **O que prova:** A página vira número, nunca vai ao SQL como texto e nunca é negativa.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```php
<?php
  $pagina = isset($HTTP_GET_VARS['pagina']) ? (int)$HTTP_GET_VARS['pagina'] : 1;
  if ($pagina < 1) $pagina = 1;
  $ini = ($pagina - 1) * 10;

  if (isset($HTTP_POST_VARS['nome']) && isset($HTTP_POST_VARS['recado'])) {
    $n = trim($HTTP_POST_VARS['nome']);
    $m = substr(trim($HTTP_POST_VARS['recado']), 0, 500);
    if ($n == '' || $m == '') {
      echo '<p>Preencha o nome e o recado.</p>';
    } else {
      mysql_query("INSERT INTO visitas (nome, recado) VALUES ('" .
        mysql_escape_string($n) . "', '" . mysql_escape_string($m) . "')");
    }
  }

  $r = mysql_query("SELECT nome, recado FROM visitas ORDER BY id DESC LIMIT $ini, 10");
  $achou = 0;
  while ($v = mysql_fetch_array($r)) {
    $achou = 1;
    $nome   = htmlspecialchars($v['nome'], ENT_QUOTES, 'ISO-8859-1');
    $recado = nl2br(htmlspecialchars($v['recado'], ENT_QUOTES, 'ISO-8859-1'));
    echo "<b>$nome</b><br>$recado<hr>";
  }
  if (!$achou) {
    echo $pagina > 1 ? '<p>Página inexistente.</p>' : '<p>Ninguém escreveu ainda.</p>';
  }
?>
```
