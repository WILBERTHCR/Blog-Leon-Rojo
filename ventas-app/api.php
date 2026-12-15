<?php
// Puente entre la app de los agentes de ventas (tablets) y Odoo.
// Cada agente entra con su PIN y SOLO ve y trabaja con los clientes de su cartera (campo Vendedor del cliente).
// Lo único que escribe en Odoo: cotizaciones nuevas (borrador) a nombre del agente, y su nota en el historial.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
require __DIR__ . '/lib.php';
@set_time_limit(120);

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Método no permitido', 405);

// ---------- PIN del agente, con bloqueo por intentos ----------
$ip = $_SERVER['REMOTE_ADDR'] ?? 'x';
$dirI = __DIR__ . '/.intentos';
if (!is_dir($dirI)) @mkdir($dirI, 0700);
$fi = $dirI . '/' . md5($ip);
$att = is_file($fi) ? (json_decode((string)file_get_contents($fi), true) ?: ['n' => 0, 't' => 0]) : ['n' => 0, 't' => 0];
if ($att['n'] >= 8 && time() - $att['t'] < 900) fail('Demasiados intentos con PIN incorrecto. Espere 15 minutos.', 429);

$in = json_decode((string)file_get_contents('php://input'), true) ?: [];
$pin = (string)($_SERVER['HTTP_X_PIN'] ?? '');
$AG = null; $SUP = null;
foreach (($C['agentes'] ?? []) as $p => $a) if ($pin !== '' && hash_equals((string)$p, $pin)) $AG = $a;
// Supervisor (el dueño): PIN en $C['supervisores'] => 'Nombre'. Solo ve los descuentos y cambios de precio.
foreach (($C['supervisores'] ?? []) as $p => $n) if ($pin !== '' && hash_equals((string)$p, $pin)) $SUP = (string)$n;
if ($SUP !== null && !$AG) {
    if (is_file($fi)) @unlink($fi);
    $accS = (string)($in['accion'] ?? '');
    if ($accS === 'inicio') out(['ok' => true, 'agente' => $SUP, 'supervisor' => true]);
    if ($accS === 'ajustes') {
        $f = __DIR__ . '/.cache/ajustes.jsonl'; $res = [];
        if (is_file($f)) foreach (array_reverse(file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES)) as $ln) {
            $r = json_decode($ln, true); if (!$r) continue;
            if (strtotime((string)$r['fecha']) < time() - 90 * 86400) break;
            $res[] = $r; if (count($res) >= 300) break;
        }
        out(['ok' => true, 'ajustes' => $res]);
    }
    fail('Este PIN solo sirve para ver descuentos y precios.', 403);
}
if (!$AG) {
    $n = ($att['n'] >= 8) ? 0 : $att['n'];
    @file_put_contents($fi, json_encode(['n' => $n + 1, 't' => time()]));
    usleep(800000);
    fail('PIN incorrecto', 401);
}
if (is_file($fi)) @unlink($fi);
$AUID = (int)$AG['uid'];          // usuario de Odoo del agente
$ANOM = (string)$AG['nombre'];    // nombre tal como está en Odoo

// ---------- Cartera ----------
function cartera(): array {
    global $AUID; static $c = null;
    if ($c === null) {
        $c = ex('res.partner', 'search_read', [[['user_id', '=', $AUID], ['parent_id', '=', false], ['customer_rank', '>', 0]]],
            ['fields' => ['name', 'vat', 'street', 'street2', 'city', 'state_id', 'mobile', 'phone', 'email', 'property_product_pricelist', 'property_payment_term_id'],
             'order' => 'name asc']);
    }
    return $c;
}
function cliente(int $pid): array {
    foreach (cartera() as $c) if ((int)$c['id'] === $pid) return $c;
    fail('Ese cliente no es de su cartera.', 403);
}
function plId(array $c): int { return m2oid($c['property_product_pricelist']) ?: 1; }

// Precio de la lista del cliente y su IVA, calculados por Odoo
function precios(array $c, array $ids, array $cants = []): array {
    $ids = array_values(array_unique(array_map('intval', $ids)));
    if (!$ids) return [];
    $ps = ex('product.product', 'read', [$ids], ['fields' => ['display_name', 'taxes_id', 'sale_ok', 'active', 'uom_id']]);
    $tids = [];
    foreach ($ps as $p) $tids = array_merge($tids, $p['taxes_id']);
    $tx = $tids ? array_column(ex('account.tax', 'read', [array_values(array_unique($tids))], ['fields' => ['amount', 'amount_type', 'company_id']]), null, 'id') : [];
    $pl = plId($c); $out = [];
    foreach ($ps as $p) {
        if (!$p['sale_ok'] || !$p['active']) continue;
        // Precio por unidad: el usuario pidió no usar las reglas por cantidad de las listas (7 dic 2026)
        $r = ex('product.pricelist', 'price_get', [[$pl], (int)$p['id'], 1, (int)$c['id']]);
        $iva = 0.0;
        foreach ($p['taxes_id'] as $t) if (isset($tx[$t]) && $tx[$t]['amount_type'] === 'percent') $iva += (float)$tx[$t]['amount'];
        $out[(int)$p['id']] = ['precio' => round((float)($r[(string)$pl] ?? 0), 2), 'iva' => $iva, 'taxes' => $p['taxes_id'],
                               'uom' => m2oid($p['uom_id']), 'nombre' => $p['display_name']];
    }
    return $out;
}

