<?php
  /* Etapa 1 · Entrar sem guardar a senha em texto puro.
     No banco fica só o HASH: um embaralhado da senha que não dá para "desembaralhar". Para conferir, faz-se a
     mesma conta com a senha que a pessoa digitou e compara-se o resultado. A função crypt($senha, $hash) faz isso:
     o começo do hash (o "sal") diz como embaralhar. Troque cada ____. */
  session_start();                       /* abre a sessão: a "ficha" do visitante no servidor */

  $login = $HTTP_POST_VARS['login'];
  $senha = $HTTP_POST_VARS['senha'];

  $u = buscar_usuario($login);           /* a ficha (id, login, hash), ou false se o login não existe */

  /* Se o usuário existe E o embaralhado da senha digitada é igual ao hash guardado: entrou. */
  if ($u && ____($senha, $u['hash']) == $u['hash']) {
    $id = $u['id'];
    session_register('____');            /* anota na sessão o NOME da variável que guarda quem entrou */
    header('Location: painel.php');      /* header com Location manda o navegador para outra página */
    exit;                                /* e a página para aqui */
  }
  echo '<p>Login ou senha errados.</p>';
?>
