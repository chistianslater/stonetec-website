<?php
// Ablage der digitalen Angebotsseiten (/angebot/<id>).
//
// Alles liegt AUSSERHALB von public_html unter <home>/angebote-uploads/ (deploy-fest
// wie lookbook-uploads und preisrahmen, per URL nicht erreichbar):
//
//   angebote/<id>.json   Ein freigegebenes Angebot (nur die Angaben für die Seite)
//   bilder/<id>/<datei>  Visualisierungen zum Angebot
//   wahl/<id>.json       Paketwahl, die der Kunde auf der Seite abgeschickt hat
//   pakete.json          Zentrale Paketbeschreibungen (gelten für alle Angebote)
//
// Datenschutz: Gespeichert werden Vorname(n), Angebotsnummer, eine kurze
// Projektbeschreibung und die Paketinhalte mit Preisen — keine Anschrift, keine
// Kontaktdaten aus dem Angebot. Das hochgeladene PDF wird nicht gespeichert.
// Angebote samt Bildern und Wahl werden 180 Tage nach Erstellung gelöscht.
//
// Eingebunden von api/angebot*.php und admin/angebot*.php.

declare(strict_types=1);

require_once __DIR__ . '/preisrahmen_store.php'; // JSON-Ablage, Textsäuberung, Hero-Bild-Schlüssel

const ANGEBOT_RETENTION_DAYS = 180;
const ANGEBOT_MAX_VARIANTEN = 3;
const ANGEBOT_MAX_BILDER = 12;
const ANGEBOT_MAX_WAHL_PRO_TAG = 5;
const ANGEBOT_ANREDEN = ['du', 'ihr'];
/** Raumbereiche — dieselben Schlüssel wie im Lookbook; steuern die Referenzbilder. */
const ANGEBOT_BEREICHE = ['badezimmer', 'wohnraum', 'terrasse', 'manufaktur', 'details'];
/** Listenfelder je Variante: Schlüssel => [max. Einträge, max. Zeichen je Eintrag]. */
const ANGEBOT_LISTEN = [
    'vorteile' => [20, 600],
    'umfang' => [40, 600],
    'ausfuehrung' => [40, 600],
    'zusatz' => [30, 600],
];
/** Freitexte je Variante: Schlüssel => max. Zeichen. */
const ANGEBOT_TEXTE = ['claim' => 160, 'beschreibung' => 1200];

/**
 * Startfassung der zentralen Paketbeschreibungen. Bewusst ohne Leistungszusagen —
 * was enthalten ist, steht je Angebot in der Variante. Im Admin änderbar.
 * ENTWURF: Texte mit StoneTec abstimmen.
 */
const ANGEBOT_DEFAULT_PAKETE = [
    [
        'name' => 'PUR',
        'titel' => 'Das Wesentliche, meisterhaft gemacht.',
        'text' => 'Dasselbe Handwerk in der schlanken Ausführung, mit einem bewusst klaren Umfang.',
    ],
    [
        'name' => 'SIGNATURE',
        'titel' => 'Unsere Handschrift.',
        'text' => 'Die ausgewogene Mitte aus Gestaltung, Format und Ausführung.',
    ],
    [
        'name' => 'MASTERPIECE',
        'titel' => 'Ohne Kompromisse.',
        'text' => 'Für alle, die beim Material und bei den Details noch weiter gehen wollen.',
    ],
];

/** <home>/angebote-uploads — deploy-fest. Für Tests per ANGEBOTE_DIR überschreibbar. */
function angebot_dir(): string
{
    $override = getenv('ANGEBOTE_DIR');
    if (is_string($override) && $override !== '') {
        return rtrim($override, '/');
    }
    return dirname(__DIR__, 2) . '/angebote-uploads';
}

/** 32 Zeichen hex: die Seite zeigt Name und Preis, die ID darf nicht erratbar sein. */
function angebot_new_id(): string
{
    return bin2hex(random_bytes(16));
}

function angebot_valid_id($id): bool
{
    return is_string($id) && preg_match('/^[a-f0-9]{32}$/', $id) === 1;
}

function angebot_file(string $id): string
{
    return angebot_dir() . '/angebote/' . $id . '.json';
}

function angebot_bild_dir(string $id): string
{
    return angebot_dir() . '/bilder/' . $id;
}

function angebot_wahl_file(string $id): string
{
    return angebot_dir() . '/wahl/' . $id . '.json';
}

