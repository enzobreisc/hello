# php-2 · Login com sessão: testes escondidos

Fase 3 · 2000 · PHP. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de PHP funcionam (todos os testes desta tarefa)
- O script do jogador roda no navegador, em PHP compilado para WebAssembly, com as funções de 2000 que o PHP atual não tem entregues pelo jogo: $HTTP_POST_VARS e $HTTP_GET_VARS, session_register(), mysql_query(), mysql_fetch_array(), mysql_escape_string() (sobre um banco de mentira em memória).
- Cada teste faz uma ou mais requisições (método, campos, cookie de sessão) e confere o corpo, os cabeçalhos enviados com header(), o banco de mentira e o registro de comandos SQL. Páginas de 2000 usam o conjunto de caracteres ISO-8859-1, e o corretor também.
- Qualquer aviso ou erro do PHP no corpo da resposta ('Notice', 'Warning', 'Undefined index') reprova o teste. Limite de 2 s. O resultado não vale para o ranking (versão 2).

Funções do jogo para este teste: buscar_usuario($login) (devolve id, login e hash, ou false), falhas_recentes($login) (falhas nos últimos 15 min), registrar_falha($login), limpar_falhas($login) e um relógio falso para os testes de 15 minutos. Usuário de teste: ana, senha 'segredo', guardada só como hash crypt() ($1$...). O arquivo sair.php também pertence a esta tarefa:
<?php
  session_start();
  session_unset();
  session_destroy();
  header('Location: hello.php');
?>
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Entrar sem texto puro (funcionar)

Objetivo: Login com hash e recusa de senha errada.

### php-2-e1-t1 · login certo vai ao painel

- **Entrada:** POST login=ana senha=segredo
- **Saída esperada:** cabeçalho 'Location: painel.php'; $_SESSION['id'] (id da Ana) gravado
- **O que prova:** O fluxo de sucesso grava quem entrou.

### php-2-e1-t2 · senha errada é recusada

- **Entrada:** POST login=ana senha=errada
- **Saída esperada:** corpo '<p>Login ou senha errados.</p>' e nenhum cabeçalho Location
- **O que prova:** A recusa mostra mensagem e não entra.

### php-2-e1-t3 · usuário que só tem hash entra

- **Entrada:** o cadastro da Ana tem só o hash; POST login=ana senha=segredo
- **Saída esperada:** entra (Location: painel.php)
- **O que prova:** Comparar com a coluna de texto puro nunca daria certo: a comparação é por crypt().

## Etapa 2 · Mesma resposta para tudo (borda)

Objetivo: Login inexistente, campos vazios, ausentes e hash vazio recebem a mesma recusa.

### php-2-e2-t1 · login que não existe

- **Entrada:** POST login=zz senha=segredo
- **Saída esperada:** o mesmo corpo exato da senha errada
- **O que prova:** Mensagens diferentes ensinam o invasor quais logins existem.

### php-2-e2-t2 · campos vazios

- **Entrada:** POST login='' senha=''
- **Saída esperada:** corpo '<p>Login ou senha errados.</p>'; sem Location
- **O que prova:** Vazio com vazio não entra.

### php-2-e2-t3 · campos ausentes

- **Entrada:** POST sem login e sem senha
- **Saída esperada:** o mesmo corpo; nenhum 'Notice'
- **O que prova:** isset() em cada campo, e a página continua limpa.

### php-2-e2-t4 · hash vazio não libera

- **Entrada:** um usuário 'vazio' com hash = '' ; POST login=vazio senha=''
- **Saída esperada:** recusado
- **O que prova:** Um cadastro defeituoso não pode virar porta aberta (crypt de vazio contra vazio).

## Etapa 3 · Força bruta e sair (endurecer)

Objetivo: Cinco falhas bloqueiam, quinze minutos liberam e sair apaga a sessão.

### php-2-e3-t1 · cinco falhas bloqueiam

- **Entrada:** 5 POSTs com senha errada para ana; depois POST com a senha certa
- **Saída esperada:** o sexto responde '<p>Muitas tentativas. Tente em 15 minutos.</p>' e não entra
- **O que prova:** O bloqueio vale mesmo para a senha certa: quem tenta adivinhar não descobre quando acertou.

### php-2-e3-t2 · quinze minutos liberam

- **Entrada:** o mesmo bloqueio; relógio falso avança 16 minutos; POST com a senha certa
- **Saída esperada:** entra (Location: painel.php)
- **O que prova:** O bloqueio é temporário.

### php-2-e3-t3 · sair apaga a sessão

- **Entrada:** entrar como ana; requisição a sair.php; requisição a painel.php com o mesmo cookie
- **Saída esperada:** sair.php redireciona para hello.php; painel.php não encontra 'id' na sessão
- **O que prova:** Sem session_destroy, o cookie antigo continua valendo.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```php
<?php
  session_start();

  $login = isset($HTTP_POST_VARS['login']) ? trim($HTTP_POST_VARS['login']) : '';
  $senha = isset($HTTP_POST_VARS['senha']) ? $HTTP_POST_VARS['senha'] : '';

  if (falhas_recentes($login) >= 5) {
    echo '<p>Muitas tentativas. Tente em 15 minutos.</p>';
    exit;
  }

  $u = buscar_usuario($login);
  $hash = ($u && $u['hash'] != '') ? $u['hash'] : '$1$falso$0000000000000000000000';

  if ($u && $u['hash'] != '' && $senha != '' && crypt($senha, $hash) === $hash) {
    limpar_falhas($login);
    $id = $u['id'];
    session_register('id');
    header('Location: painel.php');
    exit;
  }
  registrar_falha($login);
  echo '<p>Login ou senha errados.</p>';
?>

// sair.php
<?php
  session_start();
  session_unset();
  session_destroy();
  header('Location: hello.php');
?>
```
