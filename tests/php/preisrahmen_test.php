<?php
// Einfacher Test ohne Framework: php tests/php/preisrahmen_test.php
// Beendet mit Exit-Code 1 bei der ersten fehlgeschlagenen Prüfung.
declare(strict_types=1);

$dir = sys_get_temp_dir() . '/preisrahmen-test-' . bin2hex(random_bytes(4));
putenv('PREISRAHMEN_DIR=' . $dir);
require __DIR__ . '/../../public/api/preisrahmen_store.php';

function check(bool $cond, string $label): void
{
    if (!$cond) {
        fwrite(STDERR, "FAIL: $label\n");
        exit(1);
    }
    echo "ok - $label\n";
}

$now = 1_800_000_000;

// ─── Stellschrauben ───────────────────────────────────────────
$p = preisrahmen_params_read();
check($p['rate'] === 95 && $p['lo'] === 0.85, 'Startwerte ohne Datei');
check(preisrahmen_validate_params($p) === [], 'Startwerte gültig');
check(in_array('lo', preisrahmen_validate_params(array_merge($p, ['lo' => 9.85])), true), 'Untergrenze 9,85 abgelehnt');
check(in_array('hFmt.xxl', preisrahmen_validate_params(array_replace_recursive($p, ['hFmt' => ['xxl' => 'x']])), true), 'Text statt Zahl abgelehnt');
check(preisrahmen_params_write(array_merge($p, ['rate' => 100])) === [], 'Speichern gültiger Werte');
check(preisrahmen_params_read()['rate'] === 100, 'gespeicherter Stundensatz wird gelesen');
check(preisrahmen_params_write(array_merge($p, ['hi' => 0.5])) !== [], 'ungültige Werte werden nicht gespeichert');
check(preisrahmen_params_read()['rate'] === 100, 'nach Ablehnung bleibt der alte Stand');
file_put_contents(preisrahmen_dir() . '/params.json', '{kaputt');
check(preisrahmen_params_read()['rate'] === 95, 'kaputte Datei → Startwerte');

// ─── Snapshot bauen ───────────────────────────────────────────
$input = [
    'name' => "Linda & Max\x07",
    'projekt' => 'Bad und Gäste-WC',
    'empfehlung' => 'signature',
    'ansprechpartner' => 'Tim Dunkerbeck',
    'gueltig_tage' => 28,
    'raeume' => [['typ' => 'bad', 'm2' => 37.5], ['typ' => 'gwc', 'm2' => 12.2]],
    'flaeche_m2' => 49.7,
    'format' => 'gross',
    'material' => 'gehoben',
    'extras' => ['gehrung'],
    'pakete' => [
        'pur' => ['von' => 12000, 'bis' => 17000],
        'signature' => ['von' => 16000, 'bis' => 23000],
        'masterpiece' => ['von' => 22000, 'bis' => 32000],
    ],
    // interne Werte, die NIE in den Snapshot dürfen
    'rate' => 95, 'hours' => 120, 'mid' => 17000,
];
[$snap, $err] = preisrahmen_build_snapshot($input, $now);
check($err === [] && is_array($snap), 'gültiger Snapshot');
check(preisrahmen_valid_id($snap['id']), 'ID ist 16 Zeichen hex');
check($snap['kunde'] === 'Linda & Max', 'Steuerzeichen entfernt');
check(!isset($snap['rate']) && !isset($snap['hours']) && !isset($snap['mid']), 'keine internen Werte im Snapshot');
check($snap['gueltig_bis'] === gmdate('Y-m-d', $now + 28 * 86400), 'Gültigkeit 28 Tage');

[, $err] = preisrahmen_build_snapshot(array_merge($input, ['name' => '']), $now);
check(in_array('name', $err, true), 'Name fehlt → Fehler');
[, $err] = preisrahmen_build_snapshot(array_merge($input, ['empfehlung' => 'gold']), $now);
check(in_array('empfehlung', $err, true), 'unbekanntes Paket → Fehler');
[, $err] = preisrahmen_build_snapshot(array_merge($input, ['raeume' => [['typ' => 'keller', 'm2' => 5]]]), $now);
check(in_array('raeume', $err, true), 'unbekannte Raumart → Fehler');
$verdreht = $input;
$verdreht['pakete']['signature'] = ['von' => 30000, 'bis' => 20000];
[, $err] = preisrahmen_build_snapshot($verdreht, $now);
check(in_array('pakete', $err, true), 'Spanne von > bis → Fehler');
[, $err] = preisrahmen_build_snapshot(array_merge($input, ['gueltig_tage' => 400]), $now);
check(in_array('gueltig_tage', $err, true), 'Gültigkeit über 90 Tage → Fehler');

// ─── Speichern, Lesen, öffentliche Sicht ──────────────────────
check(preisrahmen_save($snap), 'Snapshot gespeichert');
$gelesen = preisrahmen_read($snap['id']);
check($gelesen !== null && $gelesen['kunde'] === 'Linda & Max', 'Snapshot gelesen');
check(preisrahmen_read('../params') === null, 'Pfad-Trick abgewiesen');
check(preisrahmen_read('0123456789abcdef') === null, 'unbekannte ID → null');

$view = preisrahmen_public_view($gelesen, $now + 86400);
check($view['abgelaufen'] === false, 'nicht abgelaufen');
check($view['pakete']['signature']['von'] === 16000, 'Spanne öffentlich');
check($view['format'] === 'Groß' && $view['material'] === 'Gehoben', 'Bezeichnungen statt Schlüssel');
check($view['raeume'][0]['label'] === 'Badezimmer', 'Raumbezeichnung');
check($view['extras'] === ['Gehrungskanten'], 'Extras als Text');
check($view['anrede'] === 'du', 'ohne Angabe: Anrede du');
check($view['bild'] === 'bad-hell', 'ohne Angabe: Bild nach Raumart (Bad)');

