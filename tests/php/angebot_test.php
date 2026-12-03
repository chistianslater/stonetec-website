<?php
// Einfacher Test ohne Framework: php tests/php/angebot_test.php
// Beendet mit Exit-Code 1 bei der ersten fehlgeschlagenen Prüfung.
// Alle Namen, Nummern und Preise sind erfunden.
declare(strict_types=1);

$dir = sys_get_temp_dir() . '/angebot-test-' . bin2hex(random_bytes(4));
putenv('ANGEBOTE_DIR=' . $dir);
ini_set('error_log', '/dev/null');
require __DIR__ . '/../../public/admin/angebot_extract.php';

function check(bool $cond, string $label): void
{
    if (!$cond) {
        fwrite(STDERR, "FAIL: $label\n");
        exit(1);
    }
    echo "ok - $label\n";
}

$now = strtotime('2026-12-03 12:00:00 Europe/Berlin');

$variante = fn(string $name, float $netto): array => [
    'name' => $name, 'claim' => 'Claim', 'beschreibung' => "Zeile 1\nZeile 2", 'preis_netto' => $netto,
    'vorteile' => ['Vorteil', ''], 'umfang' => ['38 m²'], 'ausfuehrung' => [], 'zusatz' => [],
];
$input = [
    'kunde' => "Erika\x07", 'anrede' => 'du', 'angebotsnummer' => 'ANG-000', 'angebotsdatum' => '2026-12-01',
    'ansprechpartner' => 'Tim', 'projekt' => 'Bad', 'zeitraum' => 'Frühjahr',
    'varianten' => [$variante('PUR', 11000), $variante('SIGNATURE', 14321.07)],
    'besprochen' => 1, 'fliesen' => [['raum' => 'Bad', 'auswahl' => 'Beige'], ['raum' => 'leer', 'auswahl' => '']],
    'bereiche' => ['badezimmer', 'quatsch', 'badezimmer'], 'titelbild' => 'bad-hell',
];

// ─── Angebot bauen ────────────────────────────────────────────
[$a, $errors] = angebot_build($input, $now);
check($a !== null && $errors === [], 'gültige Eingaben ergeben ein Angebot');
check(angebot_valid_id($a['id']), 'ID ist 32 Zeichen hex');
check($a['kunde'] === 'Erika', 'Steuerzeichen werden entfernt');
check($a['gueltig_tage'] === 28 && $a['gueltig_bis'] === '2026-12-29', 'Gültigkeit = Angebotsdatum + 28 Tage');
check($a['mwst'] === 19.0, '19 % Mehrwertsteuer als Vorgabe');
check($a['varianten'][0]['beschreibung'] === 'Zeile 1 Zeile 2', 'Zeilenumbrüche werden Leerzeichen');
check($a['varianten'][0]['vorteile'] === ['Vorteil'], 'leere Zeilen fallen weg');
check($a['bereiche'] === ['badezimmer'] && count($a['fliesen']) === 1, 'unbekannte Bereiche und leere Fliesen fallen weg');

[$x, $errors] = angebot_build([], $now);
check($x === null, 'leere Eingaben ergeben kein Angebot');
foreach (['kunde', 'angebotsnummer', 'ansprechpartner', 'anrede', 'angebotsdatum', 'varianten', 'besprochen'] as $feld) {
    check(in_array($feld, $errors, true), "Pflichtfeld $feld gemeldet");
}
[$x, $errors] = angebot_build(array_merge($input, ['varianten' => [$variante('PUR', 0)], 'besprochen' => 0]), $now);
check($x === null && $errors === ['varianten.1.preis_netto'], 'fehlender Preis blockiert das Speichern');
[$x, $errors] = angebot_build(array_merge($input, ['varianten' => [$variante('PUR', 1), $variante('pur', 2)]]), $now);
check($x === null && in_array('varianten.namen_doppelt', $errors, true), 'doppelte Paketnamen abgelehnt');
[$x, $errors] = angebot_build(array_merge($input, ['besprochen' => 2]), $now);
check($x === null && $errors === ['besprochen'], 'besprochenes Paket muss existieren');
[$x, $errors] = angebot_build(array_merge($input, ['angebotsdatum' => '2026-02-30']), $now);
check($x === null && $errors === ['angebotsdatum'], 'unmögliches Datum abgelehnt');
[$x, $errors] = angebot_build(array_merge($input, ['varianten' => array_fill(0, 4, $variante('A', 1))]), $now);
check($x === null && in_array('varianten', $errors, true), 'mehr als drei Pakete abgelehnt');

