<?php
  /* Etapa 3: nome hostil. Tudo que o visitante digita é DADO: vira texto na página, nunca etiqueta. */
  $nome = isset($HTTP_POST_VARS['nome']) ? trim($HTTP_POST_VARS['nome']) : '';
  /* Corta em 50 caracteres ANTES de escrever (um nome de 5.000 letras não pode inchar a página). */
  if (strlen($nome) > 50) {
    $nome = substr($nome, 0, 50);
  }
  /* htmlspecialchars troca < > & " ' por códigos (&lt; &gt;...). O 3º argumento diz que o texto é ISO-8859-1,
     o conjunto de caracteres da página; sem ele, nomes com acento podem sumir. */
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
  <!-- O nome volta para dentro do campo: o atributo value="..." também é lugar de XSS, por isso usa $seguro. -->
  Nome: <input name="nome" value="<?php echo $seguro; ?>">
  <input type="submit" value="Enviar">
</form>
