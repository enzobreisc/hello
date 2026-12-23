<?php
  /* Etapa 2 · Textos difíceis, quebras de linha e livro vazio.
     nl2br() troca cada quebra de linha por <br /> (o HTML ignora quebras comuns). A ordem importa: primeiro
     escapa, depois nl2br. Se fosse ao contrário, o <br /> seria escapado e apareceria como texto. Troque cada ____. */
  $r = mysql_query('SELECT nome, recado FROM visitas ORDER BY id DESC');
  $achou = 0;                                    /* vira 1 se aparecer ao menos um recado */

  while ($v = mysql_fetch_array($r)) {
    $achou = ____;
    $nome   = htmlspecialchars($v['nome'], ENT_QUOTES, 'ISO-8859-1');
    $recado = ____(htmlspecialchars($v['recado'], ENT_QUOTES, 'ISO-8859-1'));
    echo "<b>$nome</b><br>$recado<hr>";
  }

  if (!$achou) {
    echo '<p>____</p>';                          /* a frase exata: Ninguém escreveu ainda. */
  }
?>
