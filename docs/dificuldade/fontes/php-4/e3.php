<?php
  /* Etapa 3 · Cada campo na sua regra: número vira número, ordem vem de uma lista, erro não vaza SQL. */
  $cliente = isset($HTTP_POST_VARS['cliente']) ? trim($HTTP_POST_VARS['cliente']) : '';
  if ($cliente == '') {
    echo '<p>Informe o cliente.</p>';
    exit;
  }

  /* LISTA PERMITIDA: só estas duas palavras entram em ORDER BY. Qualquer outra coisa cai em 'numero'.
     (Não dá para "escapar" um nome de coluna: a única defesa é só aceitar o que está na lista.) */
  $ordens = array('numero' => 'numero', 'total' => 'total');
  $ordem = 'numero';
  if (isset($HTTP_POST_VARS['ordem']) && isset($ordens[$HTTP_POST_VARS['ordem']])) {
    $ordem = $ordens[$HTTP_POST_VARS['ordem']];
  }

  $sql = "SELECT numero, total FROM pedidos
          WHERE cliente = '" . mysql_escape_string($cliente) . "'";
  /* (int) vira número: '101 OR 1=1' vira 101, e o resto do texto é jogado fora. */
  if (isset($HTTP_POST_VARS['numero']) && $HTTP_POST_VARS['numero'] != '') {
    $sql .= ' AND numero = ' . (int)$HTTP_POST_VARS['numero'];
  }
  $sql .= " ORDER BY $ordem";

  /* O @ silencia o aviso do PHP; a gente trata a falha nós mesmos, com uma mensagem que não conta nada ao invasor. */
  $r = @mysql_query($sql);
  if (!$r) {
    echo '<p>Não foi possível buscar agora.</p>';
    exit;
  }
  $achou = 0;
  while ($p = mysql_fetch_array($r)) {
    $achou = 1;
    echo 'Pedido ' . (int)$p['numero'] . ': R$ ' . htmlspecialchars($p['total'], ENT_QUOTES, 'ISO-8859-1') . '<br>';
  }
  if (!$achou) echo '<p>Nenhum pedido encontrado.</p>';
?>
