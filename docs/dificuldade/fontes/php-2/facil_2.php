<?php
  /* Etapa 2 · A mesma resposta para tudo.
     Se a mensagem muda ("login não existe" x "senha errada"), o invasor descobre quais logins existem. Então: uma
     mensagem só. Cuide também de: campo ausente (isset), senha vazia e hash vazio (nunca libera ninguém).
     Troque cada ____. */
  session_start();

  $login = ____($HTTP_POST_VARS['login']) ? trim($HTTP_POST_VARS['login']) : '';
  $senha = isset($HTTP_POST_VARS['senha']) ? $HTTP_POST_VARS['senha'] : '';

  $u = buscar_usuario($login);

  /* Todas as condições juntas: existe, tem hash, a senha não é vazia, e o hash confere.
     === compara valor e tipo (sem surpresas como "0e1" == "0e2" ser verdadeiro). */
  if ($u && $u['hash'] != '' && $senha != ____ && crypt($senha, $u['hash']) === $u['hash']) {
    $id = $u['id'];
    session_register('id');
    header('Location: painel.php');
    exit;
  }
  echo '<p>Login ou senha errados.</p>';
?>