// Compras del cliente en los últimos 12 meses: productos y últimos pedidos
function historial(int $pid): array {
    $desde = (new DateTime(hoy()))->modify('-12 months')->format('Y-m-d');
    $sos = ex('sale.order', 'search_read', [[['partner_id', 'child_of', $pid], ['state', 'in', ['sale', 'done']], ['date_order', '>=', $desde]]],
        ['fields' => ['name', 'date_order'], 'order' => 'date_order desc', 'limit' => 60]);
    if (!$sos) return ['pedidos' => [], 'lineas' => []];
    $ls = ex('sale.order.line', 'search_read', [[['order_id', 'in', array_column($sos, 'id')], ['display_type', '=', false], ['product_id', '!=', false]]],
        ['fields' => ['order_id', 'product_id', 'product_uom_qty', 'discount']]);
    return ['pedidos' => $sos, 'lineas' => $ls];
}

$acc = (string)($in['accion'] ?? '');
switch ($acc) {

case 'inicio':
    out(['ok' => true, 'agente' => $ANOM, 'heroes' => array_column($D['heroes'], 'nombre')]);

case 'clientes':
    $cs = cartera();
    $ids = array_column($cs, 'id');
    $venc = [];
    if ($ids) {
        $g = ex('account.move', 'read_group', [[['commercial_partner_id', 'in', $ids], ['move_type', '=', 'out_invoice'], ['state', '=', 'posted'],
            ['payment_state', 'in', ['not_paid', 'partial']], ['invoice_date_due', '<', hoy()]], ['amount_residual', 'commercial_partner_id'], ['commercial_partner_id']],
            ['lazy' => false]);
        foreach ($g as $r) $venc[m2oid($r['commercial_partner_id'])] = (float)$r['amount_residual'];
        $u = ex('account.move', 'read_group', [[['commercial_partner_id', 'in', $ids], ['move_type', '=', 'out_invoice'], ['state', '=', 'posted']],
            ['invoice_date:max', 'commercial_partner_id'], ['commercial_partner_id']], ['lazy' => false]);
        $ult = [];
        foreach ($u as $r) $ult[m2oid($r['commercial_partner_id'])] = $r['invoice_date'] ?? null;
    }
    out(['ok' => true, 'clientes' => array_map(fn($c) => [
        'id' => $c['id'], 'nombre' => $c['name'], 'ced' => $c['vat'] ?: '', 'zona' => trim(($c['city'] ?: '') . ($c['state_id'] ? ', ' . m2o($c['state_id']) : ''), ', '),
        'lista' => preg_replace('/\s*\(CRC\)$/', '', m2o($c['property_product_pricelist'])), 'plazo' => m2o($c['property_payment_term_id']) ?: 'Contado',
        'vencido' => round($venc[$c['id']] ?? 0), 'ultima' => $ult[$c['id']] ?? null,
    ], $cs)]);

case 'cliente':
    $c = cliente((int)($in['id'] ?? 0));
    $ab = abiertas((int)$c['id']);
    $h = historial((int)$c['id']);
    // ¿Qué lleva casi siempre? (en sus últimos 10 pedidos)
    $ult10 = array_slice(array_column($h['pedidos'], 'id'), 0, 10);
    $cuenta = []; $cants = []; $compro = [];
    foreach ($h['lineas'] as $l) {
        $prod = m2oid($l['product_id']);
        $compro[$prod] = m2o($l['product_id']);
        if ($l['discount'] >= 99.9 || !in_array(m2oid($l['order_id']), $ult10, true)) continue;
        $cuenta[$prod][m2oid($l['order_id'])] = true;
        $cants[$prod][] = (float)$l['product_uom_qty'];
    }
    $siempre = [];
    if (count($ult10) >= 3) {
        foreach ($cuenta as $prod => $os) {
            $n = count($os);
            if ($n / count($ult10) >= 0.6) {
                $q = $cants[$prod]; sort($q);
                $siempre[] = ['id' => $prod, 'nombre' => $compro[$prod], 'veces' => $n, 'de' => count($ult10), 'cant' => $q[intdiv(count($q), 2)]];
            }
        }
        $oc = array_flip(array_map('intval', $D['ocultar'] ?? []));
        $siempre = array_values(array_filter($siempre, fn($x) => !isset($oc[(int)$x['id']])));
        usort($siempre, fn($a, $b) => $b['veces'] <=> $a['veces']);
    }
    // Productos héroe que nunca ha comprado
    $nunca = [];
    foreach ($D['heroes'] as $hh) {
        $ya = false;
        foreach ($compro as $nom) if (str_contains(sinTildes($nom), $hh['buscar'])) { $ya = true; break; }
        if (!$ya) $nunca[] = $hh['nombre'];
    }
    // Kits que le sirven: le falta algún producto y deja la ganancia mínima con su lista de precios
    $kits = [];
    $idsK = [];
    foreach ($D['kits'] as $k) { foreach ($k['items'] as $it) $idsK[] = $it[0]; $idsK[] = $k['regalo'][0]; }
    $pk = precios($c, $idsK);
    foreach ($D['kits'] as $k) {
        $falta = array_filter($k['items'], fn($it) => !isset($compro[$it[0]]));
        if (!$falta) continue;
        $venta = 0.0; $costo = (float)$k['regalo'][1]; $ok = isset($pk[$k['regalo'][0]]);
        foreach ($k['items'] as $it) { if (!isset($pk[$it[0]])) $ok = false; $venta += $pk[$it[0]]['precio'] ?? 0; $costo += $it[1]; }
        if (!$ok || $costo <= 0 || ($venta / $costo - 1) < $D['min_ganancia']) continue;
        $kits[] = ['id' => $k['id'], 'nombre' => $k['nombre'], 'items' => array_map(fn($it) => ['id' => $it[0], 'nombre' => $pk[$it[0]]['nombre']], $k['items']),
                   'regalo' => ['id' => $k['regalo'][0], 'nombre' => $pk[$k['regalo'][0]]['nombre']], 'falta' => count($falta)];
    }
    // Cupón del sorteo (con IVA)
    $cup = null; $cf = $D['cupon'];
    $excl = false;
    foreach ($cf['excluir'] as $w) if (str_contains(sinTildes($c['name']), $w)) $excl = true;
    if (!$excl && hoy() >= $cf['desde'] && hoy() <= $cf['hasta']) {
        // Los cupones se cuentan por cada compra sola, no se acumulan entre compras (aclarado por el usuario, 7 dic 2026)
        $cup = ['monto' => $cf['monto'], 'hasta' => $cf['hasta']];
    }
    // Último pedido (para repetirlo)
    $ultimo = [];
    if ($h['pedidos']) foreach ($h['lineas'] as $l) if (m2oid($l['order_id']) === (int)$h['pedidos'][0]['id'] && $l['discount'] < 99.9)
        $ultimo[] = ['id' => m2oid($l['product_id']), 'cant' => (float)$l['product_uom_qty']];
    out(['ok' => true, 'cliente' => [
        'id' => $c['id'], 'nombre' => $c['name'], 'dir' => trim(implode(', ', array_filter([$c['street'], $c['street2'], $c['city'], m2o($c['state_id'])]))),
        'lista' => preg_replace('/\s*\(CRC\)$/', '', m2o($c['property_product_pricelist'])), 'plazo' => m2o($c['property_payment_term_id']) ?: 'Contado',
        'credito' => m2oid($c['property_payment_term_id']) && m2oid($c['property_payment_term_id']) !== (int)($D['contado_term'] ?? 1),
        'tel' => $c['mobile'] ?: $c['phone'] ?: '', 'correo' => $c['email'] ?: '',
    ], 'cuenta' => $ab['totales'], 'abiertas' => count($ab['facturas']), 'siempre' => array_slice($siempre, 0, 4), 'nunca' => $nunca,
       'kits' => $kits, 'cupon' => $cup, 'ultimo' => $ultimo, 'ultimoNum' => $h['pedidos'][0]['name'] ?? null]);

case 'productos':
    $f = __DIR__ . '/.cache/productos2.json';
    if (!is_file($f) || filemtime($f) < time() - 3600) {
        $ps = ex('product.product', 'search_read', [[['sale_ok', '=', true], ['active', '=', true], ['type', 'in', ['product', 'consu']]]],
            ['fields' => ['display_name', 'default_code', 'categ_id', 'list_price'], 'order' => 'name asc']);
        // Fuera lo que no es un producto para vender: precio de ₡0 o ₡1 (servicios, notas, productos creados por error como "604")
        $ps = array_values(array_filter($ps, fn($p) => (float)$p['list_price'] > 1));
        $lista = array_map(fn($p) => ['id' => $p['id'], 'nombre' => preg_replace('/^\[[^\]]*\]\s*/', '', $p['display_name']),
                                      'cod' => $p['default_code'] ?: '', 'cat' => m2o($p['categ_id'])], $ps);
        @mkdir(__DIR__ . '/.cache', 0700);
        @file_put_contents($f, json_encode($lista, JSON_UNESCAPED_UNICODE));
    }
    $oc = array_flip(array_map('intval', $D['ocultar'] ?? []));
    out(['ok' => true, 'productos' => array_values(array_filter(json_decode((string)file_get_contents($f), true) ?: [], fn($p) => !isset($oc[(int)$p['id']])))]);

case 'precios':
    $c = cliente((int)($in['cliente'] ?? 0));
    $ids = array_slice(array_map('intval', (array)($in['ids'] ?? [])), 0, 60);
    $cq = [];
    foreach ((array)($in['cants'] ?? []) as $k => $v) $cq[(int)$k] = (float)$v;
    $p = precios($c, $ids, $cq);
    out(['ok' => true, 'precios' => array_map(fn($x) => ['precio' => $x['precio'], 'iva' => $x['iva']], $p)]);

case 'crear':
    $c = cliente((int)($in['cliente'] ?? 0));
    // Si la señal se cae al enviar y el agente reintenta, no se crea el pedido dos veces
    $clave = preg_replace('/[^A-Za-z0-9]/', '', (string)($in['clave'] ?? ''));
    $dirC = __DIR__ . '/.cache/creados'; if (!is_dir($dirC)) @mkdir($dirC, 0700, true);
    $fc = $clave !== '' ? $dirC . '/' . md5($AUID . '-' . $clave) : '';
    if ($fc && is_file($fc)) { $prev = json_decode((string)file_get_contents($fc), true); if ($prev) out($prev); }
    $ls = (array)($in['lineas'] ?? []);
    if (!$ls || count($ls) > 120) fail('El pedido está vacío o tiene demasiadas líneas.');
    $ids = []; $cq = []; $vend = [];
    foreach ($ls as $l) {
        $q = (float)($l['cant'] ?? 0);
        if ($q <= 0 || $q > 100000) fail('Hay una cantidad que no es válida.');
        $ids[] = (int)($l['id'] ?? 0);
        if (empty($l['bonif'])) { $cq[(int)$l['id']] = ($cq[(int)$l['id']] ?? 0) + $q; $vend[(int)$l['id']] = ($vend[(int)$l['id']] ?? 0) + $q; }
    }
    $p = precios($c, $ids, $cq);
    // Regalos: como máximo un regalo por cada kit completo que lleva el pedido
    $maxReg = [];
    foreach ($D['kits'] as $k) {
        $comp = min(array_map(fn($it) => (float)($vend[(int)$it[0]] ?? 0), $k['items']));
        $maxReg[(int)$k['regalo'][0]] = ($maxReg[(int)$k['regalo'][0]] ?? 0) + floor($comp);
    }
    $regPedido = [];
    foreach ($ls as $l) if (!empty($l['bonif']) && empty($l['libre'])) $regPedido[(int)$l['id']] = ($regPedido[(int)$l['id']] ?? 0) + (float)$l['cant'];
    foreach ($regPedido as $rid => $rq) if ($rq > ($maxReg[$rid] ?? 0)) fail('Hay más regalos que kits completos en el pedido. Revise las cantidades.');
    // Bonificaciones: las de kit (regalo del kit, hasta la cantidad de kits) y las libres (9 dic 2026: cualquier producto, con motivo)
    $regalos = [];
    foreach ($D['kits'] as $k) $regalos[(int)$k['regalo'][0]] = true;
    // Descuento libre (sin tope desde 14 dic 2026, pedido del usuario) y precio libre, con motivo obligatorio (decisión del usuario, 7 dic 2026)
    $orden = []; $ajustes = [];
    foreach ($ls as $l) {
        $id = (int)$l['id']; $bon = !empty($l['bonif']);
        if (!isset($p[$id])) fail('Un producto ya no está a la venta. Quítelo y vuelva a intentar.');
        $libre = $bon && !empty($l['libre']);
        if ($bon && !$libre && !isset($regalos[$id])) fail('Solo los regalos de los kits pueden ir como bonificación de kit.');
        $lista = (float)$p[$id]['precio']; $pu = $lista; $desc = 0.0;
        if ($libre) $ajustes[] = ['producto' => $p[$id]['nombre'], 'cant' => (float)$l['cant'], 'lista' => $lista, 'precio' => 0, 'desc' => 100, 'bonif' => true];
        if (!$bon) {
            if (isset($l['precio']) && $l['precio'] !== null && $l['precio'] !== '') {
                $np = round((float)$l['precio'], 2);
                if (!($np > 0) || $np > 100000000) fail('Hay un precio que no es válido.');
                if (abs($np - $lista) >= 0.01) $pu = $np;
            }
            $desc = round((float)($l['desc'] ?? 0), 2);
            if ($desc < 0 || $desc >= 100) fail('El descuento debe ser menor a 100 %. Para regalar use Bonificación.');
            if ($pu !== $lista || $desc > 0) $ajustes[] = ['producto' => $p[$id]['nombre'], 'cant' => (float)$l['cant'], 'lista' => $lista, 'precio' => $pu, 'desc' => $desc];
        }
        $orden[] = [0, 0, ['product_id' => $id, 'name' => $p[$id]['nombre'], 'product_uom_qty' => (float)$l['cant'], 'product_uom' => $p[$id]['uom'],
                           'price_unit' => $pu, 'discount' => $bon ? 100.0 : $desc, 'tax_id' => [[6, 0, $p[$id]['taxes']]]]];
    }
    $motivo = trim(mb_substr((string)($in['motivo'] ?? ''), 0, 500));
    if ($ajustes && mb_strlen($motivo) < 4) fail('Escriba el motivo del descuento, precio o bonificación.');
    // Pedido de contado para un cliente con crédito (15 dic 2026): plazo «Pago inmediato» solo en esta cotización
    $contado = !empty($in['contado']); $contadoId = (int)($D['contado_term'] ?? 1);
    $editar = trim((string)($in['editar'] ?? ''));
    $cambios = '';
    if ($editar !== '') {
        // Corrección de una cotización hecha desde la app, solo si sigue sin confirmar (8 dic 2026)
        $ed = ex('sale.order', 'search_read', [[['name', '=', $editar], ['user_id', '=', $AUID]]], ['fields' => ['state', 'create_uid', 'partner_id', 'order_line'], 'limit' => 1]);
        if (!$ed) fail('Esa cotización no es suya o no existe.', 404);
        $ed = $ed[0];
        if (!in_array(m2oid($ed['create_uid']), [uid(), $AUID], true)) fail('Esa cotización la hizo otra persona; pídale a facturación que la corrija.');
        if (ex('sale.order.line', 'search_count', [[['order_id', '=', (int)$ed['id']], ['display_type', '!=', false]]])) fail('Esa cotización tiene secciones o notas; pídale a facturación que la corrija.');
        if (!in_array($ed['state'], ['draft', 'sent'], true)) fail('La oficina ya confirmó ' . $editar . ', ya no se puede corregir desde la app. Pídale a facturación el cambio.');
        if (m2oid($ed['partner_id']) !== (int)$c['id']) fail('El cliente no coincide con la cotización.');
        $viejas = $ed['order_line'] ? ex('sale.order.line', 'read', [$ed['order_line']], ['fields' => ['product_id', 'product_uom_qty', 'discount', 'display_type']]) : [];
        $antes = []; $ahora = [];
        foreach ($viejas as $v) if (!$v['display_type'] && $v['product_id']) { $k = m2o($v['product_id']) . ($v['discount'] >= 99.9 ? ' (regalo)' : ''); $antes[$k] = ($antes[$k] ?? 0) + (float)$v['product_uom_qty']; }
        foreach ($orden as $o) { $k = $p[$o[2]['product_id']]['nombre'] . ($o[2]['discount'] >= 99.9 ? ' (regalo)' : ''); $ahora[$k] = ($ahora[$k] ?? 0) + (float)$o[2]['product_uom_qty']; }
        foreach (array_unique(array_merge(array_keys($antes), array_keys($ahora))) as $k) {
            $a = $antes[$k] ?? 0; $b = $ahora[$k] ?? 0;
            if (abs($a - $b) > 0.0001) $cambios .= '<li>' . e($k) . ': ' . ($a ? (0 + $a) : 'no estaba') . ' → ' . ($b ? (0 + $b) : 'quitado') . '</li>';
        }
        // Re-lee el estado justo antes de escribir, por si facturación la confirmó mientras tanto
        $st = ex('sale.order', 'read', [[(int)$ed['id']]], ['fields' => ['state']]);
        if (!in_array($st[0]['state'] ?? '', ['draft', 'sent'], true)) fail('La oficina acaba de confirmar ' . $editar . '. No se cambió nada; pídale a facturación el cambio.');
        $cmd = array_map(fn($i) => [2, (int)$i, 0], $ed['order_line']);
        $plazo = $contado ? $contadoId : (m2oid($c['property_payment_term_id']) ?: $contadoId);
        ex('sale.order', 'write', [[(int)$ed['id']], ['order_line' => array_merge($cmd, $orden), 'payment_term_id' => $plazo]]);
        $soId = (int)$ed['id'];
    } else {
    $vals = ['partner_id' => (int)$c['id'], 'user_id' => $AUID, 'pricelist_id' => plId($c), 'order_line' => $orden];
    if (m2oid($c['property_payment_term_id'])) $vals['payment_term_id'] = m2oid($c['property_payment_term_id']);
    if ($contado) $vals['payment_term_id'] = $contadoId;
    $u = ex('res.users', 'read', [[$AUID]], ['fields' => ['sale_team_id']]);
    if ($u && m2oid($u[0]['sale_team_id'])) $vals['team_id'] = m2oid($u[0]['sale_team_id']);
    $soId = (int)ex('sale.order', 'create', [$vals]);
    }
    $nota = trim(mb_substr((string)($in['nota'] ?? ''), 0, 1000));
    $msg = ($editar !== '' ? '<b>✏ Cotización CORREGIDA</b> desde la app de ventas por ' . e($ANOM) . '.' . ($cambios ? '<ul>' . $cambios . '</ul>' : ' (sin cambios de cantidades)') :
        'Cotización hecha desde la app de ventas por ' . e($ANOM) . '.') . ($contado ? '<br><b>💵 DE CONTADO</b> (el cliente tiene crédito, pero este pedido es de contado).' : '') . ($nota !== '' ? '<br><b>Nota para alistado:</b> ' . nl2br(e($nota)) : '');
    if ($ajustes) {
        $msg .= '<br><b>⚠ Descuentos, precios o bonificaciones del agente:</b><ul>';
        foreach ($ajustes as $a) if (!empty($a['bonif'])) $msg .= '<li>🎁 <b>Bonificación</b>: ' . e($a['producto']) . ' (cant. ' . e((string)$a['cant']) . ', lista ₡' . number_format($a['lista'], 2) . ' c/u)</li>'; else $msg .= '<li>' . e($a['producto']) . ' (cant. ' . e((string)$a['cant']) . '): lista ₡' . number_format($a['lista'], 2) .
            ($a['precio'] != $a['lista'] ? ' → ₡' . number_format($a['precio'], 2) : '') . ($a['desc'] > 0 ? ' · descuento ' . e((string)$a['desc']) . ' %' : '') . '</li>';
        $msg .= '</ul><b>Motivo:</b> ' . nl2br(e($motivo));
    }
    ex('sale.order', 'message_post', [[$soId]], ['body' => $msg, 'message_type' => 'comment', 'subtype_xmlid' => 'mail.mt_note']);
    $so = ex('sale.order', 'read', [[$soId]], ['fields' => ['name', 'amount_total']]);
    $res = ['ok' => true, 'pedido' => $so[0]['name'], 'total' => $so[0]['amount_total'], 'corregida' => $editar !== '',
         'cotLink' => 'https://' . ($_SERVER['HTTP_HOST'] ?? 'ventas.quimicasarji.com') . '/cot.php?t=' . firmar('cot', $soId, 30),
         'tel' => $c['mobile'] ?: $c['phone'] ?: '', 'correo' => $c['email'] ?: '', 'cliente' => $c['name']];
    if ($ajustes) @file_put_contents(__DIR__ . '/.cache/ajustes.jsonl', json_encode(['fecha' => date('c'), 'agente' => $ANOM, 'pedido' => $so[0]['name'],
        'cliente' => $c['name'], 'total' => $so[0]['amount_total'], 'motivo' => $motivo, 'lineas' => $ajustes], JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);
    if ($fc) @file_put_contents($fc, json_encode($res, JSON_UNESCAPED_UNICODE));
    out($res);

case 'pedidos':
    // Sin cliente: los pedidos del agente de los últimos 45 días. Con cliente (de su cartera): todos los pedidos de ese cliente del último año, los haya hecho quien los haya hecho (9 dic 2026)
    $cid = (int)($in['cliente'] ?? 0);
    if ($cid) {
        cliente($cid);
        $desde = (new DateTime(hoy()))->modify('-365 days')->format('Y-m-d');
        $dom = [['partner_id', 'child_of', $cid], ['date_order', '>=', $desde], ['state', '!=', 'cancel']];
    } else {
        $desde = (new DateTime(hoy()))->modify('-45 days')->format('Y-m-d');
        $dom = [['user_id', '=', $AUID], ['date_order', '>=', $desde]];
    }
    $sos = ex('sale.order', 'search_read', [$dom],
        ['fields' => ['name', 'partner_id', 'date_order', 'amount_total', 'state', 'invoice_status', 'picking_ids', 'user_id'], 'order' => 'date_order desc', 'limit' => $cid ? 60 : 200]);
    $pids = [];
    foreach ($sos as $s) $pids = array_merge($pids, $s['picking_ids']);
    $pk = $pids ? array_column(ex('stock.picking', 'read', [array_values(array_unique($pids))], ['fields' => ['state', 'x_alisto_lock', 'x_esperando_producto', 'picking_type_code']]), null, 'id') : [];
    $res = [];
    foreach ($sos as $s) {
        $e = 'Confirmado';
        if (in_array($s['state'], ['draft', 'sent'], true)) $e = 'Cotización enviada';
        elseif ($s['state'] === 'cancel') $e = 'Cancelado';
        elseif ($s['invoice_status'] === 'invoiced') $e = 'Facturado';
        else {
            $out = array_filter(array_map(fn($i) => $pk[$i] ?? null, $s['picking_ids']), fn($p) => $p && $p['picking_type_code'] === 'outgoing' && $p['state'] !== 'cancel');
            foreach ($out as $p) {
                if ($p['state'] === 'done') $e = 'Alistado';
                elseif ($p['x_esperando_producto']) $e = 'Esperando producto';
                elseif ($p['x_alisto_lock']) $e = 'Alistando';
            }
        }
        $res[] = ['num' => $s['name'], 'cliente' => m2o($s['partner_id']), 'fecha' => $s['date_order'], 'total' => (float)$s['amount_total'], 'estado' => $e, 'vendedor' => m2o($s['user_id'])];
    }
    out(['ok' => true, 'pedidos' => $res]);

case 'pedido':
    $num = trim((string)($in['num'] ?? ''));
    $so = ex('sale.order', 'search_read', [[['name', '=', $num]]],
        ['fields' => ['name', 'partner_id', 'date_order', 'amount_untaxed', 'amount_tax', 'amount_total', 'state', 'invoice_ids', 'create_uid', 'user_id', 'payment_term_id'], 'limit' => 1]);
    if (!$so) fail('Ese pedido no existe.', 404);
    $so = $so[0];
    // Puede verlo si es suyo o si el cliente es de su cartera
    if (m2oid($so['user_id']) !== $AUID) {
        $com = ex('res.partner', 'read', [[m2oid($so['partner_id'])]], ['fields' => ['commercial_partner_id']]);
        $mios = array_flip(array_map('intval', array_column(cartera(), 'id')));
        if (!$com || !isset($mios[m2oid($com[0]['commercial_partner_id'])])) fail('Ese pedido no es de un cliente de su cartera.', 404);
    }
    $ls = ex('sale.order.line', 'search_read', [[['order_id', '=', (int)$so['id']], ['display_type', '=', false]]],
        ['fields' => ['product_id', 'product_uom_qty', 'qty_delivered', 'qty_invoiced', 'price_unit', 'discount', 'price_total'], 'order' => 'sequence asc, id asc']);
    // Se puede corregir si sigue en cotización, es del agente y la hizo la app o el mismo agente en Odoo (10 dic 2026),
    // siempre que no tenga secciones ni notas (esas líneas se perderían)
    $editable = in_array($so['state'], ['draft', 'sent'], true) && m2oid($so['user_id']) === $AUID
        && in_array(m2oid($so['create_uid']), [uid(), $AUID], true)
        && !ex('sale.order.line', 'search_count', [[['order_id', '=', (int)$so['id']], ['display_type', '!=', false]]]);
    $fs = [];
    if ($so['invoice_ids']) {
        $mv = ex('account.move', 'read', [$so['invoice_ids']], ['fields' => ['name', 'move_type', 'state', 'invoice_date', 'amount_total', 'amount_residual', 'payment_state']]);
        $host = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'ventas.quimicasarji.com');
        foreach ($mv as $m) {
            if ($m['state'] !== 'posted' || !in_array($m['move_type'], ['out_invoice', 'out_refund'], true)) continue;
            $fs[] = ['num' => $m['name'], 'nota' => $m['move_type'] === 'out_refund', 'fecha' => $m['invoice_date'], 'total' => (float)$m['amount_total'],
                     'saldo' => (float)$m['amount_residual'], 'pagada' => in_array($m['payment_state'], ['paid', 'in_payment'], true),
                     'link' => $host . '/fac.php?t=' . firmar('fac', (int)$m['id'], 60)];
        }
    }
    $pc = ex('res.partner', 'read', [[m2oid($so['partner_id'])]], ['fields' => ['mobile', 'phone', 'email']])[0] ?? [];
    out(['ok' => true, 'pedido' => ['num' => $so['name'], 'cliente' => m2o($so['partner_id']), 'fecha' => $so['date_order'], 'estado' => $so['state'],
        'editable' => $editable, 'clienteId' => m2oid($so['partner_id']), 'contado' => m2oid($so['payment_term_id']) === (int)($D['contado_term'] ?? 1), 'plazo' => m2o($so['payment_term_id']),
        'sub' => (float)$so['amount_untaxed'], 'iva' => (float)$so['amount_tax'], 'total' => (float)$so['amount_total'],
        'tel' => ($pc['mobile'] ?? '') ?: ($pc['phone'] ?? '') ?: '', 'correo' => ($pc['email'] ?? '') ?: '',
        'cotLink' => $so['state'] === 'cancel' ? '' : 'https://' . ($_SERVER['HTTP_HOST'] ?? 'ventas.quimicasarji.com') . '/cot.php?t=' . firmar('cot', (int)$so['id'], 30)],
        'lineas' => array_map(fn($l) => ['nombre' => preg_replace('/^\[[^\]]*\]\s*/', '', m2o($l['product_id'])), 'cant' => (float)$l['product_uom_qty'],
            'entregado' => (float)$l['qty_delivered'], 'precio' => (float)$l['price_unit'], 'bonif' => $l['discount'] >= 99.9, 'total' => (float)$l['price_total'],
            'pid' => m2oid($l['product_id']), 'desc' => (float)$l['discount']], $ls),
        'facturas' => $fs]);

case 'estado':
    $c = cliente((int)($in['id'] ?? 0));
    $ab = abiertas((int)$c['id']);
    $link = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'ventas.quimicasarji.com') . '/ec.php?t=' . tokenEstado((int)$c['id']);
    $fecha = (new DateTime(hoy()))->format('d/m/Y');
    out(['ok' => true, 'cliente' => ['nombre' => $c['name'], 'tel' => $c['mobile'] ?: $c['phone'] ?: '', 'correo' => $c['email'] ?: '',
         'plazo' => m2o($c['property_payment_term_id']) ?: 'Contado'], 'totales' => $ab['totales'], 'facturas' => $ab['facturas'],
         'link' => $link, 'mensaje' => str_replace('{fecha}', $fecha, $D['mensaje_estado'])]);

