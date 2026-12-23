<?php
  /* Etapa 2 · Nomes de verdade e entradas faltando. */

  /* Campo ausente ou vazio: avisa e NEM CONSULTA o banco. */
  $cliente = isset($HTTP_POST_VARS['cliente']) ? trim($HTTP_POST_VARS['cliente']) : '';
  if ($cliente == '') {
    echo '<p>Informe o cliente.</p>';
    exit;
  }

  /* D'Ávila (apóstrofo) e nomes com barra invertida funcionam porque mysql_escape_string trata os dois:
     ' vira \' e \ vira \\ (a barra do fim não "come" a aspa de fechamento). */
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