foreach ([null, 0, 45] as $falsch) {
    [$x, $errors] = angebot_build(array_merge($input, ['mwst' => $falsch]), $now);
    check($x === null && $errors === ['mwst'], 'Mehrwertsteuer ' . var_export($falsch, true) . ' abgelehnt');
}
$lang = array_merge($variante('PUR', 1), ['ausfuehrung' => [str_repeat('ä ', 400) . 'nicht enthalten']]);
[$x, $errors] = angebot_build(array_merge($input, ['varianten' => [$lang], 'besprochen' => 0]), $now);
check($x === null && $errors === ['varianten.1.ausfuehrung'], 'überlange Zeile wird nicht still gekürzt');
$viele = array_merge($variante('PUR', 1), ['zusatz' => array_fill(0, 31, 'x')]);
[$x, $errors] = angebot_build(array_merge($input, ['varianten' => [$viele], 'besprochen' => 0]), $now);
check($x === null && $errors === ['varianten.1.zusatz'], 'zu viele Zeilen werden nicht still weggelassen');

// ─── Speichern, Bearbeiten, öffentliche Sicht ─────────────────
check(angebot_save($a), 'speichern');
check(angebot_read($a['id'])['angebotsnummer'] === 'ANG-000', 'lesen');
check(angebot_read('../../etc/passwd') === null, 'Pfad als ID wird nicht gelesen');

$mitBild = array_merge($a, ['bilder' => [['datei' => 'abcdef12.webp', 'paket' => 'SIGNATURE']]]);
[$neu] = angebot_build(array_merge($input, ['varianten' => [$variante('PUR', 11000)], 'besprochen' => 0]), $now + 60, $mitBild);
check($neu['id'] === $a['id'] && $neu['erstellt_ts'] === $a['erstellt_ts'], 'Bearbeiten behält ID und Erstellzeit');
check($neu['bilder'] === [['datei' => 'abcdef12.webp', 'paket' => '']], 'Bild eines entfernten Pakets gilt danach für alle');

$res = angebot_api_response($a['id'], $now);
$view = $res['body']['data'];
check($res['status'] === 200 && $view['abgelaufen'] === false, 'gültiges Angebot abrufbar');
check($view['varianten'][1]['brutto'] === 17042.07, 'Bruttopreis centgenau');
check($view['varianten'][1]['besprochen'] === true && $view['varianten'][0]['besprochen'] === false, 'besprochenes Paket markiert');
check(!str_contains(json_encode($res), 'preis_netto') && !str_contains(json_encode($res), '14321'), 'Nettopreise werden nicht ausgeliefert');
check($view['varianten'][0]['titel'] === 'Das Wesentliche, meisterhaft gemacht.', 'zentrale Paketbeschreibung zugeordnet');
check(angebot_api_response(str_repeat('a', 32), $now)['status'] === 404, 'unbekannte ID → 404');
check(angebot_api_response('x', $now) === angebot_api_response(str_repeat('a', 32), $now), 'ungültig und unbekannt sehen gleich aus');

$letzterAbend = strtotime('2026-12-29 23:30:00 Europe/Berlin');
check(angebot_public_view($a, $letzterAbend)['abgelaufen'] === false, 'am letzten Tag noch gültig');
$alt = angebot_public_view($a, $letzterAbend + 3600);
check($alt['abgelaufen'] === true && !isset($alt['varianten']) && !isset($alt['bilder']), 'abgelaufen: keine Preise, keine Bilder');

// ─── Zentrale Pakete ──────────────────────────────────────────
check(count(angebot_pakete_read()) === 3, 'Startbeschreibungen ohne Datei');
check(angebot_pakete_write([['name' => 'pur', 'titel' => 'Neu', 'text' => 'T'], ['name' => '']]), 'Beschreibungen speichern');
check(count(angebot_pakete_read()) === 1, 'namenlose Einträge fallen weg');
check(angebot_public_view($a, $now)['varianten'][0]['titel'] === 'Neu', 'Zuordnung ohne Groß-/Kleinschreibung');
check(angebot_public_view($a, $now)['varianten'][1]['text'] === 'Zeile 1 Zeile 2', 'ohne zentrale Beschreibung gilt die aus dem Angebot');

// ─── Bilder ───────────────────────────────────────────────────
angebot_save($mitBild);
preisrahmen_ensure_dir(angebot_bild_dir($a['id']));
file_put_contents(angebot_bild_dir($a['id']) . '/abcdef12.webp', 'x');
file_put_contents(angebot_bild_dir($a['id']) . '/99999999.webp', 'x');
check(angebot_bild_pfad($a['id'], 'abcdef12.webp', $now) !== null, 'gelistetes Bild wird ausgeliefert');
check(angebot_bild_pfad($a['id'], '99999999.webp', $now) === null, 'nicht gelistetes Bild nicht');
check(angebot_bild_pfad($a['id'], '../../angebote/' . $a['id'] . '.json') === null, 'kein Pfadausbruch');

