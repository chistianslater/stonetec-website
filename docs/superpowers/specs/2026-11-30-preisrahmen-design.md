# Preisrahmen: Kalkulationshilfe im Admin und Kunden-Seite

Stand: 30.11.2026 · Branch `feat/preisrahmen`

## Zweck

Ergebnis der Besprechung mit Tim und Laura am 30.11.2026: Interessenten bekommen
früh eine ehrliche, **unverbindliche Preisspanne** statt eines scheinbar exakten
Preises. Verbindlich wird der Preis erst mit der **Detailplanung (599 €, bei
Auftrag angerechnet)**. Die Kalkulationshilfe rechnet nach Projektaufwand (Fläche,
Format, Räume, Extras), nicht nach Paket. Kalibriert ist sie an zwei echten
SIGNATURE-Kalkulationen (38.078 € und 15.808 € netto), beide liegen in der Spanne.

## Bausteine

| Teil | Datei | Zugriff |
|---|---|---|
| Rechenlogik (rein, ohne Zahlenwerte) | `public/admin/preisrahmen-calc.js` | öffentlich abrufbar, enthält keine Betriebsinterna |
| Admin-Oberfläche | `public/admin/preisrahmen.php` + `preisrahmen.js` | Admin-Login (wie Lookbook) |
| Admin-Aktionen (JSON) | `public/admin/preisrahmen_actions.php` | Login + CSRF, nur POST |
| Ablage + Startwerte | `public/api/preisrahmen_store.php` | nur per `require` |
| Öffentlicher Lesezugriff | `public/api/preisrahmen.php?id=…` | jeder mit Link |
| Kunden-Seite | `src/pages/Preisrahmen.jsx`, `src/components/preisrahmen/*` | Route `/preisrahmen/:id`, noindex |
| Paketinhalte (zu bestätigen) | `src/components/preisrahmen/paketInhalte.js` | zentral gepflegt |

## Datenfluss

1. Admin gibt Räume, Format, Material und Extras ein. Der Browser rechnet live mit den
   Stellschrauben, die der Server erst nach dem Login ausliefert.
2. „Preisrahmen freigeben“ schickt einen **Snapshot** an `preisrahmen_actions.php`:
   Anrede, Projekt, Räume (Art + m²), Fläche, Format, Material, Extras, gerundete
   **Brutto**-Spannen je Paket, Empfehlung, Ansprechpartner, Gültigkeit (Standard 28 Tage).
   Der Server prüft jedes Feld gegen feste Listen und Grenzen und speichert nichts anderes.
3. Der Kunde öffnet `/preisrahmen/<16 Zeichen hex>`. Die Seite lädt die öffentliche Sicht.
   Nach Ablauf der Gültigkeit liefert der Endpunkt keine Preise mehr; die Seite zeigt
   dann einen Hinweis und den Weg zur neuen Anfrage.
4. CTA „Festpreis anfragen“ führt zum eingebetteten Anfrageformular, vorbelegt mit
   „Detailplanung (599 €)“ und der Preisrahmen-ID. `lead.php` setzt die Zeile
   `Anliegen: Detailplanung (599 €) · Preisrahmen: <Link>` an den Anfang des
   Hero-Kommentars (auch in der Fallback-Mail). Daneben steht die Telefonnummer.

## Ablage (deploy-fest, außerhalb public_html)

```
<home>/preisrahmen/
  .htaccess            Require all denied
  params.json          Stellschrauben (fehlt sie → Startwerte aus preisrahmen_store.php)
  angebote/<id>.json   freigegebene Preisrahmen
```

Lokal mit `php -S` entsteht der Ordner als `/preisrahmen` im Repo (in `.gitignore`).

## Tracking (GA4 über `trackEvent`)

`preisrahmen_view` (empfehlung), `preisrahmen_cta_click` (ort: hero/telefon),
`preisrahmen_info_open` (thema), `preisrahmen_scroll` (prozent: 50/90, je einmal).
Keine IDs oder Namen in den Events. Abschluss misst weiter `generate_lead`.

## Datenschutz

Gespeichert werden die Anrede bzw. der Vorname des Kunden und eine kurze
Projektbeschreibung. Snapshots werden **180 Tage** nach Erstellung beim nächsten
Laden der Admin-Liste automatisch gelöscht; einzeln löschbar im Admin.
**Offen:** Datenschutzerklärung um die Preisrahmen-Seite ergänzen (Zweck, Speicherdauer).

## Offene Punkte

- Paketinhalte in `paketInhalte.js` von StoneTec fachlich bestätigen lassen.
- Stellschrauben mit Tim an 3–5 echten Projekten prüfen und im Admin speichern.
- Datenschutzerklärung ergänzen (siehe oben).
- Deploy: nach Merge über den üblichen Hostinger-Build; der Ordner `<home>/preisrahmen`
  wird beim ersten Speichern automatisch angelegt.
