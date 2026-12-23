<?php
  /* Etapa 3 · Quem é dono do quê, e sair de verdade.
     Falta: (1) gravar recado só para quem entrou, com o AUTOR vindo da sessão (o campo 'nome' do formulário pode mentir);
     (2) a ação 'sair', que apaga a sessão; (3) declarar o alfabeto da página (charset ISO-8859-1). Troque cada ____. */
  session_start();
  header('Content-Type: text/html; charset=____');

  function esc($t) { return htmlspecialchars($t, ENT_QUOTES, 'ISO-8859-1'); }
  function campo($v, $k) { return isset($v[$k]) ? trim($v[$k]) : ''; }
  function exigir_login() {
    global $id;
    if (!isset($id) || !$id) {
      header('Location: hello.php?acao=entrar');
      exit;
    }
  }

  $acao = campo($HTTP_GET_VARS, 'acao');

  if ($acao == '') {
    $nome = campo($HTTP_POST_VARS, 'nome');
    if ($nome != '') echo '<h1>hello, ' . esc($nome) . '</h1>';

  } else if ($acao == 'entrar') {
    $login = campo($HTTP_POST_VARS, 'login');
    $senha = campo($HTTP_POST_VARS, 'senha');
    $u = buscar_usuario($login);
    if ($u && $senha != '' && crypt($senha, $u['hash']) === $u['hash']) {
      $id = $u['id'];
      $usuario = $u['login'];
      session_register('id');
      session_register('usuario');
      header('Location: hello.php?acao=painel');
      exit;
    }
    echo '<p>Login ou senha errados.</p>';

  } else if ($acao == 'painel') {
    exigir_login();
    echo '<h1>Painel</h1><p>Você entrou como ' . esc($usuario) . '.</p>';

  } else if ($acao == 'pedidos') {
    exigir_login();
    $r = mysql_query("SELECT numero, total FROM pedidos WHERE cliente_id = " . (int)$id);
    $achou = 0;
    while ($p = mysql_fetch_array($r)) {
      $achou = 1;
      echo 'Pedido ' . (int)$p['numero'] . ': R$ ' . esc($p['total']) . '<br>';
    }
    if (!$achou) echo '<p>Nenhum pedido encontrado.</p>';

  } else if ($acao == 'livro') {
    if (isset($HTTP_POST_VARS['recado'])) {
      ____();                                    /* só quem entrou grava */
      $m = substr(campo($HTTP_POST_VARS, 'recado'), 0, 500);
      if ($m != '') {
        /* o autor é o usuário da SESSÃO; valores de texto entram com mysql_escape_string */
        mysql_query("INSERT INTO visitas (nome, recado) VALUES ('" .
          mysql_escape_string($____) . "', '" . mysql_escape_string($m) . "')");
      }
    }
    $r = mysql_query('SELECT nome, recado FROM visitas ORDER BY id DESC LIMIT 10');
    while ($v = mysql_fetch_array($r)) {
      echo '<b>' . esc($v['nome']) . '</b><br>' . nl2br(esc($v['recado'])) . '<hr>';
    }

  } else if ($acao == 'sair') {
    session_unset();                              /* esquece as variáveis */
    ____();                                       /* apaga a sessão no servidor */
    header('Location: hello.php');
    exit;

  } else {
    header('HTTP/1.0 404 Not Found');
    echo '<p>Página não encontrada.</p>';
  }
?>
