<?php
// Funciones compartidas por api.php y ec.php. La clave de Odoo vive solo en config.php, en el servidor.
declare(strict_types=1);

if (!is_file(__DIR__ . '/config.php')) { http_response_code(503); exit('Falta config.php'); }
$C = require __DIR__ . '/config.php';
$D = require __DIR__ . '/datos.php';

function out($d, int $code = 200) { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function fail(string $m, int $code = 400) { out(['ok' => false, 'error' => $m], $code); }

function rpc(string $service, string $method, array $args) {
    global $C;
    $ch = curl_init(rtrim($C['odoo_url'], '/') . '/jsonrpc');
    curl_setopt_array($ch, [
        CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 90,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode(['jsonrpc' => '2.0', 'method' => 'call', 'id' => 1,
            'params' => ['service' => $service, 'method' => $method, 'args' => $args]]),
    ]);
    $r = curl_exec($ch);
    if ($r === false) fail('No se pudo conectar con Odoo. Revise el internet.', 502);
    $j = json_decode((string)$r, true);
    if (!is_array($j)) fail('Odoo respondió algo inesperado.', 502);
    if (isset($j['error'])) fail('Odoo: ' . ($j['error']['data']['message'] ?? $j['error']['message'] ?? 'error'), 502);
    return $j['result'];
}
function uid(): int {
    global $C; static $u = null;
    if ($u === null) {
        $u = rpc('common', 'login', [$C['db'], $C['user'], $C['password']]);
        if (!$u) fail('El usuario de la app no pudo entrar a Odoo. Revise config.php.', 500);
    }
    return (int)$u;
}
function ex(string $model, string $method, array $args = [], array $kw = []) {
    global $C;
    return rpc('object', 'execute_kw', [$C['db'], uid(), $C['password'], $model, $method, $args, (object)$kw]);
}
function m2o($v) { return is_array($v) ? (string)$v[1] : ''; }
function m2oid($v) { return is_array($v) ? (int)$v[0] : 0; }
function e($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function hoy(): string { return (new DateTime('now', new DateTimeZone('America/Costa_Rica')))->format('Y-m-d'); }
function sinTildes(string $s): string {
    return strtr(mb_strtolower($s, 'UTF-8'), ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n']);
}

// Facturas abiertas (con saldo) de un cliente y sus totales
function abiertas(int $pid): array {
    $inv = ex('account.move', 'search_read', [[['commercial_partner_id', '=', $pid], ['move_type', '=', 'out_invoice'],
        ['state', '=', 'posted'], ['payment_state', 'in', ['not_paid', 'partial']]]],
        ['fields' => ['name', 'invoice_date', 'invoice_date_due', 'amount_total', 'amount_residual'], 'order' => 'invoice_date_due asc, id asc']);
    $notas = ex('account.move', 'search_read', [[['commercial_partner_id', '=', $pid], ['move_type', '=', 'out_refund'],
        ['state', '=', 'posted'], ['payment_state', 'in', ['not_paid', 'partial']]]], ['fields' => ['amount_residual']]);
    $h = new DateTime(hoy());
    $t = ['saldo' => 0.0, 'vencido' => 0.0, 'vencido30' => 0.0, 'porVencer' => 0.0, 'favor' => 0.0];
    $fs = [];
    foreach ($inv as $i) {
        $dias = $i['invoice_date_due'] ? (int)(new DateTime($i['invoice_date_due']))->diff($h)->format('%r%a') : 0;
        $res = (float)$i['amount_residual'];
        $t['saldo'] += $res;
        if ($dias > 0) $t['vencido'] += $res; else $t['porVencer'] += $res;
        if ($dias > 30) $t['vencido30'] += $res;
        $fs[] = ['num' => $i['name'], 'fecha' => $i['invoice_date'], 'vence' => $i['invoice_date_due'], 'monto' => (float)$i['amount_total'],
                 'saldo' => $res, 'dias' => $dias, 'estado' => $dias > 0 ? 'Vencida' : ($dias >= -7 ? 'Por vencer' : 'Al día')];
    }
    foreach ($notas as $n) $t['favor'] += (float)$n['amount_residual'];
    $t['saldo'] -= $t['favor'];
    return ['totales' => $t, 'facturas' => $fs];
}

// Enlaces firmados para el cliente (estado de cuenta, factura). Nadie puede inventar uno sin el secreto de config.php.
function firmar(string $tipo, int $id, int $dias = 30): string {
    global $C;
    $p = $id . '.' . (time() + $dias * 86400);
    return $p . '.' . substr(hash_hmac('sha256', $tipo . '|' . $p, (string)$C['secreto']), 0, 32);
}
function leer(string $tipo, string $t): int {
    global $C;
    $x = explode('.', $t);
    if (count($x) !== 3) return 0;
    [$id, $exp, $sig] = $x;
    if (!ctype_digit($id) || !ctype_digit($exp) || (int)$exp < time()) return 0;
    $ok = substr(hash_hmac('sha256', $tipo . '|' . $id . '.' . $exp, (string)$C['secreto']), 0, 32);
    return hash_equals($ok, $sig) ? (int)$id : 0;
}
function tokenEstado(int $pid): string { return firmar('ec', $pid, 30); }
function leerToken(string $t): int { return leer('ec', $t); }

// Descarga un PDF de Odoo (por ejemplo la Factura LEON ROJO) entrando como el usuario de la app
function odooPdf(string $reporte, int $id): string {
    global $C;
    $base = rtrim($C['odoo_url'], '/');
    $ch = curl_init($base . '/web/session/authenticate');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_HEADER => true, CURLOPT_TIMEOUT => 60,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode(['jsonrpc' => '2.0', 'method' => 'call', 'params' => ['db' => $C['db'], 'login' => $C['user'], 'password' => $C['password']]])]);
    $r = (string)curl_exec($ch);
    if (!preg_match('/^Set-Cookie:\s*session_id=([^;\s]+)/mi', $r, $m)) return '';
    $ch = curl_init($base . '/report/pdf/' . $reporte . '/' . $id);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 120, CURLOPT_HTTPHEADER => ['Cookie: session_id=' . $m[1]]]);
    $pdf = (string)curl_exec($ch);
    $tipo = (string)curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
    return (str_starts_with($pdf, '%PDF') || str_contains($tipo, 'pdf')) ? $pdf : '';
}