/** Mehrzeiliger Freitext: Zeilenumbrüche werden Leerzeichen, Steuerzeichen fallen weg. */
function angebot_clean_text($value, int $max): string
{
    if (!is_string($value)) {
        return '';
    }
    $value = preg_replace('/\s+/u', ' ', $value) ?? '';
    return preisrahmen_clean_text($value, $max);
}

/** Liste von Zeilen: leere fallen weg, Länge und Anzahl begrenzt. */
function angebot_clean_liste($value, int $maxAnzahl, int $maxZeichen): array
{
    if (!is_array($value)) {
        return [];
    }
    $liste = [];
    foreach ($value as $zeile) {
        $zeile = angebot_clean_text($zeile, $maxZeichen);
        if ($zeile !== '') {
            $liste[] = $zeile;
        }
        if (count($liste) >= $maxAnzahl) {
            break;
        }
    }
    return $liste;
}

function angebot_text_zu_lang($value, int $max): bool
{
    return is_string($value) && mb_strlen(trim(preg_replace('/\s+/u', ' ', $value) ?? '')) > $max;
}

/** Würde beim Säubern etwas abgeschnitten oder weggelassen? */
function angebot_liste_zu_lang($value, int $maxAnzahl, int $maxZeichen): bool
{
    $zeilen = array_filter(is_array($value) ? $value : [], fn($z): bool => is_string($z) && trim($z) !== '');
    if (count($zeilen) > $maxAnzahl) {
        return true;
    }
    return array_filter($zeilen, fn(string $z): bool => angebot_text_zu_lang($z, $maxZeichen)) !== [];
}

function angebot_valid_datum($value): bool
{
    if (!is_string($value) || preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $value, $m) !== 1) {
        return false;
    }
    return checkdate((int) $m[2], (int) $m[3], (int) $m[1]);
}

function angebot_brutto(float $netto, float $mwst): float
{
    return round($netto * (1 + $mwst / 100), 2);
}

/** Eine Variante säubern. @return array{0: ?array, 1: string[]} */
function angebot_build_variante($v, int $nr): array
{
    if (!is_array($v)) {
        return [null, ["varianten.$nr"]];
    }
    $errors = [];
    $name = angebot_clean_text($v['name'] ?? '', 60);
    if ($name === '') {
        $errors[] = "varianten.$nr.name";
    }
    $netto = $v['preis_netto'] ?? null;
    if (!preisrahmen_is_number($netto, 0.01, 2_000_000)) {
        $errors[] = "varianten.$nr.preis_netto";
        $netto = 0;
    }
    $clean = ['name' => $name, 'preis_netto' => round((float) $netto, 2)];
    // Nichts still abschneiden: Am Ende einer Zeile kann „nicht enthalten“ stehen.
    foreach (ANGEBOT_TEXTE as $feld => $zeichen) {
        if (angebot_text_zu_lang($v[$feld] ?? '', $zeichen)) {
            $errors[] = "varianten.$nr.$feld";
        }
        $clean[$feld] = angebot_clean_text($v[$feld] ?? '', $zeichen);
    }
    foreach (ANGEBOT_LISTEN as $feld => [$anzahl, $zeichen]) {
        if (angebot_liste_zu_lang($v[$feld] ?? [], $anzahl, $zeichen)) {
            $errors[] = "varianten.$nr.$feld";
        }
        $clean[$feld] = angebot_clean_liste($v[$feld] ?? [], $anzahl, $zeichen);
    }
    return [$errors === [] ? $clean : null, $errors];
}

/**
 * Baut aus den Admin-Eingaben ein Angebot. Unsichere oder fehlende Pflichtangaben
 * führen zu Fehlern — lieber nicht speichern als dem Kunden etwas Falsches zeigen.
 * Mit $bestehend bleiben ID, Erstellzeit und Bilder erhalten (Bearbeiten).
 *
 * @return array{0: ?array, 1: string[]} [Angebot, fehlerhafte Felder]
 */
