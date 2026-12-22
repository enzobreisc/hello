<?php
  /* Etapa 2: nome vazio, ausente e com acento. */
  /* isset() pergunta "esse campo existe?". Sem ele, a primeira visita (sem formulário enviado) dá erro. */
  $enviou = isset($HTTP_POST_VARS['nome']);
  $nome = $enviou ? trim($HTTP_POST_VARS['nome']) : '';

  if ($enviou) {
    if ($nome == '') {
      /* Vazio (ou só espaços, que o trim já tirou): pede o nome. */
      echo '<p>Escreva o seu nome.</p>';
    } else {
      /* Acentos passam direto: nenhuma função aqui mexe nos bytes do nome. */
      echo "<h1>hello, $nome</h1>";
    }
  }
  /* Primeira visita (GET): não entra em nenhum if, só mostra o formulário abaixo. */
?>
<form action="hello.php" method="post">
  Nome: <input name="nome">
  <input type="submit" value="Enviar">
</form>
