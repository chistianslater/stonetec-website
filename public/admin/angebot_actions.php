<?php
// POST-Endpunkte der Angebotsseiten (JSON). Nur angemeldet, nur POST, nur mit CSRF-Token.
//   action=extract       pdf=<Datei>                → Formularfelder + Prüfhinweise
//   action=save          payload=<JSON> [id]        → neues Angebot bzw. Änderung
//   action=delete        id
//   action=bild_add      id, paket, bilder[]=<Datei>
//   action=bild_delete   id, datei
//   action=save_pakete   payload=<JSON Liste>

declare(strict_types=1);

require __DIR__ . '/auth.php';
require __DIR__ . '/imaging.php';
require __DIR__ . '/angebot_extract.php';
require __DIR__ . '/angebot_view.php';

// PHP-Meldungen gehören ins Log, sonst machen sie die JSON-Antwort unlesbar.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

admin_start_session();

/** JSON-Antwort und Ende. */
function ang_respond(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (!admin_is_logged_in()) {
    ang_respond(401, ['ok' => false, 'message' => 'Bitte neu anmelden.']);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    ang_respond(405, ['ok' => false, 'message' => 'Nur POST erlaubt.']);
}
// Ist der Upload größer als post_max_size, verwirft PHP alle Felder — auch das Token.
if ($_POST === [] && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
    ang_respond(413, ['ok' => false, 'message' => 'Der Upload ist zu groß für den Server. Bitte weniger oder kleinere Dateien.']);
}
if (!admin_check_csrf($_POST['csrf'] ?? null)) {
    ang_respond(403, ['ok' => false, 'message' => 'Ungültiges Formular-Token. Bitte die Seite neu laden.']);
}
$cfg = admin_config();
// Die Session-Sperre freigeben, damit ein langes Auslesen den Admin nicht blockiert.
session_write_close();

/** Nutzlast als Array, sonst Fehlerantwort. */
function ang_payload(): array
{
    $raw = $_POST['payload'] ?? '';
    $data = is_string($raw) && strlen($raw) <= 200000 ? json_decode($raw, true) : null;
    if (!is_array($data)) {
        ang_respond(422, ['ok' => false, 'message' => 'Ungültige Daten.']);
    }
    return $data;
}

function ang_angebot(): array
{
    $angebot = angebot_read($_POST['id'] ?? null);
    if ($angebot === null) {
        ang_respond(404, ['ok' => false, 'message' => 'Angebot nicht gefunden.']);
    }
    return $angebot;
}

$aktion = (string) ($_POST['action'] ?? '');

if ($aktion === 'extract') {
    $datei = $_FILES['pdf'] ?? null;
    if (!is_array($datei) || ($datei['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file($datei['tmp_name'])) {
        ang_respond(422, ['ok' => false, 'message' => 'Die PDF-Datei kam nicht an. Ist sie größer als erlaubt?']);
    }
    if ((int) $datei['size'] > ANGEBOT_PDF_MAX_BYTES) {
        ang_respond(422, ['ok' => false, 'message' => 'Die PDF-Datei ist größer als 20 MB.']);
    }
    @set_time_limit(300);
    $ergebnis = angebot_extract_pdf((string) file_get_contents($datei['tmp_name']), lead_env('ANTHROPIC_API_KEY', $cfg));
    if (!$ergebnis['ok']) {
        ang_respond(422, ['ok' => false, 'message' => $ergebnis['error']]);
    }
    ang_respond(200, ['ok' => true, 'message' => 'Ausgelesen. Bitte alles prüfen.', 'felder' => $ergebnis['felder'], 'warnungen' => $ergebnis['warnungen']]);
}

if ($aktion === 'save') {
    $payload = ang_payload();
    $id = (string) ($_POST['id'] ?? '');
    // Unter Sperre neu lesen, damit parallel hochgeladene Bilder erhalten bleiben.
    [$status, $antwort] = angebot_mit_sperre(function () use ($payload, $id): array {
        $bestehend = $id === '' ? null : angebot_read($id);
        if ($id !== '' && $bestehend === null) {
            return [404, ['ok' => false, 'message' => 'Angebot nicht gefunden.']];
        }
        [$angebot, $errors] = angebot_build($payload, time(), $bestehend);
        if ($angebot === null) {
            return [422, ['ok' => false, 'message' => 'Bitte prüfen: ' . implode(', ', angebot_fehlernamen($errors)) . '.', 'errors' => $errors]];
        }
        if (!angebot_save($angebot)) {
            return [500, ['ok' => false, 'message' => 'Speichern fehlgeschlagen. Bitte erneut versuchen.']];
        }
        return [200, ['ok' => true, 'message' => $bestehend ? 'Änderungen gespeichert.' : 'Angebotsseite ist online.', 'id' => $angebot['id']]];
    });
    ang_respond($status, $status === 200 ? $antwort + ['liste' => angebot_admin_list()] : $antwort);
}

if ($aktion === 'delete') {
    if (!angebot_mit_sperre(fn(): bool => angebot_delete($_POST['id'] ?? null))) {
        ang_respond(404, ['ok' => false, 'message' => 'Nicht gefunden.']);
    }
    ang_respond(200, ['ok' => true, 'message' => 'Gelöscht.', 'liste' => angebot_admin_list()]);
}

if ($aktion === 'bild_add') {
    $angebot = ang_angebot();
    $paket = (string) ($_POST['paket'] ?? '');
    if ($paket !== '' && !in_array($paket, array_column($angebot['varianten'], 'name'), true)) {
        ang_respond(422, ['ok' => false, 'message' => 'Unbekanntes Paket.']);
    }
    $dateien = $_FILES['bilder'] ?? null;
    if (!is_array($dateien) || !is_array($dateien['tmp_name'] ?? null)) {
        ang_respond(422, ['ok' => false, 'message' => 'Bitte mindestens ein Bild wählen.']);
    }
    @set_time_limit(120);
    $frei = ANGEBOT_MAX_BILDER - count($angebot['bilder'] ?? []);
    $neue = [];
    $probleme = [];
    // Erst umrechnen (dauert), danach kurz sperren und nur die Bildliste ergänzen.
    foreach ($dateien['tmp_name'] as $i => $tmp) {
        if (count($neue) >= $frei) {
            $probleme[] = 'Höchstens ' . ANGEBOT_MAX_BILDER . ' Bilder je Angebot.';
            break;
        }
        if (($dateien['error'][$i] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file($tmp)) {
            $probleme[] = 'Ein Bild kam nicht an.';
            continue;
        }
        $ergebnis = imaging_process($tmp, angebot_bild_dir($angebot['id']));
        if (!$ergebnis['ok']) {
            $probleme[] = $ergebnis['error'];
            continue;
        }
        $neue[] = ['datei' => $ergebnis['file'], 'paket' => $paket];
    }
    if ($neue !== []) {
        $status = angebot_mit_sperre(fn(): string => angebot_bilder_anhaengen($angebot['id'], $neue));
        if ($status === 'weg') {
            ang_respond(404, ['ok' => false, 'message' => 'Das Angebot wurde inzwischen gelöscht.']);
        }
        if ($status !== 'ok') {
            ang_respond(500, ['ok' => false, 'message' => 'Speichern fehlgeschlagen.']);
        }
    }
    $neu = count($neue);
    $text = $neu . ($neu === 1 ? ' Bild' : ' Bilder') . ' hinzugefügt.';
    ang_respond($neu > 0 ? 200 : 422, ['ok' => $neu > 0, 'message' => trim($text . ' ' . implode(' ', array_unique($probleme))), 'liste' => angebot_admin_list()]);
}

if ($aktion === 'bild_delete') {
    $id = (string) ang_angebot()['id'];
    $datei = (string) ($_POST['datei'] ?? '');
    $status = angebot_mit_sperre(fn(): string => angebot_bild_entfernen($id, $datei));
    if ($status === 'weg') {
        ang_respond(404, ['ok' => false, 'message' => 'Bild nicht gefunden.']);
    }
    if ($status !== 'ok') {
        ang_respond(500, ['ok' => false, 'message' => 'Speichern fehlgeschlagen.']);
    }
    ang_respond(200, ['ok' => true, 'message' => 'Bild gelöscht.', 'liste' => angebot_admin_list()]);
}

if ($aktion === 'save_pakete') {
    if (!angebot_pakete_write(ang_payload())) {
        ang_respond(500, ['ok' => false, 'message' => 'Speichern fehlgeschlagen.']);
    }
    ang_respond(200, ['ok' => true, 'message' => 'Paketbeschreibungen gespeichert.', 'pakete' => angebot_pakete_read()]);
}

ang_respond(400, ['ok' => false, 'message' => 'Unbekannte Aktion.']);