function angebot_build(array $in, int $now, ?array $bestehend = null): array
{
    $errors = [];
    $pflicht = ['kunde' => 80, 'angebotsnummer' => 40, 'ansprechpartner' => 80];
    $text = [];
    foreach ($pflicht as $feld => $max) {
        $text[$feld] = angebot_clean_text($in[$feld] ?? '', $max);
        if ($text[$feld] === '') {
            $errors[] = $feld;
        }
    }

    $anrede = $in['anrede'] ?? '';
    if (!in_array($anrede, ANGEBOT_ANREDEN, true)) {
        $errors[] = 'anrede';
    }

    $datum = $in['angebotsdatum'] ?? '';
    if (!angebot_valid_datum($datum)) {
        $errors[] = 'angebotsdatum';
    }

    $tage = $in['gueltig_tage'] ?? 28;
    if (!is_int($tage) || $tage < 1 || $tage > 120) {
        $errors[] = 'gueltig_tage';
        $tage = 28;
    }

    // Fehlt der Schlüssel, gelten 19 %. Ein leer geschicktes Feld ist ein Fehler,
    // sonst stünde der Nettopreis als „inkl. MwSt.“ auf der Seite.
    $mwst = array_key_exists('mwst', $in) ? $in['mwst'] : 19;
    if (!preisrahmen_is_number($mwst, 1, 30)) {
        $errors[] = 'mwst';
        $mwst = 19;
    }

    $varianten = [];
    $roh = $in['varianten'] ?? null;
    if (!is_array($roh) || $roh === [] || count($roh) > ANGEBOT_MAX_VARIANTEN) {
        $errors[] = 'varianten';
    } else {
        foreach (array_values($roh) as $i => $v) {
            [$clean, $fehler] = angebot_build_variante($v, $i + 1);
            $errors = array_merge($errors, $fehler);
            if ($clean !== null) {
                $varianten[] = $clean;
            }
        }
        $namen = array_map(fn(array $v): string => mb_strtolower($v['name']), $varianten);
        if (count($namen) !== count(array_unique($namen))) {
            $errors[] = 'varianten.namen_doppelt';
        }
    }

    $besprochen = $in['besprochen'] ?? null;
    if (!is_int($besprochen) || $besprochen < 0 || !is_array($roh) || $besprochen >= count($roh)) {
        $errors[] = 'besprochen';
    }

    $fliesen = [];
    foreach (is_array($in['fliesen'] ?? null) ? $in['fliesen'] : [] as $f) {
        $raum = angebot_clean_text(is_array($f) ? ($f['raum'] ?? '') : '', 60);
        $auswahl = angebot_clean_text(is_array($f) ? ($f['auswahl'] ?? '') : '', 200);
        if ($auswahl !== '' && count($fliesen) < 12) {
            $fliesen[] = ['raum' => $raum, 'auswahl' => $auswahl];
        }
    }

    $bereiche = [];
    foreach (is_array($in['bereiche'] ?? null) ? $in['bereiche'] : [] as $b) {
        if (in_array($b, ANGEBOT_BEREICHE, true) && !in_array($b, $bereiche, true)) {
            $bereiche[] = $b;
        }
    }

    $titelbild = $in['titelbild'] ?? '';
    if ($titelbild !== '' && !in_array($titelbild, PREISRAHMEN_BILDER, true)) {
        $errors[] = 'titelbild';
    }

    $errors = array_values(array_unique($errors));
    if ($errors !== []) {
        return [null, $errors];
    }

    return [[
        'version' => 1,
        'id' => $bestehend['id'] ?? angebot_new_id(),
        'erstellt_ts' => $bestehend['erstellt_ts'] ?? $now,
        'geaendert_ts' => $now,
        'kunde' => $text['kunde'],
        'anrede' => $anrede,
        'angebotsnummer' => $text['angebotsnummer'],
        'angebotsdatum' => $datum,
        'gueltig_tage' => $tage,
        'gueltig_bis' => gmdate('Y-m-d', strtotime($datum . ' 12:00:00 UTC') + $tage * 86400),
        'projekt' => angebot_clean_text($in['projekt'] ?? '', 160),
        'zeitraum' => angebot_clean_text($in['zeitraum'] ?? '', 80),
        'ansprechpartner' => $text['ansprechpartner'],
        'mwst' => (float) $mwst,
        'varianten' => $varianten,
        'besprochen' => $besprochen,
        'fliesen' => $fliesen,
        'bereiche' => $bereiche,
        'titelbild' => (string) $titelbild,
        'bilder' => angebot_bilder_abgleichen($bestehend['bilder'] ?? [], $varianten),
    ], []];
}

