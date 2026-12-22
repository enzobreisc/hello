<?php
  /* Etapa 3 · Gravar sem injeção e paginar de 10 em 10. */

  /* 'pagina' pode vir como lixo ("abc"), negativo ou enorme. (int) vira número: "abc" vira 0, e abaixo de 1 vira 1. */
  $pagina = isset($HTTP_GET_VARS['pagina']) ? (int)$HTTP_GET_VARS['pagina'] : 1;
  if ($pagina < 1) $pagina = 1;
  $ini = ($pagina - 1) * 10;             /* quantos recados pular: página 3 pula 20 */

  /* Chegou um recado novo por POST? */
  if (isset($HTTP_POST_VARS['nome']) && isset($HTTP_POST_VARS['recado'])) {
    $n = trim($HTTP_POST_VARS['nome']);
    $m = substr(trim($HTTP_POST_VARS['recado']), 0, 500);       /* no máximo 500 caracteres */
    if ($n == '' || $m == '') {
      echo '<p>Preencha o nome e o recado.</p>';
    } else {
      /* mysql_escape_string põe uma barra antes de aspas e barras: o texto vira só um VALOR dentro das aspas,
         e nunca consegue fechá-las para escrever um comando novo. */
      mysql_query("INSERT INTO visitas (nome, recado) VALUES ('" .
        mysql_escape_string($n) . "', '" . mysql_escape_string($m) . "')");
    }
  }

  /* LIMIT pula,quantos: só 10 recados por página. $ini é um número calculado por nós (seguro). */
  $r = mysql_query("SELECT nome, recado FROM visitas ORDER BY id DESC LIMIT $ini, 10");
  $achou = 0;
  while ($v = mysql_fetch_array($r)) {
    $achou = 1;
    $nome   = htmlspecialchars($v['nome'], ENT_QUOTES, 'ISO-8859-1');
    $recado = nl2br(htmlspecialchars($v['recado'], ENT_QUOTES, 'ISO-8859-1'));
    echo "<b>$nome</b><br>$recado<hr>";
  }
  if (!$achou) {
    echo $pagina > 1 ? '<p>Página inexistente.</p>' : '<p>Ninguém escreveu ainda.</p>';
  }
?>
