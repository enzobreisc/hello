<?php
  /* Etapa 3 · Cada campo na sua regra.
     Nem tudo se resolve com mysql_escape_string:
       - número: (int) converte, e  '101 OR 1=1'  vira 101 (o resto do texto some);
       - nome de coluna (ORDER BY): não dá para "escapar"; só aceitamos o que está numa LISTA PERMITIDA;
       - erro do banco: nada de mostrar o SQL ao visitante (isso ensina o invasor).
     Troque cada ____. */
  $cliente = isset($HTTP_POST_VARS['cliente']) ? trim($HTTP_POST_VARS['cliente']) : '';
  if ($cliente == '') {
    echo '<p>Informe o cliente.</p>';
    exit;
  }

  /* Lista permitida: a chave é o que o visitante pede; o valor é o que vai de verdade para o SQL. */
  $ordens = array('numero' => 'numero', 'total' => 'total');
  $ordem = 'numero';                                   /* padrão */
  if (isset($HTTP_POST_VARS['ordem']) && isset($ordens[____])) {
    $ordem = $ordens[$HTTP_POST_VARS['ordem']];
  }

  $sql = "SELECT numero, total FROM pedidos
          WHERE cliente = '" . mysql_escape_string($cliente) . "'";
  if (isset($HTTP_POST_VARS['numero']) && $HTTP_POST_VARS['numero'] != '') {
    $sql .= ' AND numero = ' . (____)$HTTP_POST_VARS['numero'];
  }
  $sql .= " ORDER BY ____";

  /* mysql_query devolve false quando o banco falha. */
  $r = mysql_query($sql);
  if (!$r) {
    echo '<p>____</p>';       /* mensagem genérica, sem SQL */
    exit;
  }
  $achou = 0;
  while ($p = mysql_fetch_array($r)) {
    $achou = 1;
    echo 'Pedido ' . (int)$p['numero'] . ': R$ ' . htmlspecialchars($p['total'], ENT_QUOTES, 'ISO-8859-1') . '<br>';
  }
  if (!$achou) echo '<p>Nenhum pedido encontrado.</p>';
?>
