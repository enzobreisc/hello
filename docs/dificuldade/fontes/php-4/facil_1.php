<?php
  /* Etapa 1 · Fechar a porta das aspas.
     Hoje o nome do cliente é colado dentro do comando SQL. Se alguém digitar  ' OR '1'='1  a aspa FECHA o texto do
     comando e o resto vira ordem nova (injeção de SQL): o banco devolve os pedidos de todo mundo.
     mysql_escape_string() põe uma barra antes de cada aspa; assim o texto vira só um VALOR, nunca parte do comando.
     Troque cada ____. */
  $cliente = $HTTP_POST_VARS['cliente'];

  /* O valor continua entre aspas simples; só o que vem de fora passa pela função. */
  $sql = "SELECT numero, total FROM pedidos
          WHERE cliente = '" . ____($cliente) . "'";

  $r = mysql_query($sql);
  $achou = 0;
  while ($p = mysql_fetch_array($r)) {
    $achou = ____;      /* marca que apareceu pelo menos um pedido */
    echo "Pedido $p[numero]: R$ $p[total]<br>";
  }
  if (!$achou) echo '<p>Nenhum pedido encontrado.</p>';
?>
