<?php
  /* Etapa 2 · Nome vazio, campo ausente e acento.
     Na PRIMEIRA visita ninguém enviou nada, então $HTTP_POST_VARS['nome'] nem existe: ler uma etiqueta que
     não existe gera um aviso (Notice/Warning). isset() pergunta "isto existe?" antes de ler. Troque cada ____. */

  /* 1) O formulário foi enviado? (a etiqueta "nome" existe na gaveta?) */
  $enviou = ____($HTTP_POST_VARS['nome']);
  /* 2) Se enviou, limpe os espaços; se não, use um texto vazio. (?: escolhe entre dois valores) */
  $nome = $enviou ? trim($HTTP_POST_VARS['nome']) : '';

  if ($enviou) {
    /* 3) Vazio depois do trim (inclusive "   ")? Peça o nome. */
    if ($nome ____ '') {
      echo '<p>Escreva o seu nome.</p>';
    } else {
      echo "<h1>hello, $nome</h1>";
    }
  }
  /* Primeira visita: nenhum if roda, e só o formulário aparece. */
?>
<form action="hello.php" method="post">
  Nome: <input name="nome">
  <input type="submit" value="Enviar">
</form>
