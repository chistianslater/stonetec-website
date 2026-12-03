<?php
// Aufbereitung der Angebote für den Admin (Liste und Fehlermeldungen).

declare(strict_types=1);

require_once __DIR__ . '/../api/angebot_store.php';

/** Vollständige Angebote plus Paketwahlen — nur für den angemeldeten Admin. */
function angebot_admin_list(): array
{
    $now = time();
    return array_map(function (array $a) use ($now): array {
        return array_merge($a, [
            'abgelaufen' => angebot_is_expired($a, $now),
            'bilder' => array_map(
                fn(array $b): array => $b + ['src' => angebot_bild_url($a['id'], $b['datei'])],
                array_values($a['bilder'] ?? [])
            ),
            'wahlen' => angebot_wahlen_read($a['id']),
        ]);
    }, angebot_list($now));
}

/** Technische Fehlerschlüssel in lesbare Feldnamen. */
function angebot_fehlernamen(array $errors): array
{
    $namen = [
        'kunde' => 'Name', 'anrede' => 'Anrede', 'angebotsnummer' => 'Angebotsnummer',
        'angebotsdatum' => 'Angebotsdatum', 'ansprechpartner' => 'Ansprechpartner',
        'gueltig_tage' => 'Gültigkeit', 'mwst' => 'Mehrwertsteuer', 'varianten' => 'Pakete (1 bis 3)',
        'varianten.namen_doppelt' => 'Paketnamen (doppelt)', 'besprochen' => 'besprochenes Paket',
        'titelbild' => 'Titelbild',
    ];
    return array_map(function (string $e) use ($namen): string {
        if (preg_match('/^varianten\.(\d+)(?:\.([a-z_]+))?$/', $e, $m) === 1) {
            $zuLang = fn(string $f): string => $f . ' (zu lang oder zu viele Zeilen)';
            $feld = [
                'name' => 'Name', 'preis_netto' => 'Preis', 'claim' => $zuLang('Claim'),
                'beschreibung' => $zuLang('Beschreibung'), 'vorteile' => $zuLang('Vorteile'),
                'umfang' => $zuLang('Umfang'), 'ausfuehrung' => $zuLang('Ausführung'), 'zusatz' => $zuLang('Zusatzdetails'),
            ][$m[2] ?? ''] ?? '';
            return trim('Paket ' . $m[1] . ' ' . $feld);
        }
        return $namen[$e] ?? $e;
    }, $errors);
}
