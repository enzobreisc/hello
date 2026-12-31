# php-5 · Desafio: o portal do cliente: testes escondidos

Fase 3 · 2000 · PHP · DESAFIO DE FASE (chefe). **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de PHP funcionam (todos os testes desta tarefa)
- O script do jogador roda no navegador, em PHP compilado para WebAssembly, com as funções de 2000 que o PHP atual não tem entregues pelo jogo: $HTTP_POST_VARS e $HTTP_GET_VARS, session_register(), mysql_query(), mysql_fetch_array(), mysql_escape_string() (sobre um banco de mentira em memória).
- Cada teste faz uma ou mais requisições (método, campos, cookie de sessão) e confere o corpo, os cabeçalhos enviados com header(), o banco de mentira e o registro de comandos SQL. Páginas de 2000 usam o conjunto de caracteres ISO-8859-1, e o corretor também.
- Qualquer aviso ou erro do PHP no corpo da resposta ('Notice', 'Warning', 'Undefined index') reprova o teste. Limite de 2 s. O resultado não vale para o ranking (versão 2).

Banco de mentira do portal: usuarios (id, login, hash; ana e bruno, senha 'segredo' em crypt), pedidos (numero, cliente_id, total; 101 e 105 de Ana, 102 de Bruno), visitas (id, nome, recado). Funções do jogo: buscar_usuario, falhas_recentes, registrar_falha, limpar_falhas. O portal inteiro vive em hello.php e escolhe a página por ?acao=.
Observação do enunciado do teste 5: a tabela pedidos deste portal usa cliente_id (número), e não o nome, para ligar o pedido ao cliente.
```

Total: **16 testes** em 3 etapas.

## Etapa 1 · O portal funcionando (funcionar)

Objetivo: Cadastro, login e livro de visitas funcionam, cada um como nas tarefas anteriores.

### php-5-e1-t1 · cadastro cumprimenta e escapa

- **Entrada:** POST /hello.php nome='<b>Ana</b>'
- **Saída esperada:** '<h1>hello, &lt;b&gt;Ana&lt;/b&gt;</h1>'
- **O que prova:** A tarefa 1 está dentro do portal.

### php-5-e1-t2 · login e painel

- **Entrada:** POST ?acao=entrar login=ana senha=segredo; seguir o Location; GET ?acao=painel com o cookie
- **Saída esperada:** Location para ?acao=painel; painel mostra 'Você entrou como ana.'
- **O que prova:** A tarefa 2: sessão que lembra de quem entrou.

### php-5-e1-t3 · livro mostra recados escapados

- **Entrada:** GET ?acao=livro com um recado '<script>x</script>' no banco
- **Saída esperada:** o corpo contém '&lt;script&gt;' e não contém '<script'
- **O que prova:** A tarefa 3 dentro do portal.

### php-5-e1-t4 · livro lista só os 10 mais novos

- **Entrada:** GET ?acao=livro com 12 recados no banco
- **Saída esperada:** os recados 12 a 3, nessa ordem; os 2 mais velhos não aparecem
- **O que prova:** A tarefa 3 dentro do portal: LIMIT 10 e ORDER BY id DESC.

## Etapa 2 · Visitante, erro e ação errada (borda)

Objetivo: Sem login, campos faltando e rota inexistente.

### php-5-e2-t1 · sem login vai para o login

- **Entrada:** GET ?acao=painel e GET ?acao=pedidos, sem cookie
- **Saída esperada:** ambos com Location para ?acao=entrar e sem conteúdo do painel
- **O que prova:** As páginas privadas pedem identificação.

### php-5-e2-t2 · meus pedidos mostra só os da Ana

- **Entrada:** logado como ana, GET ?acao=pedidos
- **Saída esperada:** 'Pedido 101' e 'Pedido 105'; nenhum 'Pedido 102'
- **O que prova:** O SQL usa o id da sessão.

### php-5-e2-t3 · campos ausentes não geram aviso

- **Entrada:** requisições sem nenhum campo em todas as ações
- **Saída esperada:** nenhum 'Notice', 'Warning' ou 'Undefined' no corpo
- **O que prova:** isset() em toda parte.

### php-5-e2-t4 · ação desconhecida

- **Entrada:** GET ?acao=admin
- **Saída esperada:** cabeçalho 'HTTP/1.0 404 Not Found' e '<p>Página não encontrada.</p>'
- **O que prova:** A rota final cuida do inesperado.

### php-5-e2-t5 · regras do formulário de cadastro

- **Entrada:** POST sem ação com nome vazio, só espaços, ausente, '  Ana  ', 5000 letras e 'x" onfocus="alert(1)'; GET sem envio
- **Saída esperada:** '<p>Escreva o seu nome.</p>' sem <h1> para vazio e espaços; sem aviso nem <h1> para ausente e GET; '<h1>hello, Ana</h1>'; exatamente 50 letras; aspas escapadas no campo
- **O que prova:** A tarefa 1 dentro do portal.

### php-5-e2-t6 · todo erro de login dá a mesma resposta

- **Entrada:** POST ?acao=entrar com senha errada, login inexistente, campos vazios, campos ausentes e usuário com hash vazio
- **Saída esperada:** '<p>Login ou senha errados.</p>' em todos, corpos idênticos, sem Location; depois, ?acao=painel redireciona para o login
- **O que prova:** A tarefa 2: o erro não diz se o login existe.

## Etapa 3 · Quem é dono do quê (endurecer)

Objetivo: Campos enviados não decidem identidade, e sair é sair de verdade.

### php-5-e3-t1 · o cliente do formulário é ignorado

- **Entrada:** logado como ana, POST ?acao=pedidos cliente=Bruno (e cliente_id=2)
- **Saída esperada:** só os pedidos da Ana
- **O que prova:** O navegador não escolhe de quem são os dados.

### php-5-e3-t2 · o autor do recado vem da sessão

- **Entrada:** logado como ana, POST ?acao=livro nome=Bruno recado='oi'; depois sem login, POST ?acao=livro recado='oi'
- **Saída esperada:** o recado fica gravado com nome 'ana'; sem login, a gravação é recusada com Location para ?acao=entrar e nada é gravado
- **O que prova:** Autoria falsificada e escrita anônima fechadas.

### php-5-e3-t3 · sair apaga a sessão e o charset está certo

- **Entrada:** entrar, sair, tentar GET ?acao=painel com o mesmo cookie; e conferir o Content-Type de todas as respostas
- **Saída esperada:** painel redireciona para o login; todas as respostas têm 'charset=ISO-8859-1'
- **O que prova:** Depois de sair, o cookie velho não vale mais; e a página de 2000 declara o seu conjunto de caracteres.

### php-5-e3-t4 · bloqueio depois de 5 falhas

- **Entrada:** 5 senhas erradas da ana; depois a senha certa; depois bruno entra normalmente
- **Saída esperada:** a 6ª tentativa mostra '<p>Muitas tentativas. Tente em 15 minutos.</p>', sem Location e sem sessão; o bloqueio é só do login da ana
- **O que prova:** A tarefa 2 (bloqueio) dentro do portal.

### php-5-e3-t5 · falhas de mais de 15 minutos não contam

- **Entrada:** bloqueada a ana, 16 minutos depois a senha certa entra; 4 falhas do bruno, 16 minutos, 1 falha, e a senha certa entra
- **Saída esperada:** Location para ?acao=painel nos dois casos
- **O que prova:** A janela é de 15 minutos, e não "para sempre".

### php-5-e3-t6 · recado gravado inteiro, limitado a 500

- **Entrada:** logada, POST ?acao=livro com recado cheio de aspas e '; DROP TABLE'; com 600 letras; vazio e só espaços
- **Saída esperada:** gravado exatamente como digitado e escapado na página; 600 letras viram 500; vazio não grava
- **O que prova:** A tarefa 3 (SQL e limite) dentro do portal.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```php
<?php
  session_start();
  header('Content-Type: text/html; charset=ISO-8859-1');

  function esc($t) { return htmlspecialchars($t, ENT_QUOTES, 'ISO-8859-1'); }
  function campo($v, $k) { return isset($v[$k]) ? trim($v[$k]) : ''; }
  function exigir_login() {
    global $id;
    if (!isset($id) || !$id) {
      header('Location: hello.php?acao=entrar');
      exit;
    }
  }

  $acao = campo($HTTP_GET_VARS, 'acao');

  if ($acao == '') {
    $nome = substr(campo($HTTP_POST_VARS, 'nome'), 0, 50);
    if (isset($HTTP_POST_VARS['nome'])) {
      echo $nome == '' ? '<p>Escreva o seu nome.</p>' : '<h1>hello, ' . esc($nome) . '</h1>';
    }
    echo '<form method="post"><input name="nome" value="' . esc($nome) . '"><input type="submit"></form>';

  } else if ($acao == 'entrar') {
    $login = campo($HTTP_POST_VARS, 'login');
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
      $usuario = $u['login'];
      session_register('id');
      session_register('usuario');
      header('Location: hello.php?acao=painel');
      exit;
    }
    registrar_falha($login);
    echo '<p>Login ou senha errados.</p>';

  } else if ($acao == 'painel') {
    exigir_login();
    echo '<h1>Painel</h1><p>Você entrou como ' . esc($usuario) . '.</p>';

  } else if ($acao == 'pedidos') {
    exigir_login();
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
      exigir_login();
      $m = substr(campo($HTTP_POST_VARS, 'recado'), 0, 500);
      if ($m == '') {
        echo '<p>Preencha o recado.</p>';
      } else {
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
    session_unset();
    session_destroy();
    header('Location: hello.php');
    exit;

  } else {
    header('HTTP/1.0 404 Not Found');
    echo '<p>Página não encontrada.</p>';
  }
?>
```
