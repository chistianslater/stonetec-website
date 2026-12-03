<?php
// Bild-Passthrough für die Visualisierungen einer Angebotsseite:
//   GET /api/angebot_bild.php?id=<32 hex>&f=<8 hex>.webp
// Die Dateien liegen außerhalb von public_html. Ausgeliefert wird nur, was im
// Angebot verzeichnet ist — gelöschte Bilder und fremde Pfade ergeben 404.

declare(strict_types=1);

require __DIR__ . '/angebot_store.php';

$pfad = angebot_bild_pfad($_GET['id'] ?? null, $_GET['f'] ?? null);
if ($pfad === null) {
    http_response_code(404);
    exit;
}

header('Content-Type: ' . (str_ends_with($pfad, '.webp') ? 'image/webp' : 'image/jpeg'));
header('Cache-Control: private, max-age=86400');
header('X-Robots-Tag: noindex, nofollow, noimageindex');
header('X-Content-Type-Options: nosniff');
header('Content-Length: ' . filesize($pfad));
readfile($pfad);
