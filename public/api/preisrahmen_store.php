<?php
// Ablage der Preisrahmen-Kalkulationshilfe.
//
// Zwei Dinge liegen hier, beide AUSSERHALB von public_html unter <home>/preisrahmen/
// (deploy-fest wie lookbook-uploads und lead-journal, per URL nicht erreichbar):
//
//   params.json        Stellschrauben des Rechners (Stundensatz, Stunden pro m² …).
//                      Betriebsinterna: nur der angemeldete Admin liest und ändert sie.
//   angebote/<id>.json Für einen Kunden freigegebene Preisrahmen. Enthalten NUR, was
//                      der Kunde sehen darf (Name, Räume, Brutto-Spannen) — keine
//                      Stellschrauben, Stunden oder Netto-Aufschlüsselung.
//
// Datenschutz: Gespeichert wird die Anrede/der Vorname des Kunden und eine kurze
// Projektbeschreibung. Snapshots werden 180 Tage nach Erstellung automatisch gelöscht.
//
// Eingebunden von api/preisrahmen.php (öffentlich, nur lesen), api/lead.php
// (Bezug in der Anfrage) und admin/preisrahmen*.php.

declare(strict_types=1);

const PREISRAHMEN_RETENTION_DAYS = 180;
const PREISRAHMEN_PACKAGES = ['pur', 'signature', 'masterpiece'];
const PREISRAHMEN_ROOMS = [
    'bad' => 'Badezimmer',
    'gwc' => 'Gäste-WC',
    'kueche' => 'Küchenspiegel',
    'boden' => 'Boden (Flur, Wohnraum)',
    'terrasse' => 'Terrasse / Balkon',
    'treppe' => 'Treppe',
];
const PREISRAHMEN_FORMATS = ['standard' => 'Standard', 'gross' => 'Groß', 'xxl' => 'XXL'];
const PREISRAHMEN_MATERIALS = ['standard' => 'Standard', 'gehoben' => 'Gehoben', 'naturstein' => 'Naturstein / Premium'];
const PREISRAHMEN_EXTRAS = ['estrich' => 'Estrich und Trockenbau', 'gehrung' => 'Gehrungskanten', 'cnc' => 'CNC-Zuschnitte'];
/** du = eine Person, ihr = Paar oder Familie. Alte Snapshots ohne Feld gelten als „du“. */
const PREISRAHMEN_ANREDEN = ['du', 'ihr'];
/** Erlaubte Hero-Bilder (Dateien unter /images/preisrahmen/<schlüssel>.webp, Zuordnung im Frontend). */
const PREISRAHMEN_BILDER = [
    'bad-hell', 'bad-wanne', 'bad-holz', 'bad-marmor', 'gaeste-wc',
    'kueche', 'wohnen', 'wohnen-hell', 'terrasse', 'pool',
];
/** Standardbild je Raumart, wenn im Admin keins gewählt wurde. */
const PREISRAHMEN_BILD_JE_RAUM = [
    'bad' => 'bad-hell', 'gwc' => 'gaeste-wc', 'kueche' => 'kueche',
    'boden' => 'wohnen', 'terrasse' => 'terrasse', 'treppe' => 'wohnen',
];

/**
 * Startwerte der Stellschrauben (Kalkulationshilfe v1, 30.11.2026). So gewählt,
 * dass beide echten SIGNATURE-Kalkulationen von StoneTec in ihrer Spanne landen.
 */
const PREISRAHMEN_DEFAULT_PARAMS = [
    'rate' => 95,
    'hFmt' => ['standard' => 0.9, 'gross' => 1.1, 'xxl' => 3.5],
    'roomF' => ['bad' => 1.0, 'gwc' => 1.2, 'kueche' => 1.0, 'boden' => 0.7, 'terrasse' => 1.1],
    'hStufe' => 5,
    'mat' => ['standard' => 46, 'gehoben' => 75, 'naturstein' => 125],
    'neben' => ['verlegung' => 21.5, 'estrich' => 65],
    'gehrungH' => 0.4,
    'gehrungMaschine' => 450,
    'cnc' => 1000,
    'xxlFracht' => 370,
    'lo' => 0.85,
    'hi' => 1.2,
    'pur' => 0.75,
    'mp' => 1.4,
    'mwst' => 19,
];

