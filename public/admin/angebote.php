<?php
// Digitale Angebotsseiten im Admin: Hero-PDF auslesen, prüfen, Bilder ergänzen, Link teilen.
// Login, Session und CSRF wie beim Lookbook (auth.php).

declare(strict_types=1);

require __DIR__ . '/auth.php';
require __DIR__ . '/angebot_view.php';

admin_start_session();
if (!admin_is_logged_in()) {
    header('Location: index.php');
    exit;
}

header('Cache-Control: no-store');

$cfg = admin_config();
$siteUrl = rtrim(lead_env('SITE_URL', $cfg) ?: 'https://stonetec-bocholt.de', '/');

$boot = [
    'csrf' => admin_csrf_token(),
    'liste' => angebot_admin_list(),
    'pakete' => angebot_pakete_read(),
    'siteUrl' => $siteUrl,
    'auslesen' => lead_env('ANTHROPIC_API_KEY', $cfg) !== '',
];
$bilder = [
    'bad-hell' => 'Bad, hell mit Rundspiegel', 'bad-wanne' => 'Bad mit freistehender Wanne',
    'bad-holz' => 'Bad mit Holz und Doppelwaschtisch', 'bad-marmor' => 'Bad, Großformat Marmoroptik',
    'gaeste-wc' => 'Gäste-WC / kleines Bad', 'kueche' => 'Küche', 'wohnen' => 'Wohnraum, Großformat-Boden',
    'wohnen-hell' => 'Wohnraum, hell', 'terrasse' => 'Terrasse', 'pool' => 'Terrasse mit Pool',
];
$bereiche = [
    'badezimmer' => 'Bad', 'wohnraum' => 'Wohnraum und Boden', 'terrasse' => 'Terrasse und Pool',
    'manufaktur' => 'Keramikmanufaktur', 'details' => 'Details',
];
?>
<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>Angebotsseiten — stonetec</title>
  <link rel="stylesheet" href="admin.css">
