<?php
  /* Etapa 2 · Textos difíceis, quebras de linha e livro vazio. */
  $r = mysql_query('SELECT nome, recado FROM visitas ORDER BY id DESC');
  $achou = 0;                            /* vira 1 se existir ao menos um recado */

  while ($v = mysql_fetch_array($r)) {
    $achou = 1;
    $nome   = htmlspecialchars($v['nome'], ENT_QUOTES, 'ISO-8859-1');
    /* Escapa PRIMEIRO, e só depois nl2br troca as quebras de linha por <br />: se fosse o contrário,
       o <br /> seria escapado e apareceria como texto. O & escapado uma vez só vira &amp;. */
    $recado = nl2br(htmlspecialchars($v['recado'], ENT_QUOTES, 'ISO-8859-1'));
    echo "<b>$nome</b><br>$recado<hr>";
  }

  /* Nenhum recado: avise com um texto amigável. */
  if (!$achou) {
    echo '<p>Ninguém escreveu ainda.</p>';
  }
?>