/** Gleiche Grenzen wie in admin/preisrahmen-calc.js (LIMITS). */
const PREISRAHMEN_LIMITS = ['lo' => [0.5, 1], 'hi' => [1, 2], 'pur' => [0.3, 1], 'mp' => [1, 3], 'mwst' => [0, 30]];
const PREISRAHMEN_PARAM_MAX = 100000;

/** <home>/preisrahmen — deploy-fest. Für Tests per PREISRAHMEN_DIR überschreibbar. */
function preisrahmen_dir(): string
{
    $override = getenv('PREISRAHMEN_DIR');
    if (is_string($override) && $override !== '') {
        return rtrim($override, '/');
    }
    return dirname(__DIR__, 2) . '/preisrahmen';
}

/** Legt das Verzeichnis samt Sperrdatei an. */
function preisrahmen_ensure_dir(string $dir): bool
{
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) {
        error_log('[preisrahmen] Verzeichnis nicht anlegbar: ' . $dir);
        return false;
    }
    $guard = $dir . '/.htaccess';
    if (!file_exists($guard)) {
        @file_put_contents($guard, "Require all denied\n");
    }
    return true;
}

/** Schreibt atomar (temporäre Datei + rename), damit nie eine halbe Datei gelesen wird. */
function preisrahmen_write_json(string $file, array $data): bool
{
    if (!preisrahmen_ensure_dir(dirname($file))) {
        return false;
    }
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    if ($json === false) {
        return false;
    }
    $tmp = $file . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (@file_put_contents($tmp, $json, LOCK_EX) === false) {
        error_log('[preisrahmen] Schreiben fehlgeschlagen: ' . $file);
        return false;
    }
    return @rename($tmp, $file);
}

function preisrahmen_read_json(string $file): ?array
{
    if (!is_readable($file)) {
        return null;
    }
    $raw = file_get_contents($file);
    $data = $raw === false ? null : json_decode($raw, true);
    return is_array($data) ? $data : null;
}

/* ─── Stellschrauben ─────────────────────────────────────────── */

/** Alle Pfade der Stellschrauben, z. B. "hFmt.xxl". */
function preisrahmen_param_paths(array $tree = PREISRAHMEN_DEFAULT_PARAMS, string $prefix = ''): array
{
    $paths = [];
    foreach ($tree as $key => $value) {
        $path = $prefix === '' ? (string) $key : $prefix . '.' . $key;
        if (is_array($value)) {
            $paths = array_merge($paths, preisrahmen_param_paths($value, $path));
        } else {
            $paths[] = $path;
        }
    }
    return $paths;
}

function preisrahmen_param_get(array $params, string $path)
{
    $value = $params;
    foreach (explode('.', $path) as $key) {
        if (!is_array($value) || !array_key_exists($key, $value)) {
            return null;
        }
        $value = $value[$key];
    }
    return $value;
}

/** Liefert die Pfade, deren Wert fehlt, keine Zahl ist oder außerhalb der Grenzen liegt. */
function preisrahmen_validate_params(array $params): array
{
    $errors = [];
    foreach (preisrahmen_param_paths() as $path) {
        $v = preisrahmen_param_get($params, $path);
        [$min, $max] = PREISRAHMEN_LIMITS[$path] ?? [0, PREISRAHMEN_PARAM_MAX];
        if ((!is_int($v) && !is_float($v)) || !is_finite((float) $v) || $v < $min || $v > $max) {
            $errors[] = $path;
        }
    }
    return $errors;
}

/** Nur bekannte Stellschrauben übernehmen (fremde Schlüssel fallen weg). */
function preisrahmen_clean_params(array $params, array $tree = PREISRAHMEN_DEFAULT_PARAMS): array
{
    $clean = [];
    foreach ($tree as $key => $default) {
        $value = $params[$key] ?? null;
        $clean[$key] = is_array($default)
            ? preisrahmen_clean_params(is_array($value) ? $value : [], $default)
            : $value;
    }
    return $clean;
}

/** Gespeicherte Stellschrauben, sonst (fehlend, kaputt, ungültig) die Startwerte. */
function preisrahmen_params_read(): array
{
    $data = preisrahmen_read_json(preisrahmen_dir() . '/params.json');
    if ($data === null) {
        return PREISRAHMEN_DEFAULT_PARAMS;
    }
    $clean = preisrahmen_clean_params($data);
    return preisrahmen_validate_params($clean) === [] ? $clean : PREISRAHMEN_DEFAULT_PARAMS;
}

