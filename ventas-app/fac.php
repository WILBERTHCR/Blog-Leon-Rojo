<?php
// Factura LEON ROJO en PDF para el cliente (enlace firmado que vence en 60 días). Solo lectura.
declare(strict_types=1);
require __DIR__ . '/lib.php';
$id = leer('fac', (string)($_GET['t'] ?? ''));
if (!$id) { http_response_code(404); header('Content-Type: text/html; charset=utf-8'); exit('<p style="font-family:sans-serif;padding:30px">Este enlace no es válido o ya venció. Escríbanos al WhatsApp ' . e($D['sinpe']) . ' y con gusto se la reenviamos.</p>'); }
$m = ex('account.move', 'read', [[$id]], ['fields' => ['name', 'move_type', 'state']]);
if (!$m || $m[0]['state'] !== 'posted' || !in_array($m[0]['move_type'], ['out_invoice', 'out_refund'], true)) { http_response_code(404); exit('No disponible'); }
$dir = __DIR__ . '/.cache/fac3'; if (!is_dir($dir)) @mkdir($dir, 0700, true);
$f = $dir . '/' . $id . '.pdf';
if (!is_file($f) || filemtime($f) < time() - 86400) {
    $pdf = odooPdf('account.report_invoice_with_payments', $id);
    if ($pdf === '') { http_response_code(502); header('Content-Type: text/html; charset=utf-8'); exit('<p style="font-family:sans-serif;padding:30px">No se pudo generar la factura en este momento. Intente de nuevo en unos minutos.</p>'); }
    @file_put_contents($f, $pdf);
}
header('Content-Type: application/pdf');
header('Content-Disposition: inline; filename="Factura ' . preg_replace('/[^A-Za-z0-9-]/', '', (string)$m[0]['name']) . '.pdf"');
header('Cache-Control: private, max-age=600');
header('X-Robots-Tag: noindex, nofollow');
readfile($f);
