<?php
  /* Etapa 2 · Mesma resposta para tudo: login inexistente, campos vazios ou ausentes, hash vazio. */
  session_start();

  /* isset() antes de ler: campo ausente vira texto vazio, sem aviso do PHP. */
  $login = isset($HTTP_POST_VARS['login']) ? trim($HTTP_POST_VARS['login']) : '';
  $senha = isset($HTTP_POST_VARS['senha']) ? $HTTP_POST_VARS['senha'] : '';

  $u = buscar_usuario($login);

  /* Só entra se: o usuário existe, tem hash (hash vazio nunca libera ninguém), a senha não é vazia e o hash confere.
     === compara valor E tipo, sem as surpresas de ==. */
  if ($u && $u['hash'] != '' && $senha != '' && crypt($senha, $u['hash']) === $u['hash']) {
    $id = $u['id'];
    session_register('id');
    header('Location: painel.php');
    exit;
  }
  /* A mesma mensagem para QUALQUER falha: assim ninguém descobre quais logins existem. */
  echo '<p>Login ou senha errados.</p>';
?>
