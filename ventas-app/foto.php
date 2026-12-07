<?php
// Foto de un producto tal como está en Odoo (solo lectura, con copia guardada 7 días).
declare(strict_types=1);
require __DIR__ . '/lib.php';
$id = (int)($_GET['id'] ?? 0);
if ($id <= 0) { http_response_code(404); exit; }
$dir = __DIR__ . '/.cache/img'; if (!is_dir($dir)) @mkdir($dir, 0700, true);
$f = $dir . '/' . $id;
if (!is_file($f) || filemtime($f) < time() - 7 * 86400) {
    $r = ex('product.product', 'read', [[$id]], ['fields' => ['image_256', 'sale_ok']]);
    $img = ($r && $r[0]['sale_ok'] && $r[0]['image_256']) ? base64_decode((string)$r[0]['image_256']) : '';
    @file_put_contents($f, $img);
}
$img = (string)@file_get_contents($f);
if ($img === '') { http_response_code(404); exit; }
$tipo = (new finfo(FILEINFO_MIME_TYPE))->buffer($img) ?: 'image/png';
if (!str_starts_with($tipo, 'image/') || str_contains($tipo, 'svg')) { http_response_code(404); exit; }
header('Content-Type: ' . $tipo);
header('Cache-Control: public, max-age=86400');
header('X-Content-Type-Options: nosniff');
echo $img;