// ─── Paketwahl ────────────────────────────────────────────────
$mails = [];
$ok = function (array $angebot, array $eintrag) use (&$mails): bool {
    $mails[] = angebot_wahl_mailtext($angebot, $eintrag, 'https://example.test/');
    return true;
};
$wahl = ['id' => $a['id'], 'paket' => 'SIGNATURE', 'telefon' => '0000 12 34', 'nachricht' => 'Hallo'];
check(angebot_wahl_response($wahl, $now, $ok)['status'] === 200, 'Paketwahl angenommen');
check(str_contains($mails[0], 'noch keine Beauftragung') && str_contains($mails[0], '17.042,07 €'), 'Mail nennt Unverbindlichkeit und Preis');
check(str_contains($mails[0], 'https://example.test/angebot/' . $a['id']), 'Mail verlinkt die Seite');
check(angebot_wahlen_read($a['id'])[0]['mail_ok'] === true, 'Wahl gespeichert');
check(angebot_wahl_response(array_merge($wahl, ['feld_leer_lassen' => 'Bot GmbH']), $now, $ok)['status'] === 200 && count($mails) === 1, 'Honeypot: stilles Verwerfen');
check(angebot_wahl_response(array_merge($wahl, ['paket' => 'GOLD']), $now, $ok)['status'] === 422, 'unbekanntes Paket');
check(angebot_wahl_response(array_merge($wahl, ['telefon' => 'ruf mich <b>']), $now, $ok)['status'] === 422, 'unplausible Nummer');
check(angebot_wahl_response(array_merge($wahl, ['id' => 'x']), $now, $ok)['status'] === 404, 'unbekanntes Angebot');
check(angebot_wahl_response($wahl, $letzterAbend + 3600, $ok)['status'] === 410, 'abgelaufenes Angebot');
$kaputt = angebot_wahl_response($wahl, $now, fn(): bool => false);
check($kaputt['status'] === 502 && $kaputt['body']['ok'] === false, 'ohne Benachrichtigung kein Erfolg');
check(angebot_wahlen_read($a['id'])[1]['mail_ok'] === false, 'Wahl trotzdem für den Admin gespeichert');
for ($i = 0; $i < 3; $i++) {
    angebot_wahl_response($wahl, $now, $ok);
}
check(angebot_wahl_response($wahl, $now, $ok)['status'] === 429, 'höchstens fünf pro Tag');
check(angebot_wahl_response($wahl, $now + 90000, $ok)['status'] === 200, 'am nächsten Tag wieder möglich');

// ─── Bilder ändern am aktuellen Stand ─────────────────────────
file_put_contents(angebot_bild_dir($a['id']) . '/11111111.webp', 'x');
angebot_save(array_merge(angebot_read($a['id']), ['zeitraum' => 'korrigiert']));
check(angebot_mit_sperre(fn() => angebot_bilder_anhaengen($a['id'], [['datei' => '11111111.webp', 'paket' => 'WEG']])) === 'ok', 'Bild anhängen');
check(angebot_read($a['id'])['zeitraum'] === 'korrigiert', 'zwischenzeitliche Korrektur bleibt');
check(end(angebot_read($a['id'])['bilder']) === ['datei' => '11111111.webp', 'paket' => ''], 'unbekanntes Paket gilt für alle');
check(angebot_mit_sperre(fn() => angebot_bild_entfernen($a['id'], '11111111.webp')) === 'ok' && !is_file(angebot_bild_dir($a['id']) . '/11111111.webp'), 'Bild entfernen');
$weg = str_repeat('b', 32);
preisrahmen_ensure_dir(angebot_bild_dir($weg));
file_put_contents(angebot_bild_dir($weg) . '/22222222.webp', 'x');
check(angebot_bilder_anhaengen($weg, [['datei' => '22222222.webp', 'paket' => '']]) === 'weg', 'gelöschtes Angebot lebt nicht wieder auf');
check(angebot_read($weg) === null && !is_dir(angebot_bild_dir($weg)), 'und die neuen Dateien sind weg');

