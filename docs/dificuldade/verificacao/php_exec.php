<?php
/* Executa UMA requisição. Uso: php php_exec.php pedido.json
 * pedido.json: { arquivo, estado, banco, metodo, get, post, sid }  (textos em latin1 -> UTF-8, ver php_cli.py) */
error_reporting(E_ALL);
ini_set('display_errors', '1');
ini_set('html_errors', '0');
ini_set('log_errors', '0');

$pedido = json_decode(file_get_contents($argv[1]), true);
function b($v) { /* UTF-8 do JSON -> bytes ISO-8859-1 */
    if (is_array($v)) { $o = array(); foreach ($v as $k => $x) $o[b((string)$k)] = b($x); return $o; }
    return is_string($v) ? mb_convert_encoding($v, 'ISO-8859-1', 'UTF-8') : $v;
}
function u($v) { /* bytes -> UTF-8 para o JSON de volta */
    if (is_array($v)) { $o = array(); foreach ($v as $k => $x) $o[$k] = u($x); return $o; }
    return is_string($v) ? mb_convert_encoding($v, 'UTF-8', 'ISO-8859-1') : $v;
}

$ESTADO = b(json_decode(file_get_contents($pedido["estado"]), true));
$BANCO = new SQLite3($pedido['banco']);
$HTTP_GET_VARS = b($pedido['get']);
$HTTP_POST_VARS = b($pedido['post']);

require __DIR__ . '/php_jogo.php';

$fonte = file_get_contents($pedido['arquivo']);
$fonte = preg_replace('/^<\?php/', '<?php namespace jogo;', $fonte, 1);
$tmp = $pedido['estado'] . '.script.php';
file_put_contents($tmp, $fonte);

$JOGO['sid'] = isset($pedido['sid']) ? $pedido['sid'] : null;
ob_start();
register_shutdown_function(function () use ($pedido, $tmp) {
    global $JOGO, $ESTADO;
    $corpo = ob_get_clean();
    if ($JOGO['sessao_ativa'] && !$JOGO['destruida'] && $JOGO['sid'] !== null) {
        $s = array();
        foreach (array_keys($JOGO['registradas']) as $k) if (isset($GLOBALS[$k])) $s[$k] = $GLOBALS[$k];
        $ESTADO['sessoes'][$JOGO['sid']] = $s;
    }
    file_put_contents($pedido['estado'], json_encode(u($ESTADO)));
    $codigo = 200;
    foreach ($JOGO['headers'] as $h) if (preg_match('#^HTTP/\S+\s+(\d+)#', $h, $mm)) $codigo = (int)$mm[1];
    file_put_contents($pedido['saida'], json_encode(u(array(
        'corpo' => $corpo, 'headers' => $JOGO['headers'], 'sql' => $JOGO['sql'], 'codigo' => $codigo,
        'sid' => $JOGO['destruida'] ? null : $JOGO['sid'], 'sessao' => $ESTADO['sessoes'][$JOGO['sid']] ?? null))));
    @unlink($tmp);
});
include $tmp;
