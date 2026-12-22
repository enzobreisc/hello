<?php
  /* Etapa 1: cumprimentar. $HTTP_POST_VARS é a "gaveta" com o que o formulário enviou. */
  /* Pega o campo "nome" e tira os espaços das pontas com trim(). */
  $nome = trim($HTTP_POST_VARS['nome']);
  /* Aspas duplas deixam o PHP trocar $nome pelo conteúdo da variável. */
  echo "<h1>hello, $nome</h1>";
?>
<!-- O formulário vem depois do PHP, para o visitante poder digitar outro nome. -->
<form action="hello.php" method="post">
  Nome: <input name="nome">
  <input type="submit" value="Enviar">
</form>
