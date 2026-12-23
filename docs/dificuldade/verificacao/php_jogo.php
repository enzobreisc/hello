<?php
/* Funções de 2000 entregues pelo jogo, para conferir as soluções no computador.
 * Fica no espaço de nomes "jogo": o código do jogador também é colocado nele, e uma chamada
 * como header() ou mysql_query() cai aqui antes de cair no PHP de verdade. */
namespace jogo;

$JOGO = array('headers' => array(), 'sql' => array(), 'sid' => null, 'sessao_ativa' => false,
              'registradas' => array(), 'cookie_novo' => null, 'destruida' => false);

function header($linha) { global $JOGO; $JOGO['headers'][] = $linha; }

function session_start() {
    global $JOGO, $ESTADO;
    if ($JOGO['sessao_ativa']) return true;
    $JOGO['sessao_ativa'] = true;
    if ($JOGO['sid'] === null || !isset($ESTADO['sessoes'][$JOGO['sid']])) {
        $JOGO['sid'] = 'S' . (count($ESTADO['sessoes']) + 1) . substr(md5(microtime()), 0, 6);
        $ESTADO['sessoes'][$JOGO['sid']] = array();
        $JOGO['cookie_novo'] = $JOGO['sid'];
    }
    /* como o register_globals do PHP antigo: as variáveis registradas voltam como globais */
    foreach ($ESTADO['sessoes'][$JOGO['sid']] as $k => $v) {
        $GLOBALS[$k] = $v;
        $JOGO['registradas'][$k] = true;
    }
    return true;
}
function session_register($nome) { global $JOGO; $JOGO['registradas'][$nome] = true; return true; }
function session_unset() {
    global $JOGO, $ESTADO;
    foreach (array_keys($JOGO['registradas']) as $k) unset($GLOBALS[$k]);
    $JOGO['registradas'] = array();
    if ($JOGO['sid'] !== null) $ESTADO['sessoes'][$JOGO['sid']] = array();
}
function session_destroy() {
    global $JOGO, $ESTADO;
    if ($JOGO['sid'] !== null) unset($ESTADO['sessoes'][$JOGO['sid']]);
    $JOGO['destruida'] = true;
    return true;
}

function banco() { global $BANCO; return $BANCO; }

/* mysql_escape_string: o que o PHP de 2000 fazia (barra invertida antes de aspas, barra, \n, \r, \0, ^Z). */
function mysql_escape_string($t) {
    return strtr((string)$t, array("\\" => "\\\\", "'" => "\\'", '"' => '\\"', "\n" => "\\n", "\r" => "\\r", "\0" => "\\0", "\x1a" => "\\Z"));
}

/* Converte um comando no dialeto do MySQL (barra invertida dentro de texto) para o SQLite do teste.
 * Devolve false se houver texto sem fechar ou mais de um comando (o mysql_query só aceita um). */
function para_sqlite($sql) {
    $mapa = array('n' => "\n", 'r' => "\r", '0' => "\0", 'Z' => "\x1a", 't' => "\t");
    $out = ''; $n = strlen($sql); $i = 0;
    while ($i < $n) {
        $c = $sql[$i];
        if ($c === "'" || $c === '"') {
            $q = $c; $i++; $lit = ''; $fechou = false;
            while ($i < $n) {
                $d = $sql[$i];
                if ($d === '\\' && $i + 1 < $n) { $e = $sql[$i + 1]; $lit .= isset($mapa[$e]) ? $mapa[$e] : $e; $i += 2; continue; }
                if ($d === $q) {
                    if ($i + 1 < $n && $sql[$i + 1] === $q) { $lit .= $q; $i += 2; continue; }
                    $fechou = true; $i++; break;
                }
                $lit .= $d; $i++;
            }
            if (!$fechou) return false;
            $out .= "'" . str_replace("'", "''", $lit) . "'";
            continue;
        }
        if ($c === ';') {
            if (trim(substr($sql, $i + 1)) !== '') return false;
            break;
        }
        $out .= $c; $i++;
    }
    return $out;
}

class Resultado { public $linhas = array(); public $pos = 0; }

function mysql_query($sql) {
    global $JOGO, $BANCO, $ESTADO;
    $JOGO['sql'][] = $sql;
    if (!empty($ESTADO['db_falha'])) return false;
    $s = para_sqlite($sql);
    if ($s === false) return false;
    $res = new Resultado();
    if (!preg_match('/^\s*SELECT\b/i', $s)) { return @$BANCO->exec($s) ? $res : false; }   /* INSERT/UPDATE/DROP: só executa */
    $r = @$BANCO->query($s);
    if ($r === false) return false;
    while ($l = $r->fetchArray(SQLITE3_ASSOC)) {
        $linha = array(); $i = 0;
        foreach ($l as $k => $v) { $v = $v === null ? null : (string)$v; $linha[$k] = $v; $linha[$i++] = $v; }
        $res->linhas[] = $linha;
    }
    return $res;
}
function mysql_fetch_array($r) {
    if (!$r instanceof Resultado || $r->pos >= count($r->linhas)) return false;
    return $r->linhas[$r->pos++];
}
function mysql_error() { return 'You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version'; }

/* Funções do jogo para o login (tarefa php-2 e php-5). */
function buscar_usuario($login) {
    global $BANCO;
    $st = $BANCO->prepare('SELECT id, login, hash FROM usuarios WHERE login = :l');
    $st->bindValue(':l', (string)$login);
    $l = $st->execute()->fetchArray(SQLITE3_ASSOC);
    return $l ? $l : false;
}
function falhas_recentes($login) {
    global $ESTADO; $n = 0;
    foreach (isset($ESTADO['falhas'][$login]) ? $ESTADO['falhas'][$login] : array() as $t) if ($ESTADO['agora'] - $t < 900) $n++;
    return $n;
}
function registrar_falha($login) { global $ESTADO; $ESTADO['falhas'][$login][] = $ESTADO['agora']; }
function limpar_falhas($login) { global $ESTADO; unset($ESTADO['falhas'][$login]); }