/** Bilder, deren Paket nach dem Bearbeiten nicht mehr existiert, gelten für alle. */
function angebot_bilder_abgleichen(array $bilder, array $varianten): array
{
    $namen = array_column($varianten, 'name');
    return array_values(array_map(
        fn(array $b): array => in_array($b['paket'] ?? '', $namen, true) ? $b : array_merge($b, ['paket' => '']),
        $bilder
    ));
}

function angebot_save(array $angebot): bool
{
    if (!angebot_valid_id($angebot['id'] ?? null)) {
        return false;
    }
    preisrahmen_ensure_dir(angebot_dir());
    return preisrahmen_write_json(angebot_file($angebot['id']), $angebot);
}

function angebot_read($id): ?array
{
    if (!angebot_valid_id($id)) {
        return null;
    }
    $data = preisrahmen_read_json(angebot_file($id));
    return $data !== null && ($data['id'] ?? null) === $id ? $data : null;
}

/**
 * Führt Änderungen nacheinander aus, damit sich gleichzeitige Zugriffe nicht
 * gegenseitig überschreiben. Nicht verschachteln.
 *
 * @template T
 * @param callable(): T $aktion
 * @return T
 */
function angebot_mit_sperre(callable $aktion)
{
    preisrahmen_ensure_dir(angebot_dir());
    $sperre = fopen(angebot_dir() . '/.sperre', 'c');
    if ($sperre === false || !flock($sperre, LOCK_EX)) {
        throw new RuntimeException('[angebot] Sperre nicht verfügbar');
    }
    try {
        return $aktion();
    } finally {
        flock($sperre, LOCK_UN);
        fclose($sperre);
    }
}

function angebot_ueberfaellig(array $angebot, int $now): bool
{
    return (int) ($angebot['erstellt_ts'] ?? 0) < $now - ANGEBOT_RETENTION_DAYS * 86400;
}

/** Wie angebot_read, löscht aber Angebote jenseits der Aufbewahrungsfrist beim Zugriff. */
function angebot_read_aktiv($id, int $now): ?array
{
    $angebot = angebot_read($id);
    if ($angebot !== null && angebot_ueberfaellig($angebot, $now)) {
        angebot_delete($angebot['id']);
        return null;
    }
    return $angebot;
}

/** Räumt höchstens einmal am Tag auf, auch wenn niemand den Admin öffnet. */
function angebot_aufraeumen(int $now): void
{
    $marke = angebot_dir() . '/.aufgeraeumt';
    if (!is_dir(angebot_dir()) || (is_file($marke) && filemtime($marke) > $now - 86400)) {
        return;
    }
    @touch($marke, $now);
    angebot_list($now);
}

/** Löscht Angebot, Bilder und Paketwahl. */
function angebot_delete($id): bool
{
    if (!angebot_valid_id($id) || !is_file(angebot_file($id))) {
        return false;
    }
    // Auch die versteckte .htaccess muss weg, sonst bleibt der Ordner stehen.
    foreach (glob(angebot_bild_dir($id) . '/{,.}[!.]*', GLOB_BRACE) ?: [] as $datei) {
        @unlink($datei);
    }
    @rmdir(angebot_bild_dir($id));
    @unlink(angebot_wahl_file($id));
    return @unlink(angebot_file($id));
}

/** Alle Angebote, neueste zuerst. Löscht dabei solche jenseits der Aufbewahrungsfrist. */
function angebot_list(?int $now = null): array
{
    $now ??= time();
    $list = [];
    foreach (glob(angebot_dir() . '/angebote/*.json') ?: [] as $file) {
        $data = preisrahmen_read_json($file);
        if ($data === null || !angebot_valid_id($data['id'] ?? null)) {
            continue;
        }
        if (angebot_ueberfaellig($data, $now)) {
            angebot_delete($data['id']);
            continue;
        }
        $list[] = $data;
    }
    usort($list, fn(array $a, array $b): int => ($b['erstellt_ts'] ?? 0) <=> ($a['erstellt_ts'] ?? 0));
    return $list;
}

function angebot_is_expired(array $angebot, int $now): bool
{
    // Ende des Gültigkeitstags in deutscher Zeit.
    $bis = date_create_immutable(($angebot['gueltig_bis'] ?? '1970-01-01') . ' 23:59:59', new DateTimeZone('Europe/Berlin'));
    return $bis === false || $now > $bis->getTimestamp();
}