/** Speichert gültige Stellschrauben. Rückgabe: fehlerhafte Pfade ([] = gespeichert). */
function preisrahmen_params_write(array $params): array
{
    $clean = preisrahmen_clean_params($params);
    $errors = preisrahmen_validate_params($clean);
    if ($errors !== []) {
        return $errors;
    }
    return preisrahmen_write_json(preisrahmen_dir() . '/params.json', $clean) ? [] : ['speichern'];
}

/* ─── Freigegebene Preisrahmen ───────────────────────────────── */

function preisrahmen_new_id(): string
{
    return bin2hex(random_bytes(8));
}

function preisrahmen_valid_id($id): bool
{
    return is_string($id) && preg_match('/^[a-f0-9]{16}$/', $id) === 1;
}

function preisrahmen_file(string $id): string
{
    return preisrahmen_dir() . '/angebote/' . $id . '.json';
}

/** Freitext: Steuerzeichen raus, getrimmt, gekürzt. */
function preisrahmen_clean_text($value, int $max): string
{
    if (!is_string($value)) {
        return '';
    }
    $value = preg_replace('/[\x00-\x1F\x7F]/u', '', $value) ?? '';
    return mb_substr(trim($value), 0, $max);
}

function preisrahmen_is_number($v, float $min, float $max): bool
{
    return (is_int($v) || is_float($v)) && is_finite((float) $v) && $v >= $min && $v <= $max;
}

/**
 * Baut aus den Admin-Eingaben einen Snapshot, der nur kundentaugliche Felder enthält.
 * @return array{0: ?array, 1: string[]} [Snapshot, Liste fehlerhafter Felder]
 */
function preisrahmen_build_snapshot(array $in, int $now): array
{
    $errors = [];

    $name = preisrahmen_clean_text($in['name'] ?? '', 80);
    if ($name === '') {
        $errors[] = 'name';
    }
    $projekt = preisrahmen_clean_text($in['projekt'] ?? '', 160);
    $ansprechpartner = preisrahmen_clean_text($in['ansprechpartner'] ?? '', 80) ?: 'Tim Dunkerbeck';

    $empfehlung = $in['empfehlung'] ?? 'signature';
    if (!in_array($empfehlung, PREISRAHMEN_PACKAGES, true)) {
        $errors[] = 'empfehlung';
    }

    $anrede = $in['anrede'] ?? 'du';
    if (!in_array($anrede, PREISRAHMEN_ANREDEN, true)) {
        $errors[] = 'anrede';
    }

    $tage = $in['gueltig_tage'] ?? 28;
    if (!is_int($tage) || $tage < 1 || $tage > 90) {
        $errors[] = 'gueltig_tage';
        $tage = 28;
    }

    $raeume = [];
    $rawRooms = $in['raeume'] ?? null;
    if (!is_array($rawRooms) || $rawRooms === [] || count($rawRooms) > 12) {
        $errors[] = 'raeume';
    } else {
        foreach ($rawRooms as $r) {
            $typ = is_array($r) ? ($r['typ'] ?? '') : '';
            $m2 = is_array($r) ? ($r['m2'] ?? null) : null;
            if (!is_string($typ) || !isset(PREISRAHMEN_ROOMS[$typ]) || !preisrahmen_is_number($m2, 0.1, 2000)) {
                $errors[] = 'raeume';
                break;
            }
            $raeume[] = ['typ' => $typ, 'm2' => round((float) $m2, 1)];
        }
    }

    $bild = $in['bild'] ?? '';
    if ($bild === '' || $bild === null) {
        $bild = preisrahmen_default_bild($raeume);
    } elseif (!is_string($bild) || !in_array($bild, PREISRAHMEN_BILDER, true)) {
        $errors[] = 'bild';
    }

    $flaeche = $in['flaeche_m2'] ?? null;
    if (!preisrahmen_is_number($flaeche, 0.1, 10000)) {
        $errors[] = 'flaeche_m2';
    }

    $format = $in['format'] ?? '';
    if (!is_string($format) || !isset(PREISRAHMEN_FORMATS[$format])) {
        $errors[] = 'format';
    }
    $material = $in['material'] ?? '';
    if (!is_string($material) || !isset(PREISRAHMEN_MATERIALS[$material])) {
        $errors[] = 'material';
    }

    $extras = [];
    foreach (is_array($in['extras'] ?? null) ? $in['extras'] : [] as $e) {
        if (is_string($e) && isset(PREISRAHMEN_EXTRAS[$e]) && !in_array($e, $extras, true)) {
            $extras[] = $e;
        }
    }

    $pakete = [];
    $rawPakete = is_array($in['pakete'] ?? null) ? $in['pakete'] : [];
    foreach (PREISRAHMEN_PACKAGES as $key) {
        $p = $rawPakete[$key] ?? null;
        $von = is_array($p) ? ($p['von'] ?? null) : null;
        $bis = is_array($p) ? ($p['bis'] ?? null) : null;
        if (!preisrahmen_is_number($von, 0, 2_000_000) || !preisrahmen_is_number($bis, 1, 2_000_000) || $von > $bis) {
            $errors[] = 'pakete';
            break;
        }
        $pakete[$key] = ['von' => (int) round($von), 'bis' => (int) round($bis)];
    }

    $errors = array_values(array_unique($errors));
    if ($errors !== []) {
        return [null, $errors];
    }

    return [[
        'version' => 1,
        'id' => preisrahmen_new_id(),
        'erstellt_ts' => $now,
        'erstellt' => gmdate('Y-m-d', $now),
        'gueltig_bis' => gmdate('Y-m-d', $now + $tage * 86400),
        'kunde' => $name,
        'projekt' => $projekt,
        'ansprechpartner' => $ansprechpartner,
        'empfehlung' => $empfehlung,
        'anrede' => $anrede,
        'bild' => $bild,
        'raeume' => $raeume,
        'flaeche_m2' => round((float) $flaeche, 1),
        'format' => $format,
        'material' => $material,
        'extras' => $extras,
        'pakete' => $pakete,
    ], []];
}

