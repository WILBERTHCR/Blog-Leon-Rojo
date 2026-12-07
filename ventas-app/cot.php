<?php
// Cotización / pedido para el cliente (enlace firmado que vence en 30 días). Solo lectura.
declare(strict_types=1);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
require __DIR__ . '/lib.php';
$id = leer('cot', (string)($_GET['t'] ?? ''));
if (!$id) { http_response_code(404); exit('<!doctype html><meta charset="utf-8"><p style="font-family:sans-serif;padding:30px">Este enlace no es válido o ya venció. Escríbanos al WhatsApp ' . e($D['sinpe']) . ' y con gusto se la reenviamos.</p>'); }
$so = ex('sale.order', 'read', [[$id]], ['fields' => ['name', 'partner_id', 'date_order', 'validity_date', 'amount_untaxed', 'amount_tax', 'amount_total', 'state', 'user_id', 'payment_term_id']]);
if (!$so || $so[0]['state'] === 'cancel') { http_response_code(404); exit('<!doctype html><meta charset="utf-8"><p style="font-family:sans-serif;padding:30px">Esta cotización ya no está disponible.</p>'); }
$so = $so[0];
// Primero: el PDF de Odoo con el diseño LEON ROJO (el mismo que sale al imprimir la cotización en Odoo).
$wd = ex('sale.order', 'read', [[$id]], ['fields' => ['write_date']])[0]['write_date'] ?? '';
$dir = __DIR__ . '/.cache/cot2'; if (!is_dir($dir)) @mkdir($dir, 0700, true);
$f = $dir . '/' . $id . '-' . md5((string)$wd) . '.pdf';
if (!is_file($f)) { $pdf = odooPdf('sale.report_saleorder', $id); if ($pdf !== '') @file_put_contents($f, $pdf); }
if (is_file($f)) {
    $cot0 = in_array($so['state'], ['draft', 'sent'], true);
    header('Content-Type: application/pdf');
    header('Content-Disposition: inline; filename="' . ($cot0 ? 'Cotizacion ' : 'Pedido ') . preg_replace('/[^A-Za-z0-9-]/', '', (string)$so['name']) . '.pdf"');
    header('Cache-Control: private, max-age=300');
    readfile($f); exit;
}
// Respaldo si Odoo no pudo generar el PDF: la misma información en una página para guardar como PDF.
$ls = ex('sale.order.line', 'search_read', [[['order_id', '=', $id], ['display_type', '=', false]]],
    ['fields' => ['product_id', 'product_uom_qty', 'price_unit', 'discount', 'price_total'], 'order' => 'sequence asc, id asc']);
$comp = ex('res.company', 'search_read', [[]], ['fields' => ['name', 'phone', 'email'], 'limit' => 1])[0] ?? [];
$cot = in_array($so['state'], ['draft', 'sent'], true);
function col($n) { return '₡' . number_format((float)$n, 2, ',', ' '); }
function fec($d) { return $d ? (new DateTime(substr((string)$d, 0, 10)))->format('d/m/Y') : ''; }
?><!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= $cot ? 'Cotización' : 'Pedido' ?> <?= e($so['name']) ?> · Químicas ARJI</title>
<style>
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:#f4f4f5;color:#161616}
.w{max-width:900px;margin:0 auto;padding:20px}
.hd{background:#161616;color:#fff;border-bottom:5px solid #c8102e;padding:16px 20px;display:flex;align-items:center;gap:14px}
.hd img{height:48px}.hd b{font-size:18px}.hd span{display:block;font-size:13px;opacity:.85}
h1{font-size:24px;margin:18px 0 2px}.sub{color:#555;font-size:14px;margin-bottom:16px}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;font-size:14px}
th{background:#fafafa;text-align:left;color:#555;font-size:12px;text-transform:uppercase;letter-spacing:.5px;padding:10px}
td{padding:10px;border-top:1px solid #eee}td.n,th.n{text-align:right;white-space:nowrap}
.bon{background:#fff3c4;color:#7a4f00;border-radius:8px;padding:1px 7px;font-size:12px;font-weight:700;margin-left:6px}
.tot{background:#fff;border-radius:12px;padding:14px 16px;margin-top:12px;display:flex;flex-direction:column;align-items:flex-end;gap:4px}
.tot b{font-size:22px}.nota{background:#fff;border-radius:12px;padding:14px 16px;margin-top:12px;font-size:14px;line-height:1.5}
.bt{margin:18px 0}.bt button{background:#c8102e;color:#fff;border:0;border-radius:10px;font:inherit;font-weight:700;padding:12px 18px;cursor:pointer}
@media print{.bt{display:none}body{background:#fff}table,.tot,.nota{border:1px solid #ddd}}
</style></head><body>
<div class="hd"><img src="logo.webp" alt="LEON ROJO"><div><b><?= e($comp['name'] ?? 'Químicas ARJI') ?></b><span>Tel. <?= e($comp['phone'] ?? '2250-2064') ?> · WhatsApp <?= e($D['sinpe']) ?> · <?= e($comp['email'] ?? '') ?></span></div></div>
<div class="w">
<h1><?= $cot ? 'Cotización' : 'Pedido' ?> <?= e($so['name']) ?></h1>
<div class="sub"><b><?= e(m2o($so['partner_id'])) ?></b> · <?= fec($so['date_order']) ?> · Agente: <?= e(m2o($so['user_id'])) ?><?= $so['payment_term_id'] ? ' · Plazo: ' . e(m2o($so['payment_term_id'])) : '' ?></div>
<table><tr><th>Producto</th><th class="n">Cantidad</th><th class="n">Precio unit.</th><th class="n">Total con IVA</th></tr>
<?php foreach ($ls as $l): $bon = $l['discount'] >= 99.9; ?>
<tr><td><?= e(preg_replace('/^\[[^\]]*\]\s*/', '', m2o($l['product_id']))) ?><?= $bon ? '<span class="bon">Bonificación</span>' : '' ?></td>
<td class="n"><?= e(rtrim(rtrim(number_format((float)$l['product_uom_qty'], 2, '.', ''), '0'), '.')) ?></td><td class="n"><?= $bon ? col(0) : col($l['price_unit']) ?></td><td class="n"><b><?= col($l['price_total']) ?></b></td></tr>
<?php endforeach; ?></table>
<div class="tot"><span>Subtotal <?= col($so['amount_untaxed']) ?> · IVA <?= col($so['amount_tax']) ?></span><b>Total <?= col($so['amount_total']) ?></b></div>
<div class="nota"><?= $so['validity_date'] ? 'Cotización válida hasta el ' . fec($so['validity_date']) . '. ' : '' ?>Precios en colones, sujetos a disponibilidad de producto. Para confirmar su pedido respóndale a su agente o escríbanos al WhatsApp <?= e($D['sinpe']) ?>.</div>
<div class="bt"><button onclick="window.print()">Guardar como PDF o imprimir</button></div>
</div></body></html>
