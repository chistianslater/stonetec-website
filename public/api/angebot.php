<?php
// Öffentlicher Lesezugriff auf eine digitale Angebotsseite:
//   GET /api/angebot.php?id=<32 Zeichen hex>
// Liefert nur die Felder für die Kundenseite (siehe angebot_public_view). Nach Ablauf
// der Gültigkeit ohne Preise. Die ID ist zufällig; die Seiten werden nicht indexiert.

declare(strict_types=1);

require __DIR__ . '/angebot_store.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Nur GET erlaubt.']);
    exit;
}

angebot_aufraeumen(time());
$result = angebot_api_response($_GET['id'] ?? null, time());
http_response_code($result['status']);
echo json_encode($result['body'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
