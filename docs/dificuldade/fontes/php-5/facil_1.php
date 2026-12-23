<?php
  /* Etapa 1 · O portal funcionando.
     Um único arquivo, hello.php, escolhe a página pelo endereço: hello.php?acao=painel mostra o painel.
     $HTTP_GET_VARS['acao'] traz essa palavra; $HTTP_POST_VARS traz os campos do formulário (2000).
     Tudo que o visitante escreveu e vai para a tela passa por esc() (evita XSS). Troque cada ____. */
  session_start();                        /* liga a sessão: o "cartão de visita" da pessoa entre páginas */

  function esc($t) { return htmlspecialchars($t, ENT_QUOTES, 'ISO-8859-1'); }
  /* campo(): lê o campo SE existir (sem aviso do PHP) e corta espaços das pontas. */
  function campo($v, $k) { return ____($v[$k]) ? trim($v[$k]) : ''; }

  $acao = campo($HTTP_GET_VARS, 'acao');

  if ($acao == '') {
    /* cadastro: "hello, NOME" com o nome escapado */
    $nome = campo($HTTP_POST_VARS, 'nome');
    if ($nome != '') echo '<h1>hello, ' . ____($nome) . '</h1>';

  } else if ($acao == 'entrar') {
    $login = campo($HTTP_POST_VARS, 'login');
    $senha = campo($HTTP_POST_VARS, 'senha');
    $u = buscar_usuario($login);          /* função do jogo: devolve a linha do usuário, ou false */
    /* crypt($senha, $hash) refaz o embaralhamento da senha digitada com o "tempero" do hash guardado; se der igual, está certa */
    if ($u && $senha != '' && crypt($senha, $u['hash']) === $u['____']) {
      $id = $u['id'];
      $usuario = $u['login'];
      session_register('id');             /* a sessão passa a lembrar $id e $usuario */
      session_register('usuario');
      header('Location: hello.php?acao=painel');
      exit;
    }
    echo '<p>Login ou senha errados.</p>';

  } else if ($acao == 'painel') {
    echo '<h1>Painel</h1><p>Você entrou como ' . esc($usuario) . '.</p>';

  } else if ($acao == 'livro') {
    $r = mysql_query('SELECT nome, recado FROM visitas ORDER BY id DESC LIMIT ____');
    while ($v = mysql_fetch_array($r)) {
      echo '<b>' . esc($v['nome']) . '</b><br>' . esc($v['recado']) . '<hr>';
    }
  }
?>
