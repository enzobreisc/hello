<?php
  /* Etapa 1 · Responder um formulário.
     Quando o visitante clica em "Enviar", o navegador manda o que ele digitou. O PHP guarda isso numa
     "gaveta" chamada $HTTP_POST_VARS, com uma etiqueta para cada campo: o campo name="nome" fica em
     $HTTP_POST_VARS['nome']. Troque cada ____. */

  /* 1) Pegue o que foi digitado em "nome" e tire os espaços das pontas com trim(). */
  $nome = ____($HTTP_POST_VARS['nome']);

  /* 2) Com aspas duplas, o PHP troca $nome pelo valor da variável dentro do texto. */
  echo "<h1>hello, ____</h1>";
?>
<!-- O formulário fica DEPOIS do PHP: o visitante pode digitar outro nome sem recarregar nada. -->
<form action="hello.php" method="post">
  Nome: <input name="____">
  <input type="submit" value="Enviar">
</form>
