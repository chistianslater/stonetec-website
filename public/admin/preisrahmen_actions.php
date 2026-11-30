<?php
// POST-Endpunkte der Preisrahmen-Kalkulationshilfe (JSON).
// Nur angemeldet, nur POST, nur mit gültigem CSRF-Token.
//   action=save_params  payload=<JSON Stellschrauben>
//   action=create       payload=<JSON Freigabe>   → neuer Preisrahmen + Link
//   action=delete       id=<16 hex>

declare(strict_types=1);

require __DIR__ . '/auth.php';
require __DIR__ . '/../api/preisrahmen_store.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

admin_start_session();

/** JSON-Antwort und Ende. */
function pr_respond(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (!admin_is_logged_in()) {
    pr_respond(401, ['ok' => false, 'message' => 'Bitte neu anmelden.']);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    pr_respond(405, ['ok' => false, 'message' => 'Nur POST erlaubt.']);
}
if (!admin_check_csrf($_POST['csrf'] ?? null)) {
    pr_respond(403, ['ok' => false, 'message' => 'Ungültiges Formular-Token. Bitte die Seite neu laden.']);
}

/** Nutzlast als Array, sonst Fehlerantwort. */
function pr_payload(): array
{
    $raw = $_POST['payload'] ?? '';
    $data = is_string($raw) && strlen($raw) <= 50000 ? json_decode($raw, true) : null;
    if (!is_array($data)) {
        pr_respond(422, ['ok' => false, 'message' => 'Ungültige Daten.']);
    }
    return $data;
}

function pr_list(): array
{
    $now = time();
    return array_map(fn(array $s): array => preisrahmen_public_view($s, $now), preisrahmen_list($now));
}

$aktion = (string) ($_POST['action'] ?? '');

if ($aktion === 'save_params') {
    $errors = preisrahmen_params_write(pr_payload());
    if ($errors !== []) {
        pr_respond(422, ['ok' => false, 'message' => 'Nicht gespeichert: Werte außerhalb des erlaubten Bereichs.', 'errors' => $errors]);
    }
    pr_respond(200, ['ok' => true, 'message' => 'Stellschrauben gespeichert.']);
}

if ($aktion === 'create') {
    [$snapshot, $errors] = preisrahmen_build_snapshot(pr_payload(), time());
    if ($snapshot === null) {
        $felder = ['name' => 'Anrede', 'raeume' => 'Räume', 'flaeche_m2' => 'Fläche', 'pakete' => 'Spannen', 'gueltig_tage' => 'Gültigkeit'];
        $namen = array_map(fn(string $e): string => $felder[$e] ?? $e, $errors);
        pr_respond(422, ['ok' => false, 'message' => 'Bitte prüfen: ' . implode(', ', $namen) . '.', 'errors' => $errors]);
    }
    if (!preisrahmen_save($snapshot)) {
        pr_respond(500, ['ok' => false, 'message' => 'Speichern fehlgeschlagen. Bitte erneut versuchen.']);
    }
    pr_respond(200, ['ok' => true, 'message' => 'Preisrahmen freigegeben.', 'id' => $snapshot['id'], 'liste' => pr_list()]);
}

if ($aktion === 'delete') {
    if (!preisrahmen_delete($_POST['id'] ?? null)) {
        pr_respond(404, ['ok' => false, 'message' => 'Nicht gefunden.']);
    }
    pr_respond(200, ['ok' => true, 'message' => 'Gelöscht.', 'liste' => pr_list()]);
}

pr_respond(400, ['ok' => false, 'message' => 'Unbekannte Aktion.']);
