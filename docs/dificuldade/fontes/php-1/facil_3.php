<?php
  /* Etapa 3 · Nome hostil.
     O visitante pode digitar qualquer coisa, até <script>. Tudo que vem de fora é DADO: tem de aparecer
     como texto, nunca ser entendido como HTML. Troque cada ____. */
  $nome = isset($HTTP_POST_VARS['nome']) ? trim($HTTP_POST_VARS['nome']) : '';

  /* 1) Corte em 50 caracteres ANTES de escrever na página. strlen() conta, substr(texto, início, tamanho) corta. */
  if (strlen($nome) > ____) {
    $nome = substr($nome, 0, 50);
  }
  /* 2) htmlspecialchars troca < > & " ' por códigos (&lt; &gt; ...). Diga o conjunto de caracteres da página:
        em 2000, ISO-8859-1. ENT_QUOTES faz as duas aspas também serem trocadas. */
  $seguro = ____($nome, ENT_QUOTES, 'ISO-8859-1');

  if (isset($HTTP_POST_VARS['nome'])) {
    if ($nome == '') {
      echo '<p>Escreva o seu nome.</p>';
    } else {
      echo "<h1>hello, ____</h1>";     /* escreva a versão SEGURA do nome */
    }
  }
?>
<form action="hello.php" method="post">
  <!-- O nome volta ao campo: o atributo value="..." também é lugar de ataque, por isso usa a versão segura. -->
  Nome: <input name="nome" value="<?php echo ____; ?>">
  <input type="submit" value="Enviar">
</form>
