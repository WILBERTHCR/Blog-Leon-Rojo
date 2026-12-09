<?php
// Estado de cuenta que el agente le envía al cliente (enlace firmado, vence en 30 días). Solo lectura.
// Diseño igual a la Factura LEON ROJO (8 dic 2026), con las cuentas bancarias y SINPE.
declare(strict_types=1);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
require __DIR__ . '/lib.php';

$pid = leerToken((string)($_GET['t'] ?? ''));
if (!$pid) { http_response_code(404); exit('<!doctype html><meta charset="utf-8"><p style="font-family:sans-serif;padding:30px">Este enlace no es válido o ya venció. Pídale a su agente uno nuevo o escríbanos al WhatsApp ' . e($D['sinpe']) . '.</p>'); }
$cl = ex('res.partner', 'read', [[$pid]], ['fields' => ['name', 'vat', 'ref', 'property_payment_term_id', 'user_id']]);
if (!$cl) { http_response_code(404); exit('No encontrado'); }
$cl = $cl[0];
$ab = abiertas($pid);
$t = $ab['totales'];
function col($n) { return '₡' . number_format((float)$n, 2, ',', ' '); }
function fec($d) { return $d ? (new DateTime($d))->format('d/m/Y') : ''; }
$cuentas = $D['cuentas'] ?? [];
?><!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Estado de cuenta · <?= e($cl['name']) ?></title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:Lato,Arial,Helvetica,sans-serif;background:#ececec;color:#000;font-size:15px}
.hoja{max-width:860px;margin:16px auto;background:#fff;padding:26px 30px;border-radius:6px;box-shadow:0 1px 4px rgba(0,0,0,.12)}
.l{font-size:12px;letter-spacing:2px;color:#a80000;font-weight:bold;text-transform:uppercase}
.enc{display:flex;align-items:center;gap:14px;border-bottom:3px solid #a80000;padding-bottom:10px;margin-bottom:12px;flex-wrap:wrap}
.enc img{height:84px;width:84px;object-fit:contain;border-radius:8px;background:#141414;padding:4px}
.emp{flex:1;min-width:220px}.emp .n{font-size:21px;font-weight:bold}.emp .d{color:#1a1a1a;font-size:12px;line-height:1.5}
.doc{text-align:right;margin-left:auto}.doc .t{font-size:19px;font-weight:bold;margin-top:2px}.doc .f{font-size:13px;color:#1a1a1a}
.fila{display:flex;gap:12px;flex-wrap:wrap}
.cli{flex:1.2;min-width:240px;border:2.5px solid #000;border-radius:8px;padding:8px 12px}
.cli .n{font-size:21px;font-weight:bold;line-height:1.2;margin-top:3px}.cli .d{color:#1a1a1a;font-size:13px;margin-top:3px;line-height:1.5}
.res{flex:1;min-width:240px;border:1px solid #888;border-radius:8px;padding:8px 12px}
.res table{width:100%;font-size:14px;margin-top:3px;border-collapse:collapse}.res td{padding:3px 0}.res td+td{text-align:right;font-weight:bold;white-space:nowrap}
.res .tot td{border-top:2px solid #141414;padding-top:6px;font-size:17px}.res .tot td+td{color:#a80000}
.lin{width:100%;border-collapse:collapse;margin-top:12px}
.lin th{font-size:13px;text-align:right;padding:6px;border-bottom:2px solid #a80000;border-top:1px solid #888}
.lin td{padding:5px 6px;border-bottom:1px solid #aaa;text-align:right;font-size:14px;white-space:nowrap}
.lin th:first-child,.lin td:first-child{text-align:left}
.tag{display:inline-block;white-space:nowrap;border-radius:20px;padding:1px 9px;font-size:12px;font-weight:bold;border:1.5px solid}
.v{color:#a80000;border-color:#a80000}.p{color:#8a5a00;border-color:#8a5a00}.a{color:#1e8a57;border-color:#1e8a57}
.tw{overflow-x:auto}
.pagar{border:1.5px solid #a80000;border-radius:8px;padding:8px 12px;margin-top:14px}
.pagar table{width:100%;font-size:14px;margin-top:3px;border-collapse:collapse}.pagar td{padding:3px 0}.pagar td+td{text-align:right;font-weight:bold;font-family:monospace,Lato,Arial;font-size:14.5px}
.pagar .x{font-size:12px;color:#1a1a1a;margin-top:5px}
.gr{text-align:center;margin-top:14px;font-size:13px;color:#1a1a1a}
.pie{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px;border-top:3px solid #a80000;padding-top:8px;font-size:11px;color:#1a1a1a}
.bt{max-width:860px;margin:0 auto 24px;text-align:center}.bt button{background:#a80000;color:#fff;border:0;border-radius:10px;font:inherit;font-weight:bold;padding:13px 22px;cursor:pointer}
@media (max-width:600px){.hoja{margin:0;border-radius:0;padding:14px}.doc{text-align:left;margin-left:0}.lin .op,.lin .vd{display:none}.lin td,.lin th{font-size:13px;padding:5px 3px}.enc img{height:64px;width:64px}}
@media print{body{background:#fff}.hoja{box-shadow:none;margin:0;max-width:none;padding:0}.bt{display:none}.lin .op,.lin .vd{display:table-cell}}
@page{size:A4;margin:12mm}
</style></head><body>
<div class="hoja">
 <div class="enc">
  <img src="logo.webp" alt="LEON ROJO">
  <div class="emp"><div class="l" style="letter-spacing:3px">Productos LEON ROJO</div><div class="n">QUÍMICAS ARJI WGAC S.A.</div>
   <div class="d">Céd. jurídica 3-101-228722 · Tel. 2250-2064<br>WhatsApp pedidos <?= e($D['sinpe']) ?><br>qarjisa@hotmail.com · www.quimicasarji.com</div></div>
  <div class="doc"><div class="l">Estado de cuenta</div><div class="t">Corte al <?= e((new DateTime(hoy()))->format('d/m/Y')) ?></div></div>
 </div>
 <div class="fila">
  <div class="cli"><div class="l">Cliente</div><div class="n"><?= e($cl['name']) ?></div>
   <div class="d"><?= $cl['vat'] ? 'Céd. ' . e($cl['vat']) . '<br>' : '' ?><?= $cl['ref'] ? 'Código de cliente ' . e($cl['ref']) . '<br>' : '' ?>Condición: <?= e(m2o($cl['property_payment_term_id']) ?: 'Contado') ?><?= m2o($cl['user_id']) ? '<br>Agente: ' . e(m2o($cl['user_id'])) : '' ?></div></div>
  <div class="res"><div class="l">Resumen</div><table>
   <tr><td>Vencido</td><td style="color:#a80000"><?= col($t['vencido']) ?></td></tr>
   <tr><td>Por vencer</td><td><?= col($t['porVencer']) ?></td></tr>
   <?php if ($t['favor'] > 0): ?><tr><td>Notas de crédito a su favor</td><td>− <?= col($t['favor']) ?></td></tr><?php endif; ?>
   <tr class="tot"><td>SALDO TOTAL</td><td><?= col($t['saldo']) ?></td></tr></table></div>
 </div>
 <?php if ($ab['facturas']): ?>
 <div class="tw"><table class="lin"><thead><tr><th>Factura</th><th class="op">Fecha</th><th class="vd">Vence</th><th class="op">Monto</th><th>Saldo</th><th>Estado</th></tr></thead><tbody>
 <?php foreach ($ab['facturas'] as $f): $cls = $f['estado'] === 'Vencida' ? 'v' : ($f['estado'] === 'Por vencer' ? 'p' : 'a'); ?>
 <tr><td><?= e($f['num']) ?></td><td class="op"><?= fec($f['fecha']) ?></td><td class="vd"><?= fec($f['vence']) ?></td><td class="op"><?= col($f['monto']) ?></td><td><b><?= col($f['saldo']) ?></b></td>
 <td><span class="tag <?= $cls ?>"><?= e($f['estado']) ?><?= $f['dias'] > 0 ? ' ' . (int)$f['dias'] . ' d' : '' ?></span></td></tr>
 <?php endforeach; ?></tbody></table></div>
 <?php else: ?><p class="gr" style="font-size:16px">No tiene facturas pendientes. ¡Muchas gracias!</p><?php endif; ?>
 <div class="pagar"><div class="l">Cómo pagar</div><table>
  <?php foreach ($cuentas as $c): ?><tr><td><?= e($c[0]) ?></td><td><?= e($c[1]) ?></td></tr><?php endforeach; ?>
  <tr><td>SINPE Móvil</td><td><?= e($D['sinpe']) ?></td></tr></table>
  <div class="x">Todo a nombre de <b>Químicas ARJI WGAC S.A.</b> · Referencia: <b>número de factura</b> · Comprobante al WhatsApp <b><?= e($D['sinpe']) ?></b></div></div>
 <div class="gr">¡Gracias por preferirnos! · <b style="color:#a80000">LEON ROJO</b></div>
 <div class="pie"><div>San José, Desamparados, Gravilias, 150 m este del cruce de San Miguel y Aserrí, antigua Cartonera, Bodega N.° 2</div><div style="text-align:right"><b style="color:#000">www.quimicasarji.com</b><br>Pedidos <?= e($D['sinpe']) ?></div></div>
</div>
<div class="bt"><button onclick="window.print()">Guardar como PDF o imprimir</button></div>
</body></html>
