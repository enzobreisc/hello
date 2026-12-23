<?php
  /* Etapa 1 · Mostrar os recados sem deixar nenhum virar código.
     mysql_query('...') pergunta ao banco e devolve um "resultado"; mysql_fetch_array($r) tira UMA linha dele por vez
     (e devolve false quando acabam). Cada linha é uma "gaveta" com etiquetas: $v['nome'], $v['recado'].
     Tudo que um visitante escreveu é DADO: tem de aparecer como texto. Troque cada ____. */

  /* ORDER BY id DESC = do mais novo para o mais velho. */
  $r = mysql_query('SELECT nome, recado FROM visitas ORDER BY id ____');

  while ($v = mysql_fetch_array($r)) {
    /* htmlspecialchars troca < > & " ' por códigos que aparecem como texto. */
    $nome   = ____($v['nome'], ENT_QUOTES, 'ISO-8859-1');
    $recado = htmlspecialchars($v['____'], ENT_QUOTES, 'ISO-8859-1');
    echo "<b>$nome</b><br>$recado<hr>";
  }
?>
