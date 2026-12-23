<?php
  /* Etapa 2 · Visitante, erro e ação errada.
     Três buracos: (1) páginas privadas abertas para quem não entrou; (2) pedidos de todo mundo; (3) ação que não existe.
     Regra de ouro: o DONO dos dados é quem está na sessão ($id), nunca um campo do formulário. Troque cada ____. */
  session_start();

  function esc($t) { return htmlspecialchars($t, ENT_QUOTES, 'ISO-8859-1'); }
  function campo($v, $k) { return isset($v[$k]) ? trim($v[$k]) : ''; }
  /* exigir_login(): se não há $id na sessão, manda para o login e PARA a página. */
  function exigir_login() {
    global $id;
    if (!isset($id) || !$id) {
      header('Location: hello.php?acao=____');
      ____;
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
    /* a tabela pedidos liga cada pedido ao cliente pelo NÚMERO cliente_id. Use o da sessão. */
    $r = mysql_query("SELECT numero, total FROM pedidos WHERE cliente_id = " . (int)$____);
    $achou = 0;
    while ($p = mysql_fetch_array($r)) {
      $achou = 1;
      echo 'Pedido ' . (int)$p['numero'] . ': R$ ' . esc($p['total']) . '<br>';
    }
    if (!$achou) echo '<p>Nenhum pedido encontrado.</p>';

  } else if ($acao == 'livro') {
    $r = mysql_query('SELECT nome, recado FROM visitas ORDER BY id DESC LIMIT 10');
    while ($v = mysql_fetch_array($r)) {
      echo '<b>' . esc($v['nome']) . '</b><br>' . nl2br(esc($v['recado'])) . '<hr>';
    }

  } else {
    /* qualquer outra palavra: cabeçalho de "não achei" (404) e uma frase */
    header('HTTP/1.0 ____ Not Found');
    echo '<p>Página não encontrada.</p>';
  }
?>
