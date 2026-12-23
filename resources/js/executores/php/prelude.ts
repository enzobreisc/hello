/**
 * O "PHP de 2000" do jogo: PHP 8.3 em WebAssembly mais um prelúdio escrito aqui, que devolve as funções que o PHP
 * atual perdeu ($HTTP_POST_VARS, session_register, mysql_*) sobre um SQLite em memória (ponte `vrzno_eval`).
 * O código do jogador roda com eval() no escopo global, com as funções "de sistema" que precisamos ver (header,
 * session_*, crypt, htmlspecialchars) trocadas por versões que registram o uso, e as perigosas bloqueadas.
 */
export const PRELUDIO_PHP = String.raw`
error_reporting(E_ALL);
ini_set('display_errors', '0');
ini_set('html_errors', '0');
ini_set('memory_limit', $__MEM);

$__E = json_decode(base64_decode($__ENTRADA), true);
$__dec = function ($m) { $o = array(); foreach ($m as $k => $v) { $o[base64_decode($k)] = base64_decode($v); } return $o; };
$_GET = $HTTP_GET_VARS = $__dec($__E['get']);
$_POST = $HTTP_POST_VARS = $__dec($__E['post']);
$_COOKIE = $HTTP_COOKIE_VARS = $__dec($__E['cookies']);
$_REQUEST = array_merge($_GET, $_POST);
$_SERVER = $HTTP_SERVER_VARS = array('REQUEST_METHOD' => $__E['metodo'], 'REMOTE_ADDR' => '127.0.0.1', 'SCRIPT_NAME' => '/hello.php', 'PHP_SELF' => '/hello.php', 'REQUEST_URI' => '/hello.php', 'HTTP_HOST' => 'localhost');

$__cab = array();
$__avisos = array();
$__sqlLog = array();
$__cont = array('crypt' => 0, 'htmlspecialchars' => 0, 'sql' => 0, 'sqlSelect' => 0, 'contentType' => 0);
$__sessaoAtiva = false;
$__sessaoRegistradas = array();
$__sessaoDestruida = false;
$__sessaoDados = $__E['sessao'];
$__mysqlErro = '';
$__mysqlErrno = 0;
$__mysqlUltimo = array('afetadas' => 0, 'id' => 0);
$__codigoHttp = 200;

function __h_erro($no, $msg, $arq = '', $linha = 0) {
  global $__avisos;
  if (!(error_reporting() & $no)) return true;
  $tipos = array(E_WARNING => 'Warning', E_USER_WARNING => 'Warning', E_NOTICE => 'Notice', E_USER_NOTICE => 'Notice', E_DEPRECATED => 'Deprecated', E_USER_DEPRECATED => 'Deprecated');
  $__avisos[] = (isset($tipos[$no]) ? $tipos[$no] : 'Error') . ': ' . $msg . ' na linha ' . $linha;
  return true;
}

// ---------- funções de sistema vigiadas ----------
function __h_header($s, $trocar = true, $codigo = 0) {
  global $__cab, $__codigoHttp, $__avisos, $__cont;
  if (ob_get_length() > 0) {
    $__avisos[] = 'Warning: Cannot modify header information - headers already sent by (output started at hello.php)';
    return;
  }
  if (preg_match('/^HTTP\/\d\.\d\s+(\d{3})/i', $s, $m)) { $__codigoHttp = (int)$m[1]; $__cab[] = $s; return; }
  if (stripos($s, 'Content-Type:') === 0) $__cont['contentType']++;
  if ($codigo > 0) $__codigoHttp = (int)$codigo;
  if (stripos($s, 'Location:') === 0 && $__codigoHttp == 200) $__codigoHttp = 302;
  if ($trocar) {
    $nome = strtolower(trim(substr($s, 0, (int)strpos($s . ':', ':'))));
    foreach ($__cab as $i => $c) { if (strtolower(trim(substr($c, 0, (int)strpos($c . ':', ':')))) === $nome) unset($__cab[$i]); }
  }
  $__cab[] = $s;
}
function __h_http_response_code($c = 0) { global $__codigoHttp; if ($c) $__codigoHttp = (int)$c; return $__codigoHttp; }
function __h_setcookie($n, $v = '', $e = 0) { global $__cab; $__cab[] = 'Set-Cookie: ' . $n . '=' . urlencode($v); return true; }
function __h_crypt($s, $sal = '') { global $__cont; $__cont['crypt']++; return crypt($s, $sal); }
function __h_htmlspecialchars($s, $f = 11, $cs = null, $d = true) { global $__cont; $__cont['htmlspecialchars']++; return $cs === null ? htmlspecialchars($s, $f) : htmlspecialchars($s, $f, $cs, $d); }
function __h_session_start() {
  global $__sessaoAtiva, $__sessaoDados, $__sessaoRegistradas, $__avisos;
  if ($__sessaoAtiva) return true;
  if (ob_get_length() > 0) { $__avisos[] = 'Warning: session_start(): Session cannot be started after headers have already been sent'; return false; }
  $__sessaoAtiva = true;
  $GLOBALS['_SESSION'] = array();
  $GLOBALS['HTTP_SESSION_VARS'] = &$GLOBALS['_SESSION'];
  foreach ($__sessaoDados as $k => $v) {
    $val = unserialize(base64_decode($v));
    $_SESSION[$k] = $val;
    $GLOBALS[$k] = $val;
    $__sessaoRegistradas[$k] = true;
  }
  return true;
}
function __h_session_unset() {
  global $__sessaoRegistradas;
  foreach ($__sessaoRegistradas as $k => $_) { unset($GLOBALS[$k]); }
  $__sessaoRegistradas = array();
  $_SESSION = array();
  return true;
}
function __h_session_destroy() { global $__sessaoDestruida; $__sessaoDestruida = true; $_SESSION = array(); return true; }
function __h_session_id($i = '') { return 'hello' . 'sessao'; }
function session_register() {
  global $__sessaoRegistradas;
  foreach (func_get_args() as $n) { if (is_array($n)) { foreach ($n as $x) $__sessaoRegistradas[$x] = true; } else $__sessaoRegistradas[$n] = true; }
  return true;
}
function session_is_registered($n) { global $__sessaoRegistradas; return isset($__sessaoRegistradas[$n]); }
function __h_bloqueada($nome) { throw new Error('Call to undefined function ' . $nome . '()'); }

// ---------- banco (SQLite em memória, do lado do JavaScript) ----------
function __h_sql($sql, $interno = false) {
  $j = vrzno_eval('globalThis.__helloSql(' . json_encode(base64_encode($sql)) . ',' . ($interno ? '1' : '0') . ')');
  $r = json_decode($j, true);
  if (!is_array($r)) return array('ok' => false, 'erro' => 'Lost connection to MySQL server during query');
  return $r;
}
class __HResultado { public $linhas = array(); public $cols = array(); public $pos = 0; }
function mysql_connect() { return true; }
function mysql_select_db() { return true; }
function mysql_close() { return true; }
function mysql_query($sql, $link = null) {
  global $__sqlLog, $__cont, $__mysqlErro, $__mysqlErrno, $__mysqlUltimo;
  $__sqlLog[] = $sql;
  $__cont['sql']++;
  if (preg_match('/^\s*select/i', $sql)) $__cont['sqlSelect']++;
  $r = __h_sql($sql);
  if (!$r['ok']) { $__mysqlErro = $r['erro']; $__mysqlErrno = 1064; return false; }
  $__mysqlErro = ''; $__mysqlErrno = 0;
  $__mysqlUltimo = array('afetadas' => $r['afetadas'], 'id' => $r['id']);
  $res = new __HResultado();
  $res->cols = $r['cols'];
  foreach ($r['rows'] as $linha) { $l = array(); foreach ($linha as $v) { $l[] = $v === null ? null : base64_decode($v); } $res->linhas[] = $l; }
  return $r['cols'] ? $res : true;
}
function mysql_fetch_array($res, $tipo = 3) {
  if (!($res instanceof __HResultado) || $res->pos >= count($res->linhas)) return false;
  $l = $res->linhas[$res->pos++];
  $o = array();
  foreach ($l as $i => $v) { if ($tipo & 2) $o[$i] = $v; if ($tipo & 1) $o[$res->cols[$i]] = $v; }
  if ($tipo == 3) { $o2 = array(); foreach ($l as $i => $v) { $o2[$i] = $v; $o2[$res->cols[$i]] = $v; } return $o2; }
  return $o;
}
function mysql_fetch_assoc($res) { return mysql_fetch_array($res, 1); }
function mysql_fetch_row($res) { return mysql_fetch_array($res, 2); }
function mysql_num_rows($res) { return ($res instanceof __HResultado) ? count($res->linhas) : 0; }
function mysql_affected_rows() { global $__mysqlUltimo; return $__mysqlUltimo['afetadas']; }
function mysql_insert_id() { global $__mysqlUltimo; return $__mysqlUltimo['id']; }
function mysql_error() { global $__mysqlErro; return $__mysqlErro; }
function mysql_errno() { global $__mysqlErrno; return $__mysqlErrno; }
function mysql_free_result($r) { return true; }
function mysql_escape_string($s) { return strtr((string)$s, array("\0" => '\\0', "\n" => '\\n', "\r" => '\\r', '\\' => '\\\\', "'" => "\\'", '"' => '\\"', "\x1a" => '\\Z')); }
function mysql_real_escape_string($s, $l = null) { return mysql_escape_string($s); }

// ---------- funções do jogo (php-2 e php-5): usam o banco sem entrar no registro do jogador ----------
function __h_q($sql) { $r = __h_sql($sql, true); return $r['ok'] ? $r : array('ok' => false, 'rows' => array(), 'cols' => array()); }
function __h_e($s) { return str_replace("'", "''", (string)$s); }
function buscar_usuario($login) {
  $r = __h_q("SELECT id, login, hash FROM usuarios WHERE login = '" . __h_e($login) . "'");
  if (!$r['rows']) return false;
  $l = $r['rows'][0];
  return array('id' => (int)base64_decode($l[0]), 'login' => base64_decode($l[1]), 'hash' => base64_decode($l[2]));
}
function falhas_recentes($login) {
  global $__E;
  $r = __h_q("SELECT COUNT(*) FROM falhas WHERE login = '" . __h_e($login) . "' AND em > " . ((int)$__E['agora'] - 900));
  return $r['rows'] ? (int)base64_decode($r['rows'][0][0]) : 0;
}
function registrar_falha($login) { global $__E; __h_q("INSERT INTO falhas (login, em) VALUES ('" . __h_e($login) . "', " . (int)$__E['agora'] . ")"); }
function limpar_falhas($login) { __h_q("DELETE FROM falhas WHERE login = '" . __h_e($login) . "'"); }

// ---------- reescrita do código do jogador ----------
function __h_reescrever($src) {
  $troca = array('header' => '__h_header', 'session_start' => '__h_session_start', 'session_unset' => '__h_session_unset', 'session_destroy' => '__h_session_destroy', 'session_id' => '__h_session_id', 'crypt' => '__h_crypt', 'htmlspecialchars' => '__h_htmlspecialchars', 'setcookie' => '__h_setcookie', 'http_response_code' => '__h_http_response_code');
  $bloq = array('vrzno_eval', 'vrzno_run', 'vrzno_import', 'vrzno_env', 'vrzno_await', 'vrzno_expose', 'vrzno_zval', 'vrzno_target', 'vrzno_new', 'vrzno_closure', 'vrzno_shared', 'exec', 'system', 'passthru', 'shell_exec', 'proc_open', 'popen', 'pcntl_exec', 'fopen', 'file_get_contents', 'file_put_contents', 'file', 'unlink', 'rename', 'copy', 'mkdir', 'rmdir', 'readfile', 'fsockopen', 'curl_init', 'stream_socket_client', 'ini_set', 'ini_alter', 'set_error_handler', 'set_exception_handler', 'register_shutdown_function', 'ob_start', 'ob_get_clean', 'ob_end_clean', 'ob_end_flush', 'ob_get_contents', 'call_user_func', 'call_user_func_array', 'create_function', 'assert', 'preg_replace_callback_array', 'phpinfo', 'getenv', 'putenv', 'dl', 'opcache_get_status', 'highlight_file', 'show_source', 'php_uname', 'glob', 'scandir', 'opendir', 'dir', 'chmod', 'touch', 'tempnam', 'tmpfile', 'symlink', 'link', 'error_log', 'mail', 'header_register_callback', 'spl_autoload_register', 'set_time_limit', 'ignore_user_abort', 'class_alias');
  $t = token_get_all($src);
  $o = '';
  $n = count($t);
  for ($i = 0; $i < $n; $i++) {
    $x = $t[$i];
    if (is_array($x) && $x[0] === T_STRING) {
      $nome = strtolower($x[1]);
      $j = $i + 1; while ($j < $n && is_array($t[$j]) && ($t[$j][0] === T_WHITESPACE || $t[$j][0] === T_COMMENT)) $j++;
      $k = $i - 1; while ($k >= 0 && is_array($t[$k]) && $t[$k][0] === T_WHITESPACE) $k--;
      $chama = $j < $n && $t[$j] === '(';
      $antes = $k >= 0 ? $t[$k] : null;
      $membro = is_array($antes) && ($antes[0] === T_OBJECT_OPERATOR || $antes[0] === T_DOUBLE_COLON || $antes[0] === T_FUNCTION || $antes[0] === T_NEW);
      if ($chama && !$membro) {
        if (isset($troca[$nome])) { $o .= $troca[$nome]; continue; }
        if (in_array($nome, $bloq, true) || strpos($nome, 'vrzno') === 0) { $o .= '__h_bloqueada(' . "'" . $x[1] . "'" . ') && __h_nada'; continue; }
      }
      if (strpos($nome, 'vrzno') === 0) { $o .= '__h_bloqueada(' . "'" . $x[1] . "'" . ')'; continue; }
    }
    if (is_array($x) && in_array($x[0], array(T_INCLUDE, T_INCLUDE_ONCE, T_REQUIRE, T_REQUIRE_ONCE, T_EVAL, T_HALT_COMPILER), true)) { $o .= '__h_bloqueada(' . "'" . trim($x[1]) . "'" . ') . '; continue; }
    if (is_array($x) && $x[0] === T_EXIT) { $o .= 'throw new __HExit'; continue; }
    if ($x === '' . chr(96)) { $o .= '__h_bloqueada(' . "'shell_exec'" . ')'; continue; }
    $o .= is_array($x) ? $x[1] : $x;
  }
  return $o;
}
function __h_nada() { return null; }
class __HExit extends Error { public function __construct($m = '') { parent::__construct(''); if (is_string($m)) echo $m; } }

// ---------- fim da requisição ----------
function __h_fim() {
  global $__cab, $__avisos, $__sqlLog, $__cont, $__codigoHttp, $__sessaoRegistradas, $__sessaoDestruida, $__sessaoAtiva, $__fatal;
  $corpo = '';
  while (ob_get_level() > 0) { $corpo = ob_get_clean() . $corpo; }
  $erro = error_get_last();
  if ($erro && in_array($erro['type'], array(E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR), true) && !$__fatal) {
    $__fatal = 'Fatal error: ' . $erro['message'];
  }
  if ($__fatal) $corpo .= "\n" . $__fatal . "\n";
  $sessao = array();
  if ($__sessaoAtiva && !$__sessaoDestruida) {
    foreach ($__sessaoRegistradas as $k => $_) { if (array_key_exists($k, $GLOBALS)) $sessao[$k] = base64_encode(serialize($GLOBALS[$k])); }
    if (isset($_SESSION) && is_array($_SESSION)) { foreach ($_SESSION as $k => $v) { if (!isset($sessao[$k]) && !array_key_exists($k, $__sessaoRegistradas)) $sessao[$k] = base64_encode(serialize($v)); } }
  }
  $b = function ($l) { $o = array(); foreach ($l as $s) $o[] = base64_encode($s); return $o; };
  echo "\n@@HELLO@@" . json_encode(array('corpo' => base64_encode($corpo), 'cabecalhos' => $b($__cab), 'status' => $__codigoHttp, 'avisos' => $b($__avisos), 'sql' => $b($__sqlLog), 'cont' => $__cont, 'sessao' => $sessao, 'sessaoViva' => $__sessaoAtiva && !$__sessaoDestruida, 'destruida' => $__sessaoDestruida, 'fatal' => (bool)$__fatal));
}
$__fatal = null;
set_error_handler('__h_erro');
ob_start();
try {
  $__fonte = __h_reescrever(base64_decode($__CODIGO));
  eval('?>' . $__fonte);
} catch (__HExit $__e) {
} catch (ParseError $__e) {
  $__fatal = 'Parse error: ' . $__e->getMessage() . ' on line ' . $__e->getLine();
} catch (Throwable $__e) {
  $__fatal = 'Fatal error: Uncaught ' . get_class($__e) . ': ' . $__e->getMessage() . ' on line ' . $__e->getLine();
}
__h_fim();
`;