/** Bad hat Vorrang, sonst die erste Raumart; ohne Räume das helle Bad. */
function preisrahmen_default_bild(array $raeume): string
{
    $typen = array_map(fn($r) => is_array($r) ? (string) ($r['typ'] ?? '') : '', $raeume);
    foreach (['bad', 'gwc'] as $bevorzugt) {
        if (in_array($bevorzugt, $typen, true)) {
            return PREISRAHMEN_BILD_JE_RAUM[$bevorzugt];
        }
    }
    foreach ($typen as $typ) {
        if (isset(PREISRAHMEN_BILD_JE_RAUM[$typ])) {
            return PREISRAHMEN_BILD_JE_RAUM[$typ];
        }
    }
    return 'bad-hell';
}

function preisrahmen_anrede_of(array $s): string
{
    $a = $s['anrede'] ?? 'du';
    return in_array($a, PREISRAHMEN_ANREDEN, true) ? $a : 'du';
}

function preisrahmen_bild_of(array $s): string
{
    $b = $s['bild'] ?? '';
    if (is_string($b) && in_array($b, PREISRAHMEN_BILDER, true)) {
        return $b;
    }
    return preisrahmen_default_bild(is_array($s['raeume'] ?? null) ? $s['raeume'] : []);
}

function preisrahmen_save(array $snapshot): bool
{
    if (!preisrahmen_valid_id($snapshot['id'] ?? null)) {
        return false;
    }
    preisrahmen_ensure_dir(preisrahmen_dir());
    return preisrahmen_write_json(preisrahmen_file($snapshot['id']), $snapshot);
}

function preisrahmen_read($id): ?array
{
    if (!preisrahmen_valid_id($id)) {
        return null;
    }
    $data = preisrahmen_read_json(preisrahmen_file($id));
    return $data !== null && ($data['id'] ?? null) === $id ? $data : null;
}

function preisrahmen_delete($id): bool
{
    if (!preisrahmen_valid_id($id)) {
        return false;
    }
    $file = preisrahmen_file($id);
    return is_file($file) && @unlink($file);
}

