<?php
// Preisrahmen-Kalkulationshilfe im Admin.
// Login, Session und CSRF wie beim Lookbook (auth.php). Die Stellschrauben kommen
// erst nach dem Login vom Server und stehen nie im öffentlichen Webroot.

declare(strict_types=1);

require __DIR__ . '/auth.php';
require __DIR__ . '/../api/preisrahmen_store.php';

admin_start_session();
if (!admin_is_logged_in()) {
    header('Location: index.php');
    exit;
}

$cfg = admin_config();
$siteUrl = rtrim(getenv('SITE_URL') ?: ($cfg['SITE_URL'] ?? 'https://stonetec-bocholt.de'), '/');

/** Admin-Liste: öffentliche Sicht plus ID; abgelaufene ohne Preise. */
function preisrahmen_admin_list(): array
{
    $now = time();
    return array_map(fn(array $s): array => preisrahmen_public_view($s, $now), preisrahmen_list($now));
}

$boot = [
    'csrf' => admin_csrf_token(),
    'params' => preisrahmen_params_read(),
    'defaults' => PREISRAHMEN_DEFAULT_PARAMS,
    'liste' => preisrahmen_admin_list(),
    'siteUrl' => $siteUrl,
];
?>
<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>Preisrahmen — stonetec</title>
  <link rel="stylesheet" href="admin.css">
