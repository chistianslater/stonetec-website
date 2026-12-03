<?php
// Paketwahl von der Angebotsseite:
//   POST /api/angebot_wahl.php  (JSON: id, paket, telefon?, nachricht?)
// Unverbindlich: speichert die Wahl am Angebot und schickt StoneTec eine Mail.
// Bewusst NICHT über lead.php: kein neues Hero-Projekt, keine Ads-Conversion —
// der Kunde ist längst im System.

declare(strict_types=1);

require __DIR__ . '/angebot_store.php';
require __DIR__ . '/lead_journal.php'; // lead_load_config(), lead_env()

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');

/** JSON-Antwort und Ende. */
function angebot_wahl_antwort(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    angebot_wahl_antwort(405, ['ok' => false, 'error' => 'Nur POST erlaubt.']);
}
// Nur JSON: ein fremdes HTML-Formular kann diesen Content-Type nicht ohne CORS senden.
if (!str_starts_with(strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? '')), 'application/json')) {
    angebot_wahl_antwort(415, ['ok' => false, 'error' => 'Ungültige Anfrage.']);
}
$raw = (string) file_get_contents('php://input', false, null, 0, 8000);
$data = json_decode($raw, true);
if (!is_array($data)) {
    angebot_wahl_antwort(400, ['ok' => false, 'error' => 'Ungültige Anfrage.']);
}

$cfg = lead_load_config();
$result = angebot_wahl_response($data, time(), function (array $angebot, array $eintrag) use ($cfg): bool {
    $an = lead_env('ANGEBOT_EMAIL', $cfg) ?: lead_env('LEAD_FALLBACK_EMAIL', $cfg);
    if (filter_var($an, FILTER_VALIDATE_EMAIL) === false) {
        error_log('[angebot] ANGEBOT_EMAIL / LEAD_FALLBACK_EMAIL fehlt');
        return false;
    }
    // Feste Basis-URL statt Host-Header: der ist vom Aufrufer steuerbar.
    $siteUrl = (string) (lead_env('SITE_URL', $cfg) ?: 'https://stonetec-bocholt.de');
    $betreff = 'Paketwahl ' . $eintrag['paket'] . ' · Angebot ' . $angebot['angebotsnummer'];
    $headers = implode("\r\n", [
        'From: StoneTec Website <noreply@stonetec-bocholt.de>',
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
    ]);
    return @mail($an, '=?UTF-8?B?' . base64_encode($betreff) . '?=', angebot_wahl_mailtext($angebot, $eintrag, $siteUrl), $headers);
});

angebot_wahl_antwort($result['status'], $result['body']);