/** Alle Snapshots, neueste zuerst. Löscht dabei solche, die älter als 180 Tage sind. */
function preisrahmen_list(?int $now = null): array
{
    $now ??= time();
    $cutoff = $now - PREISRAHMEN_RETENTION_DAYS * 86400;
    $list = [];
    foreach (glob(preisrahmen_dir() . '/angebote/*.json') ?: [] as $file) {
        $data = preisrahmen_read_json($file);
        if ($data === null || !preisrahmen_valid_id($data['id'] ?? null)) {
            continue;
        }
        if ((int) ($data['erstellt_ts'] ?? 0) < $cutoff) {
            @unlink($file);
            continue;
        }
        $list[] = $data;
    }
    usort($list, fn(array $a, array $b): int => ($b['erstellt_ts'] ?? 0) <=> ($a['erstellt_ts'] ?? 0));
    return $list;
}

function preisrahmen_is_expired(array $snapshot, int $now): bool
{
    $bis = strtotime(($snapshot['gueltig_bis'] ?? '1970-01-01') . ' 23:59:59 UTC');
    return $bis === false || $now > $bis;
}

/** Was die öffentliche Seite sieht. Abgelaufen: keine Preise, nur Ansprache und Kontakt. */
function preisrahmen_public_view(array $s, int $now): array
{
    $abgelaufen = preisrahmen_is_expired($s, $now);
    $view = [
        'id' => (string) ($s['id'] ?? ''),
        'kunde' => (string) ($s['kunde'] ?? ''),
        'projekt' => (string) ($s['projekt'] ?? ''),
        'ansprechpartner' => (string) ($s['ansprechpartner'] ?? ''),
        'empfehlung' => (string) ($s['empfehlung'] ?? 'signature'),
        'anrede' => preisrahmen_anrede_of($s),
        'erstellt' => (string) ($s['erstellt'] ?? ''),
        'gueltig_bis' => (string) ($s['gueltig_bis'] ?? ''),
        'abgelaufen' => $abgelaufen,
    ];
    if ($abgelaufen) {
        return $view;
    }
    $view['raeume'] = array_map(
        fn(array $r): array => ['label' => PREISRAHMEN_ROOMS[$r['typ']] ?? '', 'm2' => $r['m2']],
        is_array($s['raeume'] ?? null) ? $s['raeume'] : []
    );
    $view['bild'] = preisrahmen_bild_of($s);
    $view['flaeche_m2'] = $s['flaeche_m2'] ?? 0;
    $view['format'] = PREISRAHMEN_FORMATS[$s['format'] ?? ''] ?? '';
    $view['material'] = PREISRAHMEN_MATERIALS[$s['material'] ?? ''] ?? '';
    $view['extras'] = array_values(array_map(
        fn(string $e): string => PREISRAHMEN_EXTRAS[$e] ?? '',
        is_array($s['extras'] ?? null) ? $s['extras'] : []
    ));
    $view['pakete'] = $s['pakete'] ?? [];
    return $view;
}

/** Zeile für die Anfrage an Hero/Fallback-Mail, wenn sie von einer Preisrahmen-Seite kommt. */
function preisrahmen_lead_line(array $data, string $siteUrl): string
{
    $teile = [];
    if (($data['anliegen'] ?? '') === 'detailplanung') {
        $teile[] = 'Anliegen: Detailplanung (599 €)';
    }
    $id = $data['preisrahmen'] ?? null;
    if (preisrahmen_valid_id($id)) {
        $teile[] = 'Preisrahmen: ' . rtrim($siteUrl, '/') . '/preisrahmen/' . $id;
    }
    return implode(' · ', $teile);
}

/**
 * Antwort des öffentlichen Endpunkts (api/preisrahmen.php), ohne I/O-Seiteneffekte
 * außer dem Lesen — damit testbar.
 * @return array{status: int, body: array}
 */
function preisrahmen_api_response($id, int $now): array
{
    if (!preisrahmen_valid_id($id)) {
        return ['status' => 400, 'body' => ['ok' => false, 'error' => 'Ungültiger Link.']];
    }
    $snapshot = preisrahmen_read($id);
    if ($snapshot === null) {
        return ['status' => 404, 'body' => ['ok' => false, 'error' => 'Dieser Preisrahmen existiert nicht (mehr).']];
    }
    return ['status' => 200, 'body' => ['ok' => true, 'data' => preisrahmen_public_view($snapshot, $now)]];
}