/* ─── Zentrale Paketbeschreibungen ───────────────────────────── */

function angebot_clean_pakete($pakete): array
{
    $clean = [];
    foreach (is_array($pakete) ? $pakete : [] as $p) {
        $name = angebot_clean_text(is_array($p) ? ($p['name'] ?? '') : '', 60);
        if ($name === '' || count($clean) >= 12) {
            continue;
        }
        $clean[] = [
            'name' => $name,
            'titel' => angebot_clean_text($p['titel'] ?? '', 120),
            'text' => angebot_clean_text($p['text'] ?? '', 600),
        ];
    }
    return $clean;
}

function angebot_pakete_read(): array
{
    $data = preisrahmen_read_json(angebot_dir() . '/pakete.json');
    return $data === null ? ANGEBOT_DEFAULT_PAKETE : angebot_clean_pakete($data);
}

function angebot_pakete_write($pakete): bool
{
    preisrahmen_ensure_dir(angebot_dir());
    return preisrahmen_write_json(angebot_dir() . '/pakete.json', angebot_clean_pakete($pakete));
}

/** Zentrale Beschreibung zum Paketnamen (Groß-/Kleinschreibung egal) oder null. */
function angebot_paket_info(array $pakete, string $name): ?array
{
    foreach ($pakete as $p) {
        if (mb_strtolower($p['name']) === mb_strtolower($name)) {
            return $p;
        }
    }
    return null;
}

/* ─── Bilder ─────────────────────────────────────────────────── */

function angebot_valid_bildname($name): bool
{
    return is_string($name) && preg_match('/^[a-f0-9]{8}\.(webp|jpg)$/', $name) === 1;
}

function angebot_bild_url(string $id, string $datei): string
{
    return '/api/angebot_bild.php?id=' . $id . '&f=' . $datei;
}

/** Absoluter Pfad eines Bildes, nur wenn es zum Angebot gehört. */
function angebot_bild_pfad($id, $datei, ?int $now = null): ?string
{
    if (!angebot_valid_id($id) || !angebot_valid_bildname($datei)) {
        return null;
    }
    $angebot = angebot_read_aktiv($id, $now ?? time());
    if ($angebot === null || !in_array($datei, array_column($angebot['bilder'] ?? [], 'datei'), true)) {
        return null;
    }
    $pfad = angebot_bild_dir($id) . '/' . $datei;
    return is_file($pfad) ? $pfad : null;
}

/**
 * Hängt verarbeitete Bilder an den aktuellen Stand an. Nur unter angebot_mit_sperre.
 * Wurde das Angebot inzwischen gelöscht, verschwinden auch die neuen Dateien.
 * @return 'ok'|'weg'|'fehler'
 */
function angebot_bilder_anhaengen(string $id, array $neue): string
{
    $angebot = angebot_read($id);
    $bilder = array_merge($angebot['bilder'] ?? [], $neue);
    $status = $angebot === null ? 'weg' : 'ok';
    if ($status === 'ok') {
        $bleiben = array_slice($bilder, 0, ANGEBOT_MAX_BILDER);
        $bleiben = angebot_bilder_abgleichen($bleiben, $angebot['varianten']);
        $status = angebot_save(array_merge($angebot, ['bilder' => $bleiben])) ? 'ok' : 'fehler';
    }
    $verwerfen = $status === 'ok' ? array_slice($bilder, ANGEBOT_MAX_BILDER) : $neue;
    foreach ($verwerfen as $b) {
        @unlink(angebot_bild_dir($id) . '/' . $b['datei']);
    }
    if ($status === 'weg') {
        @unlink(angebot_bild_dir($id) . '/.htaccess');
        @rmdir(angebot_bild_dir($id));
    }
    return $status;
}

/**
 * Entfernt ein Bild aus dem aktuellen Stand. Nur unter angebot_mit_sperre.
 * @return 'ok'|'weg'|'fehler'
 */
function angebot_bild_entfernen(string $id, string $datei): string
{
    $angebot = angebot_read($id);
    $bilder = array_values(array_filter($angebot['bilder'] ?? [], fn(array $b): bool => $b['datei'] !== $datei));
    if ($angebot === null || count($bilder) === count($angebot['bilder'] ?? [])) {
        return 'weg';
    }
    if (!angebot_save(array_merge($angebot, ['bilder' => $bilder]))) {
        return 'fehler';
    }
    if (angebot_valid_bildname($datei)) {
        @unlink(angebot_bild_dir($id) . '/' . $datei);
    }
    return 'ok';
}

