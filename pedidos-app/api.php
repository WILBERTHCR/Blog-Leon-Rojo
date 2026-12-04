<?php
// Puente entre la app de alisto (tablets) y Odoo. La clave de Odoo vive solo aquí, en el servidor.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$C = require __DIR__ . '/config.php';

function out($d, int $code = 200) { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function fail(string $m, int $code = 400) { out(['ok' => false, 'error' => $m], $code); }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Método no permitido', 405);

// ---------- PIN con bloqueo por intentos ----------
$ip = $_SERVER['REMOTE_ADDR'] ?? 'x';
$dirIntentos = __DIR__ . '/.intentos';
if (!is_dir($dirIntentos)) @mkdir($dirIntentos, 0700);
$fi = $dirIntentos . '/' . md5($ip);
$att = is_file($fi) ? (json_decode((string)file_get_contents($fi), true) ?: ['n' => 0, 't' => 0]) : ['n' => 0, 't' => 0];
if ($att['n'] >= 8 && time() - $att['t'] < 900) fail('Demasiados intentos con PIN incorrecto. Espere 15 minutos.', 429);

$in = json_decode((string)file_get_contents('php://input'), true) ?: [];
$pin = (string)($_SERVER['HTTP_X_PIN'] ?? '');
if ($pin === '' || !hash_equals((string)$C['pin'], $pin)) {
    $n = ($att['n'] >= 8) ? 0 : $att['n'];
    @file_put_contents($fi, json_encode(['n' => $n + 1, 't' => time()]));
    usleep(800000);
    fail('PIN incorrecto', 401);
}
if (is_file($fi)) @unlink($fi);

// ---------- Odoo ----------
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
function m2o($v) { return is_array($v) ? $v[1] : ''; }
function m2oid($v) { return is_array($v) ? (int)$v[0] : 0; }
function e($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

const ESTADOS = ['assigned', 'confirmed', 'waiting'];
const BULTOS = ['x_cajas', 'x_bolsas', 'x_pichingas', 'x_cunetes', 'x_rollos', 'x_estanones', 'x_sacos'];

function alistadores(): array {
    return ex('x_arji_alistador', 'search_read', [[['x_active', '=', true]]], ['fields' => ['x_name'], 'order' => 'id asc']);
}
function nombreValido(string $n): bool {
    foreach (alistadores() as $a) if ($a['x_name'] === $n) return true;
    return false;
}
function picking(int $id): array {
    $r = ex('stock.picking', 'read', [[$id]], ['fields' => ['name', 'state', 'picking_type_code', 'x_alisto_lock', 'x_esperando_producto',
        'move_ids_without_package', 'partner_id', 'origin', 'sale_id', 'scheduled_date', 'x_notas_alistado']]);
    if (!$r) fail('No se encontró el pedido.', 404);
    $p = $r[0];
    if ($p['picking_type_code'] !== 'outgoing') fail('Esto no es una expedición de salida.');
    if (!in_array($p['state'], ESTADOS, true)) fail('Este pedido ya no está por alistar (alguien lo validó o canceló).', 409);
    return $p;
}
function exigirLock(array $p, string $nombre): void {
    if ((string)$p['x_alisto_lock'] !== $nombre) {
        $q = $p['x_alisto_lock'] ? 'Ahora lo tiene ' . $p['x_alisto_lock'] . '.' : 'Ya nadie lo tiene abierto; vuelva a tomarlo.';
        fail('Este pedido no está a su nombre. ' . $q, 409);
    }
}
function movimientos(array $p): array {
    if (!$p['move_ids_without_package']) return [];
    $ms = ex('stock.move', 'read', [$p['move_ids_without_package']], ['fields' => ['product_id', 'product_uom_qty', 'quantity_done', 'x_alisto_marcado', 'product_uom', 'state', 'sale_line_id']]);
    $sl = array_values(array_unique(array_filter(array_map(fn($m) => m2oid($m['sale_line_id']), $ms))));
    $desc = $sl ? array_column(ex('sale.order.line', 'read', [$sl], ['fields' => ['discount']]), 'discount', 'id') : [];
    foreach ($ms as &$m) $m['bonif'] = (($desc[m2oid($m['sale_line_id'])] ?? 0) >= 99.9);
    unset($m);
    return array_values(array_filter($ms, fn($m) => !in_array($m['state'], ['done', 'cancel'], true)));
}
function ahora(): string { return gmdate('Y-m-d H:i:s'); }

$acc = (string)($in['accion'] ?? '');
$nombre = trim((string)($in['nombre'] ?? ''));
$id = (int)($in['id'] ?? 0);

switch ($acc) {

case 'inicio':
    out(['ok' => true, 'alistadores' => alistadores()]);

case 'lista':
    $ps = ex('stock.picking', 'search_read', [[['picking_type_code', '=', 'outgoing'], ['state', 'in', ESTADOS]]],
        ['fields' => ['name', 'origin', 'partner_id', 'scheduled_date', 'x_alisto_lock', 'x_esperando_producto', 'move_ids_without_package', 'sale_id', 'x_notas_alistado'],
         'order' => 'scheduled_date asc, id asc']);
    $pids = array_values(array_unique(array_filter(array_map(fn($p) => m2oid($p['partner_id']), $ps))));
    $sids = array_values(array_unique(array_filter(array_map(fn($p) => m2oid($p['sale_id']), $ps))));
    $mids = [];
    foreach ($ps as $p) $mids = array_merge($mids, $p['move_ids_without_package']);
    $parts = $pids ? array_column(ex('res.partner', 'read', [$pids], ['fields' => ['county_id', 'state_id', 'city']]), null, 'id') : [];
    $sos = $sids ? array_column(ex('sale.order', 'read', [$sids], ['fields' => ['user_id']]), null, 'id') : [];
    $movs = $mids ? array_column(ex('stock.move', 'read', [$mids], ['fields' => ['x_alisto_marcado', 'state']]), null, 'id') : [];
    $res = [];
    foreach ($ps as $p) {
        $pa = $parts[m2oid($p['partner_id'])] ?? [];
        $vivos = 0; $marc = 0;
        foreach ($p['move_ids_without_package'] as $mid) {
            $m = $movs[$mid] ?? null;
            if (!$m || in_array($m['state'], ['done', 'cancel'], true)) continue;
            $vivos++; if ($m['x_alisto_marcado']) $marc++;
        }
        $zona = m2o($pa['county_id'] ?? false) ?: ($pa['city'] ?? '') ?: '';
        $prov = str_replace(' (CR)', '', m2o($pa['state_id'] ?? false));
        $res[] = ['id' => $p['id'], 'num' => $p['origin'] ?: $p['name'], 'exp' => $p['name'], 'cliente' => m2o($p['partner_id']),
            'zona' => trim($zona . ($prov ? ', ' . $prov : ''), ', '), 'fecha' => $p['scheduled_date'],
            'lock' => $p['x_alisto_lock'] ?: null, 'espera' => (bool)$p['x_esperando_producto'],
            'lineas' => $vivos, 'marcadas' => $marc, 'notas' => trim((string)$p['x_notas_alistado']) !== '',
            'agente' => m2o($sos[m2oid($p['sale_id'])]['user_id'] ?? false)];
    }
    out(['ok' => true, 'pedidos' => $res, 'hora' => ahora()]);

case 'tomar':
    if (!nombreValido($nombre)) fail('Escoja un nombre de la lista.');
    $p = picking($id);
    if ($p['x_esperando_producto']) fail('Este pedido está esperando producto. La oficina lo debe liberar.', 409);
    if ($p['x_alisto_lock'] && $p['x_alisto_lock'] !== $nombre) fail('Este pedido lo está alistando ' . $p['x_alisto_lock'] . '.', 409);
    ex('stock.picking', 'write', [[$id], ['x_alisto_lock' => $nombre, 'x_alisto_lock_fecha' => ahora()]]);
    // volver a leer por si dos tablets lo tomaron al mismo tiempo
    $p = picking($id);
    exigirLock($p, $nombre);
    // sigue en 'pedido'
case 'pedido':
    $p = picking($id);
    exigirLock($p, $nombre);
    $pid = m2oid($p['partner_id']);
    $pa = $pid ? ex('res.partner', 'read', [[$pid]], ['fields' => ['name', 'street', 'street2', 'neighborhood_id', 'district_id', 'county_id', 'state_id', 'city', 'phone', 'mobile']])[0] : [];
    $agente = '';
    if (m2oid($p['sale_id'])) { $so = ex('sale.order', 'read', [[m2oid($p['sale_id'])]], ['fields' => ['user_id']]); $agente = m2o($so[0]['user_id'] ?? false); }
    $ms = movimientos($p);
    $prodIds = array_values(array_unique(array_map(fn($m) => m2oid($m['product_id']), $ms)));
    $prods = $prodIds ? array_column(ex('product.product', 'read', [$prodIds], ['fields' => ['default_code', 'name', 'image_128']]), null, 'id') : [];
    $lineas = [];
    foreach ($ms as $m) {
        $pr = $prods[m2oid($m['product_id'])] ?? [];
        $lineas[] = ['move' => $m['id'], 'bonif' => $m['bonif'], 'prod' => m2oid($m['product_id']), 'cod' => $pr['default_code'] ?: '', 'nom' => $pr['name'] ?? m2o($m['product_id']),
            'foto' => $pr['image_128'] ?: null, 'ped' => $m['product_uom_qty'], 'unidad' => m2o($m['product_uom']),
            'alist' => $m['x_alisto_marcado'] ? $m['quantity_done'] : null];
    }
    $orden = [];
    foreach ($lineas as $l) if (!$l['bonif']) { $orden[] = $l; foreach ($lineas as $b) if ($b['bonif'] && $b['prod'] === $l['prod']) $orden[] = $b; }
    foreach ($lineas as $b) if ($b['bonif'] && !in_array($b, $orden, true)) $orden[] = $b;
    $lineas = $orden;
    $dirPartes = array_filter([trim(($pa['street'] ?? '') . ' ' . ($pa['street2'] ?? ''))]);
    $lugar = array_filter([m2o($pa['neighborhood_id'] ?? false), m2o($pa['district_id'] ?? false), m2o($pa['county_id'] ?? false) ?: ($pa['city'] ?? ''), str_replace(' (CR)', '', m2o($pa['state_id'] ?? false))]);
    out(['ok' => true, 'pedido' => ['id' => $p['id'], 'num' => $p['origin'] ?: $p['name'], 'exp' => $p['name'], 'cliente' => m2o($p['partner_id']),
        'senas' => implode(' ', $dirPartes), 'lugar' => implode(', ', $lugar), 'fecha' => $p['scheduled_date'], 'agente' => $agente,
        'notas' => array_values(array_filter(array_map('trim', explode("\n", (string)$p['x_notas_alistado'])))), 'lineas' => $lineas]]);

case 'soltar':
    $r = ex('stock.picking', 'read', [[$id]], ['fields' => ['x_alisto_lock']]);
    if ($r && $r[0]['x_alisto_lock'] === $nombre) ex('stock.picking', 'write', [[$id], ['x_alisto_lock' => false, 'x_alisto_lock_fecha' => false]]);
    out(['ok' => true]);

case 'marcar':
    $p = picking($id);
    exigirLock($p, $nombre);
    $move = (int)($in['move'] ?? 0);
    $qty = (float)($in['qty'] ?? -1);
    if (!in_array($move, $p['move_ids_without_package'], true)) fail('Esa línea no es de este pedido.');
    if ($qty < 0 || $qty > 100000) fail('Cantidad no válida.');
    ex('stock.move', 'write', [[$move], ['quantity_done' => $qty, 'x_alisto_marcado' => true]]);
    ex('stock.picking', 'write', [[$id], ['x_alisto_lock_fecha' => ahora()]]);
    out(['ok' => true]);

case 'esperando':
    $p = picking($id);
    exigirLock($p, $nombre);
    $ms = movimientos($p);
    foreach ($ms as $m) if ($m['x_alisto_marcado'] && $m['quantity_done'] > 0) fail('Hay líneas con producto alistado; este pedido se puede validar.');
    if ($ms) ex('stock.move', 'write', [array_column($ms, 'id'), ['quantity_done' => 0, 'x_alisto_marcado' => false]]);
    ex('stock.picking', 'write', [[$id], ['x_esperando_producto' => true, 'x_alisto_lock' => false, 'x_alisto_lock_fecha' => false]]);
    ex('stock.picking', 'message_post', [[$id]], ['body' => '⏳ App de alisto: queda ESPERANDO PRODUCTO (no hay producto para despachar). Revisó: ' . e($nombre) . '.']);
    out(['ok' => true]);

case 'validar':
    $p = picking($id);
    exigirLock($p, $nombre);
    $alis = (int)($in['alistador_id'] ?? 0);
    $valid = false; $alisNombre = '';
    foreach (alistadores() as $a) if ((int)$a['id'] === $alis) { $valid = true; $alisNombre = $a['x_name']; }
    if (!$valid) fail('Escoja quién empacó.');
    $vals = ['x_alistador_id' => $alis];
    $tot = 0;
    foreach (BULTOS as $b) { $v = max(0, min(9999, (int)($in['bultos'][$b] ?? 0))); $vals[$b] = $v; $tot += $v; }
    if ($tot <= 0) fail('Anote al menos un bulto.');
    $ms = movimientos($p);
    if (!$ms) fail('El pedido no tiene líneas.');
    $hay = false; $falt = []; $extra = [];
    $prods = array_column(ex('product.product', 'read', [array_values(array_unique(array_map(fn($m) => m2oid($m['product_id']), $ms)))], ['fields' => ['default_code', 'name']]), null, 'id');
    foreach ($ms as $m) {
        if (!$m['x_alisto_marcado']) fail('Falta marcar una o más líneas.');
        if ($m['quantity_done'] > 0) $hay = true;
        $pr = $prods[m2oid($m['product_id'])];
        $nom = ($pr['default_code'] ? '[' . $pr['default_code'] . '] ' : '') . $pr['name'];
        if ($m['bonif']) $nom .= ' (BONIFICACIÓN)';
        $d = $m['product_uom_qty'] - $m['quantity_done'];
        if ($d > 0.0001) $falt[] = 'Faltó ' . (0 + $d) . ' de ' . $nom . ' (pidieron ' . (0 + $m['product_uom_qty']) . ', van ' . (0 + $m['quantity_done']) . ')';
        if ($d < -0.0001) $extra[] = 'Van ' . (0 + (-$d)) . ' de más de ' . $nom;
    }
    if (!$hay) fail('No hay producto para despachar. Use «Esperando producto».');
    ex('stock.picking', 'write', [[$id], $vals]);
    $r = ex('stock.picking', 'button_validate', [[$id]], ['context' => ['skip_backorder' => true, 'picking_ids_not_to_backorder' => [$id],
        'skip_immediate' => true, 'skip_sms' => true, 'skip_expired' => true]]);
    $st = ex('stock.picking', 'read', [[$id]], ['fields' => ['state']])[0]['state'];
    if ($st !== 'done') fail('Odoo no terminó de validar el pedido (' . (is_array($r) ? ($r['name'] ?? 'pidió confirmar algo') : 'estado ' . $st) . '). Avise a la oficina para validarlo en Odoo.', 500);
    ex('stock.picking', 'write', [[$id], ['x_alisto_lock' => false, 'x_alisto_lock_fecha' => false]]);
    $msg = '✅ Validado en la app de alisto por ' . e($nombre) . '. Empacado por ' . e($alisNombre) . ', ' . $tot . ' bulto(s).';
    if ($falt) $msg .= '<br/><b>FALTANTES (la oficina decide si van en otro pedido):</b><br/>' . implode('<br/>', array_map('e', $falt));
    if ($extra) $msg .= '<br/>' . implode('<br/>', array_map('e', $extra));
    ex('stock.picking', 'message_post', [[$id]], ['body' => $msg]);
    if (m2oid($p['sale_id']) && ($falt || $extra)) ex('sale.order', 'message_post', [[m2oid($p['sale_id'])]], ['body' => 'Expedición ' . e($p['name']) . ': ' . $msg]);
    out(['ok' => true, 'faltantes' => $falt, 'extra' => $extra]);

default:
    fail('Acción desconocida.');
}