</head>
<body class="pr">
  <header class="kopf">
    <h1>Angebotsseiten</h1>
    <nav class="navi" aria-label="Admin">
      <a href="index.php">Lookbook</a>
      <a href="preisrahmen.php">Preisrahmen</a>
      <a href="angebote.php" aria-current="page">Angebote</a>
      <a class="abmelden" href="index.php?logout=1">Abmelden</a>
    </nav>
  </header>

  <main class="pr-inhalt an-inhalt">
    <p class="pr-lede">Angebots-PDF aus Hero hochladen, jeden Wert prüfen, speichern. Mit dem Speichern ist die persönliche Seite online. Das PDF selbst wird nicht gespeichert.</p>

    <section class="pr-panel" aria-labelledby="h-pdf">
      <h2 id="h-pdf">1. Angebot auslesen</h2>
      <?php if (!$boot['auslesen']): ?>
        <p class="an-hinweis">Das automatische Auslesen ist noch nicht eingerichtet (<code>ANTHROPIC_API_KEY</code> fehlt in der Konfiguration). Bis dahin das Formular von Hand ausfüllen.</p>
      <?php endif; ?>
      <div class="an-zeile">
        <input type="file" id="pdf" accept="application/pdf,.pdf" aria-label="Angebots-PDF"<?= $boot['auslesen'] ? '' : ' disabled' ?>>
        <button type="button" class="pr-primary" id="auslesen"<?= $boot['auslesen'] ? '' : ' disabled' ?>>PDF auslesen</button>
        <button type="button" class="pr-secondary" id="leer">Von Hand ausfüllen</button>
      </div>
      <p class="klein" id="lauf" role="status" hidden>Das Angebot wird gelesen. Das dauert meist ein bis zwei Minuten …</p>
    </section>

    <form class="pr-panel an-form" id="formular" novalidate hidden>
      <div class="an-kopf">
        <h2 id="form-titel">2. Prüfen und speichern</h2>
        <button type="button" class="pr-link" id="abbrechen">Abbrechen</button>
      </div>
      <div class="an-warnungen" id="warnungen" role="alert" hidden></div>

      <div class="an-raster">
        <label>Name auf der Seite *<input type="text" id="f-kunde" maxlength="80" placeholder="z. B. Erika oder Erika und Max"></label>
        <label>Anrede *<select id="f-anrede"><option value="">bitte wählen</option><option value="du">eine Person (du, dein)</option><option value="ihr">Paar oder Familie (ihr, euer)</option></select></label>
        <label>Angebotsnummer *<input type="text" id="f-angebotsnummer" maxlength="40"></label>
        <label>Angebotsdatum *<input type="date" id="f-angebotsdatum"></label>
        <label>Gültig (Tage ab Datum)<input type="number" id="f-gueltig_tage" min="1" max="120" step="1"></label>
        <label>Mehrwertsteuer %<input type="number" id="f-mwst" min="0" max="30" step="0.1"></label>
        <label>Projekt (kurz, ohne Adresse)<input type="text" id="f-projekt" maxlength="160" placeholder="z. B. Bad und Gäste-WC"></label>
        <label>Ausführungszeitraum<input type="text" id="f-zeitraum" maxlength="80" placeholder="z. B. März/April"></label>
        <label>Ansprechpartner *<input type="text" id="f-ansprechpartner" maxlength="80"></label>
        <label>Titelbild, falls kein eigenes hochgeladen wird<select id="f-titelbild">
          <option value="">automatisch</option>
          <?php foreach ($bilder as $key => $label): ?>
            <option value="<?= htmlspecialchars($key) ?>"><?= htmlspecialchars($label) ?></option>
          <?php endforeach; ?>
        </select></label>
      </div>

      <fieldset class="an-gruppe">
        <legend>Referenzfotos auf der Seite zu diesen Bereichen</legend>
        <div class="an-haken">
          <?php foreach ($bereiche as $key => $label): ?>
            <label class="pr-check"><input type="checkbox" name="bereich" value="<?= htmlspecialchars($key) ?>"><span><?= htmlspecialchars($label) ?></span></label>
          <?php endforeach; ?>
        </div>
      </fieldset>

      <label>Fliesenauswahl, je Zeile „Raum: Fliese“<textarea id="f-fliesen" rows="3"></textarea></label>

      <div id="varianten" class="an-varianten"></div>
      <button type="button" class="pr-add" id="variante-neu">+ Paket hinzufügen</button>

      <button type="submit" class="pr-primary" id="speichern">Speichern und online stellen</button>
    </form>

    <section class="pr-block" aria-labelledby="h-liste">
      <h2 id="h-liste">Angebotsseiten</h2>
      <p class="klein">Nach Ablauf der Gültigkeit zeigt eine Seite keine Preise mehr. 180 Tage nach dem Anlegen wird sie mit allen Bildern gelöscht. Eine Paketwahl ist noch keine Beauftragung.</p>
      <div id="liste"></div>
    </section>

    <details class="pr-knobs">
      <summary>Paketbeschreibungen (gelten für alle Angebote)</summary>
      <div class="pr-knob-body">
        <p class="klein">Die Beschreibung wird über den Paketnamen zugeordnet. Hier keine Leistungen zusagen: Was enthalten ist, kommt aus dem jeweiligen Angebot.</p>
        <div id="pakete" class="an-varianten"></div>
        <div class="pr-knob-actions">
          <button type="button" class="pr-add" id="paket-neu">+ Beschreibung</button>
          <button type="button" class="pr-primary" id="pakete-speichern">Beschreibungen speichern</button>
        </div>
      </div>
    </details>
  </main>

  <div id="statusleiste" class="statusleiste" role="status" hidden></div>
  <script>window.ANGEBOTE = <?= json_encode($boot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;</script>
  <script type="module" src="angebote.js"></script>
</body>
</html>
