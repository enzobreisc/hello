<?php
  /* Etapa 3 · Gravar sem injeção e paginar.
     Para gravar o que a pessoa digitou, ele entra dentro de um comando SQL. Se o texto tiver uma aspa, ele pode
     "fechar" o texto do comando e escrever outro comando por conta própria (injeção de SQL). A defesa do ano 2000:
     mysql_escape_string() põe uma barra antes de aspas e barras, e o texto vira só um VALOR.
     Troque cada ____. */
  $pagina = isset($HTTP_GET_VARS['pagina']) ? (int)$HTTP_GET_VARS['pagina'] : 1;   /* (int): "abc" vira 0 */
  if ($pagina < ____) $pagina = 1;
  $ini = ($pagina - 1) * 10;                     /* quantos recados pular */

  if (isset($HTTP_POST_VARS['nome']) && isset($HTTP_POST_VARS['recado'])) {
    $n = trim($HTTP_POST_VARS['nome']);
    $m = substr(trim($HTTP_POST_VARS['recado']), 0, ____);          /* no máximo 500 caracteres */
    if ($n == '' || $m == '') {
      echo '<p>Preencha o nome e o recado.</p>';
    } else {
      mysql_query("INSERT INTO visitas (nome, recado) VALUES ('" .
        ____($n) . "', '" . mysql_escape_string($m) . "')");
    }
  }

  /* LIMIT pula, quantos: só 10 recados por página. */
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
