<?php
// Öffentlicher Lesezugriff auf einen freigegebenen Preisrahmen:
//   GET /api/preisrahmen.php?id=<16 Zeichen hex>
// Liefert nur kundentaugliche Felder (siehe preisrahmen_public_view). Nach Ablauf der
// Gültigkeit ohne Preise. Die ID ist zufällig und nicht erratbar; Seiten werden nicht indexiert.

declare(strict_types=1);

require __DIR__ . '/preisrahmen_store.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Nur GET erlaubt.']);
    exit;
}

$result = preisrahmen_api_response($_GET['id'] ?? null, time());
http_response_code($result['status']);
echo json_encode($result['body'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