</head>
<body class="pr">
  <header class="kopf">
    <h1>Preisrahmen</h1>
    <nav class="navi" aria-label="Admin">
      <a href="index.php">Lookbook</a>
      <a href="preisrahmen.php" aria-current="page">Preisrahmen</a>
      <a href="angebote.php">Angebote</a>
      <a class="abmelden" href="index.php?logout=1">Abmelden</a>
    </nav>
  </header>

  <main class="pr-inhalt">
    <p class="pr-lede">Eckdaten eingeben, Spanne prüfen, für den Kunden freigeben. Der Kunde sieht nur die Brutto-Spannen der drei Pakete, keine Stunden und keine Stellschrauben.</p>

    <div class="pr-grid">
      <div class="pr-col">
        <section class="pr-block" aria-labelledby="h-rooms">
          <div class="pr-head">
            <h2 id="h-rooms">Räume</h2>
            <p class="klein">Ist die Fliesenfläche bekannt, einfach eintragen. Sonst wird sie geschätzt.</p>
          </div>
          <div class="pr-rooms" id="rooms"></div>
          <button type="button" class="pr-add" id="add-room">+ Raum hinzufügen</button>
        </section>

        <section class="pr-block" aria-labelledby="h-fmt">
          <h2 id="h-fmt">Fliesenformat</h2>
          <div class="pr-seg" id="format"></div>
        </section>

        <section class="pr-block" aria-labelledby="h-mat">
          <h2 id="h-mat">Material</h2>
          <div class="pr-seg" id="material"></div>
        </section>

        <section class="pr-block" aria-labelledby="h-extra">
          <h2 id="h-extra">Umfang und Extras</h2>
          <label class="pr-check"><input type="checkbox" id="estrich"><span>Estrich und Trockenbau gehören dazu<small>Sonst nur reine Verlegearbeiten. Ändert vor allem das Nebenmaterial.</small></span></label>
          <label class="pr-check"><input type="checkbox" id="gehrung"><span>Gehrungskanten statt Schiene<small>Mehr Stunden pro m² plus Maschinenzeit für Gehrung und Sockel.</small></span></label>
          <label class="pr-check"><input type="checkbox" id="cnc"><span>CNC- bzw. Wasserstrahl-Zuschnitte<small>Zum Beispiel Nischen, Waschtischplatten, Sonderformen.</small></span></label>
        </section>
      </div>

      <aside class="pr-col pr-result" aria-live="polite">
        <div class="pr-slab">
          <div class="pr-eyebrow">Unverbindlicher Preisrahmen · SIGNATURE</div>
          <div class="pr-range" id="range"></div>
          <div class="pr-toggle" role="group" aria-label="Preisanzeige">
            <button type="button" id="t-brutto" aria-pressed="true">Brutto</button>
            <button type="button" id="t-netto" aria-pressed="false">Netto</button>
          </div>
          <div class="pr-pkgs" id="pkgs"></div>
        </div>

        <div class="pr-panel">
          <h2>So kommt die Spanne zustande</h2>
          <table class="pr-table" id="breakdown"></table>
        </div>

        <form class="pr-panel pr-freigabe" id="freigabe" novalidate>
          <h2>Für den Kunden freigeben</h2>
          <label for="f-name">Name auf der Seite</label>
          <input type="text" id="f-name" maxlength="80" placeholder="z. B. Linda oder Linda und Max" required>
          <label for="f-anrede">Anrede</label>
          <select id="f-anrede">
            <option value="du" selected>eine Person (du, dein)</option>
            <option value="ihr">Paar oder Familie (ihr, euer)</option>
          </select>
          <label for="f-projekt">Projekt (kurz)</label>
          <input type="text" id="f-projekt" maxlength="160" placeholder="z. B. Badsanierung mit Gäste-WC">
          <div class="pr-two">
            <div>
              <label for="f-empfehlung">Empfohlenes Paket</label>
              <select id="f-empfehlung">
                <option value="pur">PUR</option>
                <option value="signature" selected>SIGNATURE</option>
                <option value="masterpiece">MASTERPIECE</option>
              </select>
            </div>
            <div>
              <label for="f-tage">Gültig (Tage)</label>
              <input type="number" id="f-tage" min="1" max="90" step="1" value="28">
            </div>
          </div>
          <label for="f-bild">Bild oben auf der Seite</label>
          <select id="f-bild">
            <option value="" selected>automatisch nach Raumart</option>
            <option value="bad-hell">Bad, hell mit Rundspiegel</option>
            <option value="bad-wanne">Bad mit freistehender Wanne</option>
            <option value="bad-holz">Bad mit Holz und Doppelwaschtisch</option>
            <option value="bad-marmor">Bad, Großformat Marmoroptik</option>
            <option value="gaeste-wc">Gäste-WC / kleines Bad</option>
            <option value="kueche">Küche</option>
            <option value="wohnen">Wohnraum, Großformat-Boden</option>
            <option value="wohnen-hell">Wohnraum, hell</option>
            <option value="terrasse">Terrasse</option>
            <option value="pool">Terrasse mit Pool</option>
          </select>
          <img id="f-bild-vorschau" class="pr-bild-vorschau" alt="" width="320" height="213" hidden>
          <label for="f-ansprech">Ansprechpartner</label>
          <input type="text" id="f-ansprech" maxlength="80" value="Tim Dunkerbeck">
          <button type="submit" class="pr-primary">Preisrahmen freigeben</button>
          <div class="pr-neu" id="neu" hidden></div>
        </form>
      </aside>
    </div>

    <details class="pr-knobs" id="knobs">
      <summary>Stellschrauben <span class="pr-badge" id="knob-state" hidden>nicht gespeichert</span></summary>
      <div class="pr-knob-body">
        <div class="pr-knob-actions">
          <button type="button" class="pr-primary" id="knob-save">Stellschrauben speichern</button>
          <button type="button" class="pr-secondary" id="knob-reset">Startwerte wiederherstellen</button>
        </div>
        <div id="knob-body"></div>
      </div>
    </details>

    <section class="pr-block pr-liste-block" aria-labelledby="h-liste">
      <h2 id="h-liste">Freigegebene Preisrahmen</h2>
      <p class="klein">Links sind 180 Tage abrufbar und werden danach automatisch gelöscht. Nach Ablauf der Gültigkeit zeigt die Seite keine Preise mehr.</p>
      <div id="liste"></div>
    </section>
  </main>

  <div id="statusleiste" class="statusleiste" hidden></div>
  <script>window.PREISRAHMEN = <?= json_encode($boot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;</script>
  <script type="module" src="preisrahmen.js"></script>
</body>
</html>