/* ─── Öffentliche Sicht ──────────────────────────────────────── */

/** Was die Kundenseite sieht. Abgelaufen: keine Preise, nur Ansprache und Kontakt. */
function angebot_public_view(array $a, int $now): array
{
    $abgelaufen = angebot_is_expired($a, $now);
    $view = [
        'id' => (string) $a['id'],
        'kunde' => (string) ($a['kunde'] ?? ''),
        'anrede' => in_array($a['anrede'] ?? '', ANGEBOT_ANREDEN, true) ? $a['anrede'] : 'du',
        'projekt' => (string) ($a['projekt'] ?? ''),
        'ansprechpartner' => (string) ($a['ansprechpartner'] ?? ''),
        'angebotsnummer' => (string) ($a['angebotsnummer'] ?? ''),
        'angebotsdatum' => (string) ($a['angebotsdatum'] ?? ''),
        'gueltig_bis' => (string) ($a['gueltig_bis'] ?? ''),
        'abgelaufen' => $abgelaufen,
    ];
    if ($abgelaufen) {
        return $view;
    }

    $mwst = (float) ($a['mwst'] ?? 19);
    $pakete = angebot_pakete_read();
    $view['zeitraum'] = (string) ($a['zeitraum'] ?? '');
    $view['mwst'] = $mwst;
    $view['bereiche'] = $a['bereiche'] ?? [];
    $view['titelbild'] = (string) ($a['titelbild'] ?? '');
    $view['fliesen'] = $a['fliesen'] ?? [];
    $view['varianten'] = [];
    foreach ($a['varianten'] ?? [] as $i => $v) {
        $info = angebot_paket_info($pakete, $v['name']);
        $view['varianten'][] = [
            'name' => $v['name'],
            'claim' => $v['claim'],
            'titel' => $info['titel'] ?? '',
            'text' => ($info['text'] ?? '') ?: $v['beschreibung'],
            'brutto' => angebot_brutto((float) $v['preis_netto'], $mwst),
            'besprochen' => $i === ($a['besprochen'] ?? -1),
            'vorteile' => $v['vorteile'],
            'umfang' => $v['umfang'],
            'ausfuehrung' => $v['ausfuehrung'],
            'zusatz' => $v['zusatz'],
        ];
    }
    $view['bilder'] = array_map(
        fn(array $b): array => ['src' => angebot_bild_url($a['id'], $b['datei']), 'paket' => $b['paket'] ?? ''],
        array_values($a['bilder'] ?? [])
    );
    return $view;
}

/** @return array{status: int, body: array} */
function angebot_api_response($id, int $now): array
{
    // Ungültige und unbekannte IDs sehen von außen gleich aus.
    $angebot = angebot_read_aktiv($id, $now);
    if ($angebot === null) {
        return ['status' => 404, 'body' => ['ok' => false, 'error' => 'Dieses Angebot existiert nicht (mehr).']];
    }
    return ['status' => 200, 'body' => ['ok' => true, 'data' => angebot_public_view($angebot, $now)]];
}

/* ─── Paketwahl des Kunden ───────────────────────────────────── */

function angebot_wahlen_read(string $id): array
{
    $data = preisrahmen_read_json(angebot_wahl_file($id));
    return is_array($data['eintraege'] ?? null) ? $data['eintraege'] : [];
}

function angebot_euro(float $betrag): string
{
    return number_format($betrag, 2, ',', '.') . ' €';
}

/** Text der Benachrichtigung an StoneTec. */
function angebot_wahl_mailtext(array $angebot, array $eintrag, string $siteUrl): string
{
    return implode("\n", [
        'Über die digitale Angebotsseite kam eine Paketwahl. Sie ist noch keine Beauftragung.',
        '',
        'Angebot:  ' . $angebot['angebotsnummer'] . ' (' . $angebot['kunde'] . ')',
        'Paket:    ' . $eintrag['paket'] . ' · ' . angebot_euro($eintrag['brutto']) . ' brutto',
        'Rückruf:  ' . ($eintrag['telefon'] ?: 'keine Nummer angegeben'),
        'Nachricht: ' . ($eintrag['nachricht'] ?: '–'),
        '',
        'Seite: ' . rtrim($siteUrl, '/') . '/angebot/' . $angebot['id'],
    ]);
}

