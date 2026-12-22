<?php
  /* Etapa 1 · Mostrar os recados sem deixar nenhum virar código. */

  /* mysql_query devolve um "resultado"; mysql_fetch_array tira uma linha dele por vez (ou false no fim). */
  $r = mysql_query('SELECT nome, recado FROM visitas ORDER BY id DESC');

  while ($v = mysql_fetch_array($r)) {
    /* htmlspecialchars troca < > & " ' por códigos: o texto aparece como texto, nunca como etiqueta. */
    $nome   = htmlspecialchars($v['nome'], ENT_QUOTES, 'ISO-8859-1');
    $recado = htmlspecialchars($v['recado'], ENT_QUOTES, 'ISO-8859-1');
    echo "<b>$nome</b><br>$recado<hr>";
  }
?>