case 'meta':
    $meta = (float)($D['metas'][$ANOM] ?? 0);
    $ini = (new DateTime(hoy()))->format('Y-m-01');
    $g = ex('account.invoice.report', 'read_group', [[['invoice_user_id', '=', $AUID], ['state', '=', 'posted'], ['move_type', 'in', ['out_invoice', 'out_refund']],
        ['invoice_date', '>=', $ini], ['invoice_date', '<=', hoy()]], ['price_subtotal'], []], ['lazy' => false]);
    $fact = round((float)($g[0]['price_subtotal'] ?? 0));
    // Vencido de más de 30 días de toda su cartera, hoy y al inicio del mes (foto guardada la primera vez que se consulta en el mes)
    $ids = array_column(cartera(), 'id');
    $corte = (new DateTime(hoy()))->modify('-30 days')->format('Y-m-d');
    $v = $ids ? ex('account.move', 'read_group', [[['commercial_partner_id', 'in', $ids], ['move_type', '=', 'out_invoice'], ['state', '=', 'posted'],
        ['payment_state', 'in', ['not_paid', 'partial']], ['invoice_date_due', '<', $corte]], ['amount_residual'], []], ['lazy' => false]) : [];
    $v30 = round((float)($v[0]['amount_residual'] ?? 0));
    $dir = __DIR__ . '/.metas'; @mkdir($dir, 0700);
    $ff = $dir . '/' . substr($ini, 0, 7) . '-' . $AUID . '.json';
    if (!is_file($ff)) @file_put_contents($ff, json_encode(['v30' => $v30, 'fecha' => hoy()]));
    $foto = json_decode((string)@file_get_contents($ff), true) ?: ['v30' => $v30, 'fecha' => hoy()];
    // Días hábiles (lunes a viernes) que quedan en el mes, contando hoy
    $d = new DateTime(hoy()); $fin = (clone $d)->modify('last day of this month'); $hab = 0;
    while ($d <= $fin) { if ((int)$d->format('N') <= 5) $hab++; $d->modify('+1 day'); }
    out(['ok' => true, 'meta' => $meta, 'bono' => round($meta * $D['bono_pct']), 'bonoMonto' => $D['bono_monto'], 'facturado' => $fact,
         'v30' => $v30, 'v30Inicio' => (float)$foto['v30'], 'fotoFecha' => $foto['fecha'], 'diasHabiles' => $hab]);

default:
    fail('Acción no válida.');
}