// ─── Aufbewahrung und Löschen ─────────────────────────────────
check(count(angebot_list($now)) === 1, 'Liste');
$spaeter = $now + 181 * 86400;
check(angebot_api_response($a['id'], $spaeter)['status'] === 404, 'nach 180 Tagen auch ohne Admin-Besuch weg');
check(!is_file(angebot_file($a['id'])) && !is_dir(angebot_bild_dir($a['id'])) && !is_file(angebot_wahl_file($a['id'])), 'mit Bildern und Wahl');
angebot_save($a);
angebot_aufraeumen($spaeter);
check(!is_file(angebot_file($a['id'])), 'tägliches Aufräumen löscht Überfälliges');
angebot_save($a);
angebot_aufraeumen($spaeter + 60);
check(is_file(angebot_file($a['id'])), 'aber höchstens einmal am Tag');
check(angebot_list($spaeter) === [], 'auch die Liste räumt auf');

// ─── PDF auslesen (ohne Netz) ─────────────────────────────────
$modell = [
    'angebotsnummer' => 'ANG-000', 'angebotsdatum' => '2026-12-01', 'kunde' => 'Erika', 'anrede' => 'du',
    'projekt' => 'Bad', 'zeitraum' => '', 'ansprechpartner' => 'Tim', 'mwst_prozent' => 19, 'fliesen' => [],
    'bereiche' => ['badezimmer', 'quatsch'],
    'varianten' => [
        ['name' => 'PUR', 'preis_netto' => 11000, 'im_angebot_gewaehlt' => false, 'zusatz' => ['ZUSATZDETAILS NICHT ZUTREFFENDES LÖSCHEN', 'Nische']],
        ['name' => 'SIGNATURE', 'preis_netto' => 14321.07, 'im_angebot_gewaehlt' => true],
    ],
    'summe_netto' => 14321.07, 'summe_brutto' => 17042.07, 'hinweise' => [],
];
$antwort = fn(array $content, string $stop = 'end_turn', int $status = 200): callable =>
    fn(): array => ['status' => $status, 'error' => '', 'body' => json_encode(['stop_reason' => $stop, 'content' => $content])];
$block = ['type' => 'text', 'text' => json_encode($modell)];

$r = angebot_extract_pdf('%PDF-1.7 test', 'k', $antwort([$block]));
check($r['ok'] === true && $r['felder']['besprochen'] === 1, 'besprochenes Paket aus der Angebotssumme');
check($r['felder']['varianten'][0]['zusatz'] === ['Nische'], 'Vorlagentext entfernt');
check(count($r['warnungen']) === 1 && str_contains($r['warnungen'][0], 'Vorlagen-Anweisung'), 'nur der Vorlagen-Hinweis, Summen passen');
check($r['felder']['bereiche'] === ['badezimmer'], 'unbekannte Bereiche gefiltert');

$schief = ['type' => 'text', 'text' => json_encode(array_merge($modell, ['summe_brutto' => 20000]))];
$r = angebot_extract_pdf('%PDF-1.7 test', 'k', $antwort([$schief]));
check(str_contains(implode(' ', $r['warnungen']), 'Bruttosumme'), 'abweichende Summe wird gemeldet');

$r = angebot_extract_pdf('%PDF-1.7 test', 'k', $antwort([['type' => 'text', 'text' => '{"halb'], ['type' => 'fallback'], $block]));
check($r['ok'] === true, 'nach Modellwechsel zählt nur die neue Antwort');
check(angebot_extract_pdf('%PDF-1.7 test', 'k', $antwort([$block], 'refusal'))['ok'] === false, 'Ablehnung ist ein Fehler');
check(angebot_extract_pdf('%PDF-1.7 test', 'k', $antwort([$block], 'max_tokens'))['ok'] === false, 'abgeschnittene Antwort ist ein Fehler');
check(str_contains(angebot_extract_pdf('%PDF-1.7 test', 'k', $antwort([], '', 401))['error'], 'Schlüssel'), 'abgelehnter Schlüssel benannt');
check(angebot_extract_pdf('%PDF-1.7 test', '', $antwort([$block]))['ok'] === false, 'ohne Schlüssel kein Aufruf');
check(angebot_extract_pdf('GIF89a', 'k', $antwort([$block]))['ok'] === false, 'nur PDF');

$req = angebot_extract_request('%PDF-1.7 test');
check($req['model'] === 'claude-opus-5-5' && !isset($req['temperature'], $req['thinking']), 'Anfrage ohne abgeschaffte Parameter');
check($req['messages'][0]['content'][0]['type'] === 'document' && $req['messages'][0]['role'] === 'user', 'PDF als Dokument im Nutzerbeitrag');
check($req['output_config']['format']['schema']['additionalProperties'] === false, 'striktes Schema');

// Aufräumen
exec('rm -rf ' . escapeshellarg($dir));
echo "ALLE TESTS BESTANDEN\n";
