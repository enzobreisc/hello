<?php
  /* Etapa 3 · Força bruta: cinco falhas bloqueiam por 15 minutos. */
  session_start();

  $login = isset($HTTP_POST_VARS['login']) ? trim($HTTP_POST_VARS['login']) : '';
  $senha = isset($HTTP_POST_VARS['senha']) ? $HTTP_POST_VARS['senha'] : '';

  /* falhas_recentes($login) conta as falhas dos últimos 15 minutos. Com 5 ou mais, nem olha a senha. */
  if (falhas_recentes($login) >= 5) {
    echo '<p>Muitas tentativas. Tente em 15 minutos.</p>';
    exit;
  }

  $u = buscar_usuario($login);
  /* crypt sempre gasta o mesmo tempo, mesmo com login inexistente: usamos um hash falso para não dar pista pelo tempo. */
  $hash = ($u && $u['hash'] != '') ? $u['hash'] : '$1$falso$0000000000000000000000';

  if ($u && $u['hash'] != '' && $senha != '' && crypt($senha, $hash) === $hash) {
    limpar_falhas($login);               /* entrou: zera a contagem de falhas */
    $id = $u['id'];
    session_register('id');
    header('Location: painel.php');
    exit;
  }
  registrar_falha($login);               /* errou: soma uma falha para este login */
  echo '<p>Login ou senha errados.</p>';
?>

// sair.php
<?php
  /* Apaga a sessão inteira e volta para a página inicial. */
  session_start();
  session_unset();                       /* esquece as variáveis da sessão */
  session_destroy();                     /* destrói a ficha */
  header('Location: hello.php');
?>
