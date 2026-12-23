<?php
  /* Etapa 1 · O texto do cliente deixa de ser parte do comando e vira só um valor. */
  $cliente = $HTTP_POST_VARS['cliente'];

  /* mysql_escape_string põe uma barra antes de aspas e barras: dentro das aspas do comando, o texto não escapa. */
  $sql = "SELECT numero, total FROM pedidos
          WHERE cliente = '" . mysql_escape_string($cliente) . "'";

  $r = mysql_query($sql);
  $achou = 0;
  while ($p = mysql_fetch_array($r)) {
    $achou = 1;
    echo "Pedido $p[numero]: R$ $p[total]<br>";
  }
  if (!$achou) echo '<p>Nenhum pedido encontrado.</p>';
?>
