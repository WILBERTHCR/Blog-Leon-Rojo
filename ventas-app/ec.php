<?php
// Estado de cuenta que el agente le envía al cliente (enlace firmado, vence en 30 días). Solo lectura.
declare(strict_types=1);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
require __DIR__ . '/lib.php';

$pid = leerToken((string)($_GET['t'] ?? ''));
if (!$pid) { http_response_code(404); exit('<!doctype html><meta charset="utf-8"><p style="font-family:sans-serif;padding:30px">Este enlace no es válido o ya venció. Pídale a su agente uno nuevo o escríbanos al WhatsApp ' . e($D['sinpe']) . '.</p>'); }
$cl = ex('res.partner', 'read', [[$pid]], ['fields' => ['name', 'vat', 'property_payment_term_id']]);
if (!$cl) { http_response_code(404); exit('No encontrado'); }
$cl = $cl[0];
$ab = abiertas($pid);
$t = $ab['totales'];
// Cuentas bancarias de la empresa, tal como están en Odoo
$comp = ex('res.company', 'search_read', [[]], ['fields' => ['name', 'partner_id', 'phone', 'email', 'vat'], 'limit' => 1])[0] ?? [];
$bancos = $comp ? ex('res.partner.bank', 'search_read', [[['partner_id', '=', m2oid($comp['partner_id'])]]], ['fields' => ['acc_number', 'bank_id', 'currency_id']]) : [];
function col($n) { return '₡' . number_format((float)$n, 2, ',', ' '); }
function fec($d) { return $d ? (new DateTime($d))->format('d/m/Y') : ''; }
?><!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Estado de cuenta · <?= e($cl['name']) ?></title>
<style>
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:#f4f4f5;color:#161616}
.w{max-width:900px;margin:0 auto;padding:20px}
.hd{background:#161616;color:#fff;border-bottom:5px solid #c8102e;padding:16px 20px;display:flex;align-items:center;gap:14px}
.hd img{height:48px}.hd b{font-size:18px}.hd span{display:block;font-size:13px;opacity:.85}
h1{font-size:24px;margin:18px 0 2px}.sub{color:#555;font-size:14px;margin-bottom:16px}
.k{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:16px}
.k div{background:#fff;border-radius:12px;padding:12px 14px}.k small{display:block;color:#555;font-weight:600;font-size:13px}.k strong{font-size:20px}
.k .neg{background:#161616;color:#fff}.k .neg small{color:#ccc}.rojo{color:#9f1239}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;font-size:14px}
th{background:#fafafa;text-align:left;color:#555;font-size:12px;text-transform:uppercase;letter-spacing:.5px;padding:10px}
td{padding:10px;border-top:1px solid #eee}td.n,th.n{text-align:right;white-space:nowrap}
.tag{font-weight:700;font-size:12px;border-radius:12px;padding:3px 9px;white-space:nowrap}
.v{background:#fdecee;color:#9f1239}.p{background:#fff1e0;color:#8a4b00}.a{background:#e6f4ea;color:#14632f}
.pago{background:#fff;border-radius:12px;padding:14px 16px;margin-top:16px;font-size:14px;line-height:1.5}
.bt{margin:18px 0;display:flex;gap:10px}.bt button{background:#c8102e;color:#fff;border:0;border-radius:10px;font:inherit;font-weight:700;padding:12px 18px;cursor:pointer}
@media print{.bt{display:none}body{background:#fff}.k div,table,.pago{border:1px solid #ddd}}
</style></head><body>
<div class="hd"><img src="logo.webp" alt="LEON ROJO"><div><b><?= e($comp['name'] ?? 'Químicas ARJI') ?></b><span>Tel. <?= e($comp['phone'] ?? '2250-2064') ?> · <?= e($comp['email'] ?? '') ?></span></div></div>
<div class="w">
<h1>Estado de cuenta</h1>
<div class="sub"><b><?= e($cl['name']) ?></b><?= $cl['vat'] ? ' · Céd. ' . e($cl['vat']) : '' ?> · Corte al <?= e((new DateTime(hoy()))->format('d/m/Y')) ?> · <?= e(m2o($cl['property_payment_term_id']) ?: 'Contado') ?></div>
<div class="k">
<div class="neg"><small>Saldo total</small><strong><?= col($t['saldo']) ?></strong></div>
<div><small>Vencido</small><strong class="rojo"><?= col($t['vencido']) ?></strong></div>
<div><small>Por vencer</small><strong><?= col($t['porVencer']) ?></strong></div>
<?php if ($t['favor'] > 0): ?><div><small>Notas de crédito a su favor</small><strong><?= col($t['favor']) ?></strong></div><?php endif; ?>
</div>
<?php if ($ab['facturas']): ?>
<table><tr><th>Factura</th><th>Fecha</th><th>Vence</th><th class="n">Monto</th><th class="n">Saldo</th><th>Estado</th></tr>
<?php foreach ($ab['facturas'] as $f): $cls = $f['estado'] === 'Vencida' ? 'v' : ($f['estado'] === 'Por vencer' ? 'p' : 'a'); ?>
<tr><td><?= e($f['num']) ?></td><td><?= fec($f['fecha']) ?></td><td><?= fec($f['vence']) ?></td><td class="n"><?= col($f['monto']) ?></td><td class="n"><b><?= col($f['saldo']) ?></b></td>
<td><span class="tag <?= $cls ?>"><?= e($f['estado']) ?><?= $f['dias'] > 0 ? ' · ' . (int)$f['dias'] . ' días' : '' ?></span></td></tr>
<?php endforeach; ?></table>
<?php else: ?><p class="pago">No tiene facturas pendientes. ¡Muchas gracias!</p><?php endif; ?>
<div class="pago"><b>Formas de pago</b><br>SINPE Móvil: <?= e($D['sinpe']) ?> (a nombre de la empresa)<br>
<?php foreach ($bancos as $b): ?><?= e(m2o($b['bank_id']) ?: 'Cuenta') ?>: <?= e($b['acc_number']) ?><?= $b['currency_id'] ? ' (' . e(m2o($b['currency_id'])) . ')' : '' ?><br><?php endforeach; ?>
Por favor envíenos el comprobante al WhatsApp <?= e($D['sinpe']) ?>.</div>
<div class="bt"><button onclick="window.print()">Guardar como PDF o imprimir</button></div>
</div></body></html>