/**
 * Nimmt die Paketwahl entgegen: speichern, dann StoneTec benachrichtigen.
 * Erfolg meldet die Seite nur, wenn die Benachrichtigung rausging — sonst würde
 * der Kunde auf einen Anruf warten, den niemand auf dem Zettel hat.
 *
 * @param callable(array $angebot, array $eintrag): bool $benachrichtigen
 * @return array{status: int, body: array}
 */
function angebot_wahl_response(array $data, int $now, callable $benachrichtigen): array
{
    $fehler = fn(int $status, string $text): array => ['status' => $status, 'body' => ['ok' => false, 'error' => $text]];

    // Honeypot: Menschen füllen das versteckte Feld nicht aus.
    // Der Feldname ist bewusst nichtssagend, damit kein Autofill ihn befüllt.
    if (angebot_clean_text($data['feld_leer_lassen'] ?? '', 100) !== '') {
        return ['status' => 200, 'body' => ['ok' => true]];
    }
    $angebot = angebot_read_aktiv($data['id'] ?? null, $now);
    if ($angebot === null) {
        return $fehler(404, 'Dieses Angebot existiert nicht (mehr).');
    }
    if (angebot_is_expired($angebot, $now)) {
        return $fehler(410, 'Dieses Angebot ist abgelaufen.');
    }
    $variante = null;
    foreach ($angebot['varianten'] as $v) {
        if ($v['name'] === ($data['paket'] ?? null)) {
            $variante = $v;
        }
    }
    if ($variante === null) {
        return $fehler(422, 'Bitte ein Paket auswählen.');
    }
    $telefon = angebot_clean_text($data['telefon'] ?? '', 40);
    if ($telefon !== '' && preg_match('#^[0-9+()/\-\s]{5,40}$#', $telefon) !== 1) {
        return $fehler(422, 'Bitte die Telefonnummer prüfen.');
    }

    $eintrag = [
        'nr' => bin2hex(random_bytes(4)),
        'ts' => $now,
        'paket' => $variante['name'],
        'brutto' => angebot_brutto((float) $variante['preis_netto'], (float) $angebot['mwst']),
        'telefon' => $telefon,
        'nachricht' => angebot_clean_text($data['nachricht'] ?? '', 1000),
        'mail_ok' => false,
    ];
    $datei = angebot_wahl_file($angebot['id']);

    // Erst den Platz belegen, dann mailen: So umgehen gleichzeitige Aufrufe das Tageslimit nicht.
    $reserviert = angebot_mit_sperre(function () use ($angebot, $eintrag, $datei, $now): string {
        $eintraege = angebot_wahlen_read($angebot['id']);
        $heute = array_filter($eintraege, fn(array $e): bool => ($e['ts'] ?? 0) > $now - 86400);
        if (count($heute) >= ANGEBOT_MAX_WAHL_PRO_TAG) {
            return 'voll';
        }
        return preisrahmen_write_json($datei, ['eintraege' => [...$eintraege, $eintrag]]) ? 'ok' : 'nicht_gespeichert';
    });
    if ($reserviert === 'voll') {
        return $fehler(429, 'Das war oft genug für heute. Bitte ruf uns kurz an.');
    }

    $eintrag['mail_ok'] = (bool) $benachrichtigen($angebot, $eintrag);
    $gespeichert = $reserviert === 'ok';
    if ($gespeichert && $eintrag['mail_ok']) {
        angebot_mit_sperre(function () use ($angebot, $eintrag, $datei): void {
            $eintraege = array_map(
                fn(array $e): array => ($e['nr'] ?? '') === $eintrag['nr'] ? $eintrag : $e,
                angebot_wahlen_read($angebot['id'])
            );
            if ($eintraege !== []) {
                preisrahmen_write_json($datei, ['eintraege' => $eintraege]);
            }
        });
    }

    if (!$eintrag['mail_ok']) {
        error_log('[angebot] Benachrichtigung zur Paketwahl fehlgeschlagen: ' . $angebot['angebotsnummer']
            . ($gespeichert ? ' (im Admin sichtbar)' : ' (NICHT gespeichert)'));
        return $fehler(502, 'Das Absenden hat nicht geklappt. Bitte ruf uns kurz an.');
    }
    return ['status' => 200, 'body' => ['ok' => true]];
}
