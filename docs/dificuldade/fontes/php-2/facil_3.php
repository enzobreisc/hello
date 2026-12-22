<?php
  /* Etapa 3 · Força bruta e sair.
     Um robô pode testar milhões de senhas. Defesa: depois de 5 falhas do mesmo login em 15 minutos, bloqueie,
     mesmo com a senha certa. O jogo fornece falhas_recentes($login), registrar_falha($login) e limpar_falhas($login).
     No fim há o sair.php. Troque cada ____. */
  session_start();

  $login = isset($HTTP_POST_VARS['login']) ? trim($HTTP_POST_VARS['login']) : '';
  $senha = isset($HTTP_POST_VARS['senha']) ? $HTTP_POST_VARS['senha'] : '';

  /* Já tem 5 falhas recentes? Nem olha a senha. */
  if (falhas_recentes($login) >= ____) {
    echo '<p>Muitas tentativas. Tente em 15 minutos.</p>';
    exit;
  }

  $u = buscar_usuario($login);
  /* Mesmo sem usuário, fazemos a conta do crypt (com um hash falso): o tempo de resposta não revela nada. */
  $hash = ($u && $u['hash'] != '') ? $u['hash'] : '$1$falso$0000000000000000000000';

  if ($u && $u['hash'] != '' && $senha != '' && crypt($senha, $hash) === $hash) {
    ____($login);                        /* entrou: apaga a contagem de falhas */
    $id = $u['id'];
    session_register('id');
    header('Location: painel.php');
    exit;
  }
  registrar_falha($login);               /* errou: conta mais uma falha */
  echo '<p>Login ou senha errados.</p>';
?>

// sair.php
<?php
  session_start();
  session_unset();                       /* esquece as variáveis da sessão */
  ____();                                /* destrói a sessão */
  header('Location: hello.php');
?>
