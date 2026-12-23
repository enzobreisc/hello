<?php
  /* Etapa 3 · Quem é dono do quê, e sair de verdade. É o portal inteiro. */
  session_start();
  /* A página de 2000 diz em que alfabeto está escrita: sem isso, "Você" vira lixo. */
  header('Content-Type: text/html; charset=ISO-8859-1');

  /* esc: tudo que veio de fora e vai para a tela passa por aqui (evita XSS). */
  function esc($t) { return htmlspecialchars($t, ENT_QUOTES, 'ISO-8859-1'); }
  /* campo: lê um campo SE existir (sem aviso) e corta os espaços das pontas. */
  function campo($v, $k) { return isset($v[$k]) ? trim($v[$k]) : ''; }
  /* exigir_login: quem não entrou é mandado para a tela de login, e a página para ali. */
  function exigir_login() {
    global $id;
    if (!isset($id) || !$id) {
      header('Location: hello.php?acao=entrar');
      exit;
    }
  }

  $acao = campo($HTTP_GET_VARS, 'acao');

  if ($acao == '') {
    /* cadastro: nome com no máximo 50 letras, sempre escapado */
    $nome = substr(campo($HTTP_POST_VARS, 'nome'), 0, 50);
    if (isset($HTTP_POST_VARS['nome'])) {
      echo $nome == '' ? '<p>Escreva o seu nome.</p>' : '<h1>hello, ' . esc($nome) . '</h1>';
    }
    echo '<form method="post"><input name="nome" value="' . esc($nome) . '"><input type="submit"></form>';

  } else if ($acao == 'entrar') {
    $login = campo($HTTP_POST_VARS, 'login');
    $senha = isset($HTTP_POST_VARS['senha']) ? $HTTP_POST_VARS['senha'] : '';
    /* depois de 5 falhas em 15 minutos, nem confere a senha */
    if (falhas_recentes($login) >= 5) {
      echo '<p>Muitas tentativas. Tente em 15 minutos.</p>';
      exit;
    }
    $u = buscar_usuario($login);
    /* hash falso: se o login não existe, a conta de crypt é feita do mesmo jeito (mesmo tempo, mesma resposta) */
    $hash = ($u && $u['hash'] != '') ? $u['hash'] : '$1$falso$0000000000000000000000';
    if ($u && $u['hash'] != '' && $senha != '' && crypt($senha, $hash) === $hash) {
      limpar_falhas($login);
      $id = $u['id'];
      $usuario = $u['login'];
      session_register('id');          /* a sessão lembra quem entrou */
      session_register('usuario');
      header('Location: hello.php?acao=painel');
      exit;
    }
    registrar_falha($login);
    echo '<p>Login ou senha errados.</p>';   /* a mesma frase para qualquer erro */

  } else if ($acao == 'painel') {
    exigir_login();
    echo '<h1>Painel</h1><p>Você entrou como ' . esc($usuario) . '.</p>';

  } else if ($acao == 'pedidos') {
    exigir_login();
    /* O dono dos pedidos é o $id da SESSÃO, nunca um campo do formulário. (int) garante que é número. */
    $r = @mysql_query("SELECT numero, total FROM pedidos WHERE cliente_id = " . (int)$id);
    if (!$r) { echo '<p>Não foi possível buscar agora.</p>'; exit; }
    $achou = 0;
    while ($p = mysql_fetch_array($r)) {
      $achou = 1;
      echo 'Pedido ' . (int)$p['numero'] . ': R$ ' . esc($p['total']) . '<br>';
    }
    if (!$achou) echo '<p>Nenhum pedido encontrado.</p>';

  } else if ($acao == 'livro') {
    if (isset($HTTP_POST_VARS['recado'])) {
      exigir_login();                   /* escrever exige login */
      $m = substr(campo($HTTP_POST_VARS, 'recado'), 0, 500);
      if ($m == '') {
        echo '<p>Preencha o recado.</p>';
      } else {
        /* o autor é $usuario (da sessão); o campo 'nome' do formulário é ignorado */
        mysql_query("INSERT INTO visitas (nome, recado) VALUES ('" .
          mysql_escape_string($usuario) . "', '" . mysql_escape_string($m) . "')");
      }
    }
    $r = mysql_query('SELECT nome, recado FROM visitas ORDER BY id DESC LIMIT 10');
    $achou = 0;
    while ($v = mysql_fetch_array($r)) {
      $achou = 1;
      echo '<b>' . esc($v['nome']) . '</b><br>' . nl2br(esc($v['recado'])) . '<hr>';
    }
    if (!$achou) echo '<p>Ninguém escreveu ainda.</p>';

  } else if ($acao == 'sair') {
    session_unset();                    /* esquece as variáveis da sessão */
    session_destroy();                  /* apaga a sessão: o cookie velho não vale mais */
    header('Location: hello.php');
    exit;

  } else {
    header('HTTP/1.0 404 Not Found');
    echo '<p>Página não encontrada.</p>';
  }
?>
