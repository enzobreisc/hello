<?php
  /* Etapa 1 · Entrar sem comparar senha em texto puro. */
  session_start();                       /* abre (ou continua) a sessão do visitante: a "ficha" dele no servidor */

  $login = $HTTP_POST_VARS['login'];
  $senha = $HTTP_POST_VARS['senha'];

  /* buscar_usuario devolve a ficha (id, login, hash) ou false se o login não existe. */
  $u = buscar_usuario($login);

  /* O banco guarda só o HASH (a senha "triturada" com crypt). crypt($senha, $hash) refaz a conta com o
     "sal" que está no começo do hash: se o resultado for igual ao hash guardado, a senha é a mesma. */
  if ($u && crypt($senha, $u['hash']) == $u['hash']) {
    $id = $u['id'];
    session_register('id');              /* anota na sessão QUEM entrou */
    header('Location: painel.php');      /* manda o navegador para o painel */
    exit;                                /* e para por aqui */
  }
  echo '<p>Login ou senha errados.</p>';
?>