// ─── Anrede und Bild ──────────────────────────────────────────
[$ihr, $err] = preisrahmen_build_snapshot(array_merge($input, ['anrede' => 'ihr', 'bild' => 'pool']), $now);
check($err === [] && $ihr['anrede'] === 'ihr' && $ihr['bild'] === 'pool', 'Anrede ihr und erlaubtes Bild übernommen');
[, $err] = preisrahmen_build_snapshot(array_merge($input, ['anrede' => 'Sie']), $now);
check(in_array('anrede', $err, true), 'unbekannte Anrede → Fehler');
[, $err] = preisrahmen_build_snapshot(array_merge($input, ['bild' => '../../etc/passwd']), $now);
check(in_array('bild', $err, true), 'Bild außerhalb der Liste → Fehler');
[, $err] = preisrahmen_build_snapshot(array_merge($input, ['bild' => ['bad-hell']]), $now);
check(in_array('bild', $err, true), 'Bild als Array → Fehler');
[$terr, $err] = preisrahmen_build_snapshot(array_merge($input, ['raeume' => [['typ' => 'terrasse', 'm2' => 40]]]), $now);
check($err === [] && $terr['bild'] === 'terrasse', 'Standardbild nach Raumart Terrasse');
$altSnapshot = $gelesen;
unset($altSnapshot['anrede'], $altSnapshot['bild']);
$altView = preisrahmen_public_view($altSnapshot, $now + 86400);
check($altView['anrede'] === 'du' && $altView['bild'] === 'bad-hell', 'alter Snapshot ohne Felder → du und Standardbild');
$kaputt = array_merge($gelesen, ['anrede' => 'xx', 'bild' => 'javascript:']);
$kaputtView = preisrahmen_public_view($kaputt, $now + 86400);
check($kaputtView['anrede'] === 'du' && $kaputtView['bild'] === 'bad-hell', 'manipulierte Felder → sichere Werte');

$json = json_encode($view);
check(!str_contains($json, '"rate"') && !str_contains($json, '"hours"') && !str_contains($json, '"mid"'), 'keine internen Felder in der Ausgabe');

$abgelaufen = preisrahmen_public_view($gelesen, $now + 40 * 86400);
check($abgelaufen['abgelaufen'] === true, 'nach Ablauf abgelaufen');
check(!isset($abgelaufen['pakete']) && !isset($abgelaufen['raeume']), 'abgelaufen → keine Preise');
check($abgelaufen['kunde'] === 'Linda & Max', 'abgelaufen → Name bleibt für die Ansprache');

// ─── Liste, Bereinigung, Löschen ──────────────────────────────
[$alt] = preisrahmen_build_snapshot($input, $now - 200 * 86400);
preisrahmen_save($alt);
$liste = preisrahmen_list($now);
check(count($liste) === 1 && $liste[0]['id'] === $snap['id'], 'Snapshot älter als 180 Tage wird beim Laden gelöscht');
check(preisrahmen_read($alt['id']) === null, 'alter Snapshot ist weg');
check(preisrahmen_delete($snap['id']), 'Löschen');
check(preisrahmen_list($now) === [], 'Liste danach leer');
check(preisrahmen_delete('nicht-gueltig') === false, 'Löschen mit ungültiger ID abgewiesen');


// ─── Öffentlicher Endpunkt ────────────────────────────────────
check(preisrahmen_api_response('x', $now)['status'] === 400, 'API: ungültige ID → 400');
check(preisrahmen_api_response(['a'], $now)['status'] === 400, 'API: Array statt ID → 400');
check(preisrahmen_api_response('0123456789abcdef', $now)['status'] === 404, 'API: unbekannt → 404');
[$apiSnap] = preisrahmen_build_snapshot($input, $now);
preisrahmen_save($apiSnap);
$ok = preisrahmen_api_response($apiSnap['id'], $now);
check($ok['status'] === 200 && $ok['body']['data']['abgelaufen'] === false, 'API: gültig → 200');
$okJson = json_encode($ok);
check(!str_contains($okJson, 'erstellt_ts') && !str_contains($okJson, '"rate"') && !str_contains($okJson, '"hFmt"'), 'API: keine internen Felder');
$alt2 = preisrahmen_api_response($apiSnap['id'], $now + 60 * 86400);
check($alt2['status'] === 200 && $alt2['body']['data']['abgelaufen'] === true && !isset($alt2['body']['data']['pakete']), 'API: abgelaufen ohne Preise');
preisrahmen_delete($apiSnap['id']);

// ─── Zeile für die Anfrage (lead.php) ─────────────────────────
check(preisrahmen_lead_line([], 'https://x.de') === '', 'ohne Preisrahmen keine Zeile');
check(preisrahmen_lead_line(['preisrahmen' => '../../etc'], 'https://x.de') === '', 'ungültige ID ignoriert');
$zeile = preisrahmen_lead_line(['preisrahmen' => 'abcdef0123456789', 'anliegen' => 'detailplanung'], 'https://x.de');
check($zeile === 'Anliegen: Detailplanung (599 €) · Preisrahmen: https://x.de/preisrahmen/abcdef0123456789', 'Zeile mit Anliegen und Link');

// Aufräumen
array_map('unlink', glob($dir . '/angebote/*') ?: []);
@rmdir($dir . '/angebote');
array_map('unlink', glob($dir . '/{,.}*', GLOB_BRACE) ? array_filter(glob($dir . '/{,.}*', GLOB_BRACE), 'is_file') : []);
@rmdir($dir);

echo "ALLE TESTS BESTANDEN\n";
