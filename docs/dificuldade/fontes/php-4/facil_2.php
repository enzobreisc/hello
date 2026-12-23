<?php
  /* Etapa 2 · Nomes de verdade e entradas faltando.
     A função da etapa 1 já cuida de D'Ávila (' vira \') e de uma barra no fim do nome. O que falta é o campo que
     nem chegou: sem 'cliente' (ou vazio) a página só avisa e NEM CHAMA o banco.
     isset($x) diz se o campo existe; trim() corta espaços das pontas; exit encerra a página. Troque cada ____. */
  $cliente = isset($HTTP_POST_VARS['cliente']) ? ____($HTTP_POST_VARS['cliente']) : '';
  if ($cliente == '') {
    echo '<p>Informe o cliente.</p>';
    ____;     /* para aqui: nada de SQL */
  }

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
