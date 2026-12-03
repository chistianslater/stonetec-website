// Bedienlogik der Angebotsseiten im Admin. Gespeichert wird über angebot_actions.php.
import { parsePreis, preisText, zeilen, parseFliesen, fliesenText, ausschluesse } from './angebote-parse.js'

const BOOT = window.ANGEBOTE
const $ = (id) => document.getElementById(id)
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const datumDe = (iso) => String(iso ?? '').split('-').reverse().join('.')
const brutto = (netto, mwst) => Math.round(netto * (1 + mwst / 100) * 100) / 100
const MAX_VARIANTEN = 3
const TEXTFELDER = ['kunde', 'anrede', 'angebotsnummer', 'angebotsdatum', 'projekt', 'zeitraum', 'ansprechpartner', 'titelbild']
const LISTEN = [
  ['vorteile', 'Deine Vorteile (auf der Karte sichtbar sind die ersten vier)'],
  ['umfang', 'Umfang und Flächen'],
  ['ausfuehrung', 'Ausführung, auch „nicht enthalten“'],
  ['zusatz', 'Zusatzdetails'],
]
const leereVariante = () => ({ name: '', claim: '', beschreibung: '', preisEingabe: '', vorteile: '', umfang: '', ausfuehrung: '', zusatz: '' })

let liste = BOOT.liste
let pakete = BOOT.pakete
/** Formularzustand; id leer = neues Angebot. */
let form = null
let ungespeichert = false

/* ─── Statusmeldung und Server ──────────────────────────────── */
let statusTimer = null
function melden(text, istFehler) {
  const el = $('statusleiste')
  el.textContent = text
  el.classList.toggle('fehlerhaft', Boolean(istFehler))
  el.hidden = false
  clearTimeout(statusTimer)
  statusTimer = setTimeout(() => { el.hidden = true }, istFehler ? 9000 : 3500)
}

async function senden(felder) {
  const body = new FormData()
  body.append('csrf', BOOT.csrf)
  for (const [name, wert] of Object.entries(felder)) {
    if (Array.isArray(wert)) for (const w of wert) body.append(`${name}[]`, w)
    else body.append(name, wert)
  }
  try {
    const res = await fetch('angebot_actions.php', { method: 'POST', body, credentials: 'same-origin' })
    const daten = await res.json().catch(() => ({ ok: false, message: `Unerwartete Antwort vom Server (${res.status}).` }))
    melden(daten.message || (daten.ok ? 'Gespeichert.' : 'Fehlgeschlagen.'), !daten.ok)
    if (daten.liste) { liste = daten.liste; renderListe() }
    return daten
  } catch {
    melden('Keine Verbindung zum Server.', true)
    return { ok: false }
  }
}

/* ─── Formular ──────────────────────────────────────────────── */
function formAus(a, id = '') {
  const varianten = (a.varianten?.length ? a.varianten : [leereVariante()]).map((v) => ({
    ...leereVariante(),
    ...v,
    preisEingabe: preisText(v.preis_netto),
    ...Object.fromEntries(LISTEN.map(([k]) => [k, Array.isArray(v[k]) ? v[k].join('\n') : ''])),
  }))
  return {
    id,
    ...Object.fromEntries(TEXTFELDER.map((k) => [k, a[k] ?? ''])),
    ansprechpartner: a.ansprechpartner ?? 'Tim Dunkerbeck',
    gueltig_tage: a.gueltig_tage ?? 28,
    mwst: a.mwst ?? 19,
    bereiche: a.bereiche ?? [],
    fliesen: fliesenText(a.fliesen),
    besprochen: Number.isInteger(a.besprochen) ? a.besprochen : null,
    varianten,
  }
}

/** Liest die Eingaben zurück in den Zustand (vor jedem Neuzeichnen und vor dem Speichern). */
function ablesen() {
  if (!form) return
  const gewaehlt = document.querySelector('input[name="besprochen"]:checked')
  form = {
    ...form,
    ...Object.fromEntries(TEXTFELDER.map((k) => [k, $(`f-${k}`).value])),
    gueltig_tage: Number($('f-gueltig_tage').value),
    mwst: $('f-mwst').value.trim() === '' ? null : Number($('f-mwst').value),
    fliesen: $('f-fliesen').value,
    bereiche: [...document.querySelectorAll('input[name="bereich"]:checked')].map((el) => el.value),
    besprochen: gewaehlt ? Number(gewaehlt.value) : null,
    varianten: form.varianten.map((v, i) => ({
      ...v,
      ...Object.fromEntries(['name', 'claim', 'beschreibung', 'preisEingabe', ...LISTEN.map(([k]) => k)]
        .map((k) => [k, $(`v${i}-${k}`).value])),
    })),
  }
}

function bruttoText(eingabe) {
  const netto = parsePreis(eingabe)
  if (form.mwst === null) return 'Mehrwertsteuer fehlt'
  return netto === null ? 'Preis fehlt oder ist nicht lesbar' : `brutto ${preisText(brutto(netto, form.mwst))} €`
}

/** Zeigt vor dem Speichern, was der Kunde als „Nicht enthalten“ sieht. */
function nichtHtml(v) {
  const treffer = ausschluesse(LISTEN.flatMap(([k]) => zeilen(v[k])))
  return treffer.length
    ? `<strong>Auf der Seite unter „Nicht enthalten“:</strong><ul>${treffer.map((z) => `<li>${esc(z)}</li>`).join('')}</ul>`
    : '<strong>Keine Zeile als „nicht enthalten“ erkannt.</strong> Gibt es Ausschlüsse im Angebot, bitte mit „nicht enthalten“ formulieren.'
}

function renderVarianten() {
  $('varianten').innerHTML = form.varianten.map((v, i) => {
    const feld = (k, label, extra = '') => `<label>${label}<input type="text" id="v${i}-${k}" value="${esc(v[k])}"${extra}></label>`
    const area = (k, label, rows) => `<label>${label}<textarea id="v${i}-${k}" rows="${rows}">${esc(v[k])}</textarea></label>`
    return `<fieldset class="an-variante">
      <legend>Paket ${i + 1}</legend>
      <div class="an-kopf">
        <label class="pr-check"><input type="radio" name="besprochen" value="${i}"${form.besprochen === i ? ' checked' : ''}><span>Das haben wir besprochen *</span></label>
        <button type="button" class="pr-link pr-danger" data-weg="${i}"${form.varianten.length < 2 ? ' disabled' : ''}>Paket entfernen</button>
      </div>
      <div class="an-raster">
        ${feld('name', 'Paketname *', ' maxlength="60"')}
        ${feld('claim', 'Claim', ' maxlength="160"')}
        <label>Preis netto in € *<input type="text" inputmode="decimal" id="v${i}-preisEingabe" data-preis="${i}" value="${esc(v.preisEingabe)}"><small id="v${i}-brutto">${esc(bruttoText(v.preisEingabe))}</small></label>
      </div>
      ${area('beschreibung', 'Beschreibung aus dem Angebot (nur sichtbar ohne zentrale Paketbeschreibung)', 2)}
      <p class="klein">In den folgenden Feldern gilt: eine Zeile je Punkt.</p>
      ${LISTEN.map(([k, label]) => area(k, label, 4)).join('')}
      <div class="an-nicht" id="v${i}-nicht">${nichtHtml(v)}</div>
    </fieldset>`
  }).join('')
  $('variante-neu').hidden = form.varianten.length >= MAX_VARIANTEN
}

function renderForm(warnungen = []) {
  $('formular').hidden = false
  $('form-titel').textContent = form.id ? `Angebot ${form.angebotsnummer} bearbeiten` : '2. Prüfen und speichern'
  $('speichern').textContent = form.id ? 'Änderungen speichern' : 'Speichern und online stellen'
  for (const k of TEXTFELDER) $(`f-${k}`).value = form[k]
  $('f-gueltig_tage').value = form.gueltig_tage
  $('f-mwst').value = form.mwst
  $('f-fliesen').value = form.fliesen
  for (const el of document.querySelectorAll('input[name="bereich"]')) el.checked = form.bereiche.includes(el.value)
  const w = $('warnungen')
  w.hidden = warnungen.length === 0
  w.innerHTML = warnungen.length ? `<strong>Bitte prüfen</strong><ul>${warnungen.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''
  renderVarianten()
}

function oeffnen(neu, warnungen) {
  form = neu
  ungespeichert = false
  renderForm(warnungen)
  $('formular').scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function schliessen() {
  form = null
  ungespeichert = false
  $('formular').hidden = true
  $('pdf').value = ''
}

const verwerfenOk = () => !ungespeichert || window.confirm('Nicht gespeicherte Eingaben verwerfen?')

$('leer').addEventListener('click', () => { if (verwerfenOk()) oeffnen(formAus({})) })
$('abbrechen').addEventListener('click', () => { if (verwerfenOk()) schliessen() })

$('auslesen').addEventListener('click', async () => {
  const datei = $('pdf').files[0]
  if (!datei) { melden('Bitte zuerst eine PDF-Datei wählen.', true); return }
  ablesen()
  const id = form?.id ?? ''
  if (id && !window.confirm(`Du bearbeitest Angebot ${form.angebotsnummer}. Die Felder mit dem neuen PDF überschreiben? Der Link bleibt gleich.`)) return
  if (!id && !verwerfenOk()) return
  $('auslesen').disabled = true
  $('lauf').hidden = false
  const r = await senden({ action: 'extract', pdf: datei })
  $('auslesen').disabled = false
  $('lauf').hidden = true
  if (r.ok) {
    oeffnen(formAus(r.felder, id), r.warnungen)
    ungespeichert = true
  }
})

$('formular').addEventListener('input', () => {
  ungespeichert = true
  ablesen()
  form.varianten.forEach((v, i) => {
    $(`v${i}-brutto`).textContent = bruttoText(v.preisEingabe)
    $(`v${i}-nicht`).innerHTML = nichtHtml(v)
  })
})

$('variante-neu').addEventListener('click', () => {
  ablesen()
  form = { ...form, varianten: [...form.varianten, leereVariante()] }
  ungespeichert = true
  renderVarianten()
})

$('varianten').addEventListener('click', (e) => {
  const i = e.target.dataset?.weg
  if (i === undefined) return
  ablesen()
  const weg = Number(i)
  const b = form.besprochen
  form = {
    ...form,
    varianten: form.varianten.filter((_, n) => n !== weg),
    besprochen: b === null || b === weg ? null : b > weg ? b - 1 : b,
  }
  ungespeichert = true
  renderVarianten()
})

$('formular').addEventListener('submit', async (e) => {
  e.preventDefault()
  ablesen()
  const payload = {
    ...Object.fromEntries(TEXTFELDER.map((k) => [k, form[k]])),
    gueltig_tage: form.gueltig_tage,
    mwst: form.mwst,
    bereiche: form.bereiche,
    fliesen: parseFliesen(form.fliesen),
    besprochen: form.besprochen,
    varianten: form.varianten.map((v) => ({
      name: v.name,
      claim: v.claim,
      beschreibung: v.beschreibung,
      preis_netto: parsePreis(v.preisEingabe),
      ...Object.fromEntries(LISTEN.map(([k]) => [k, zeilen(v[k])])),
    })),
  }
  $('speichern').disabled = true
  const r = await senden({ action: 'save', id: form.id, payload: JSON.stringify(payload) })
  $('speichern').disabled = false
  if (r.ok) {
    schliessen()
    document.querySelector(`[data-angebot="${r.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
})

window.addEventListener('beforeunload', (e) => { if (ungespeichert) e.preventDefault() })

/* ─── Liste ─────────────────────────────────────────────────── */
const zeitDe = (ts) => new Date(ts * 1000).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })

function wahlHtml(w) {
  return `<li><b>${esc(w.paket)}</b> · ${preisText(w.brutto)} € · ${esc(zeitDe(w.ts))}
    ${w.telefon ? ` · Rückruf: ${esc(w.telefon)}` : ''}${w.nachricht ? `<br>„${esc(w.nachricht)}“` : ''}
    ${w.mail_ok ? '' : '<br><span class="pr-badge">Mail ging nicht raus, bitte selbst melden</span>'}</li>`
}

function angebotHtml(a) {
  const url = `${BOOT.siteUrl}/angebot/${a.id}`
  const optionen = ['<option value="">alle Pakete</option>', ...a.varianten.map((v) => `<option value="${esc(v.name)}">${esc(v.name)}</option>`)].join('')
  return `<li class="an-angebot" data-angebot="${a.id}">
    <div class="pr-liste-text">
      <strong>${esc(a.kunde)}</strong> · ${esc(a.angebotsnummer)}${a.abgelaufen ? ' <span class="pr-badge">abgelaufen</span>' : ''}
      <small>${esc(a.projekt)} · gültig bis ${datumDe(a.gueltig_bis)}</small>
    </div>
    <div class="pr-liste-aktionen">
      <button type="button" class="pr-link" data-kopieren="${esc(url)}">Link kopieren</button>
      <a class="pr-link" href="/angebot/${a.id}" target="_blank" rel="noopener noreferrer">Ansehen</a>
      <button type="button" class="pr-link" data-bearbeiten="${a.id}">Bearbeiten</button>
      <button type="button" class="pr-link pr-danger" data-loeschen="${a.id}">Löschen</button>
    </div>
    ${a.wahlen.length ? `<ul class="an-wahlen">${a.wahlen.map(wahlHtml).join('')}</ul>` : ''}
    <div class="an-bilder">
      ${a.bilder.map((b) => `<figure><img src="${esc(b.src)}" alt="" width="120" height="80" loading="lazy"><figcaption>${esc(b.paket || 'alle')}<button type="button" class="pr-link pr-danger" data-bild-weg="${a.id}" data-datei="${esc(b.datei)}">Entfernen</button></figcaption></figure>`).join('')}
    </div>
    <div class="an-zeile">
      <label class="an-datei">Visualisierungen hinzufügen<input type="file" accept="image/jpeg,image/png,image/webp" multiple></label>
      <label>zeigt<select>${optionen}</select></label>
      <button type="button" class="pr-secondary" data-bild-neu="${a.id}">Hochladen</button>
    </div>
  </li>`
}

function renderListe() {
  $('liste').innerHTML = liste.length
    ? `<ul class="pr-liste">${liste.map(angebotHtml).join('')}</ul>`
    : '<p class="klein">Noch keine Angebotsseite angelegt.</p>'
}

$('liste').addEventListener('click', async (e) => {
  const d = e.target.dataset
  if (!d) return
  if (d.kopieren) {
    try { await navigator.clipboard.writeText(d.kopieren); melden('Link kopiert.') } catch { window.prompt('Link kopieren:', d.kopieren) }
  } else if (d.bearbeiten) {
    const a = liste.find((x) => x.id === d.bearbeiten)
    if (a && verwerfenOk()) oeffnen(formAus(a, a.id))
  } else if (d.loeschen) {
    const a = liste.find((x) => x.id === d.loeschen)
    if (a && window.confirm(`Angebotsseite von ${a.kunde} (${a.angebotsnummer}) mit Bildern löschen? Der Link funktioniert dann nicht mehr.`)) {
      const r = await senden({ action: 'delete', id: a.id })
      if (r.ok && form?.id === a.id) schliessen()
    }
  } else if (d.bildWeg) {
    if (window.confirm('Bild entfernen?')) await senden({ action: 'bild_delete', id: d.bildWeg, datei: d.datei })
  } else if (d.bildNeu) {
    const zeile = e.target.closest('.an-zeile')
    const dateien = [...zeile.querySelector('input[type="file"]').files]
    if (!dateien.length) { melden('Bitte zuerst Bilder wählen.', true); return }
    e.target.disabled = true
    // Einzeln hochladen, damit große Handyfotos zusammen nicht das Server-Limit sprengen.
    for (const datei of dateien) {
      const r = await senden({ action: 'bild_add', id: d.bildNeu, paket: zeile.querySelector('select').value, bilder: [datei] })
      if (!r.ok) break
    }
  }
})

/* ─── Zentrale Paketbeschreibungen ──────────────────────────── */
function paketeAblesen() {
  pakete = pakete.map((_, i) => ({ name: $(`p${i}-name`).value, titel: $(`p${i}-titel`).value, text: $(`p${i}-text`).value }))
}

function renderPakete() {
  $('pakete').innerHTML = pakete.map((p, i) => `<fieldset class="an-variante">
    <legend>${esc(p.name || 'Neu')}</legend>
    <div class="an-raster">
      <label>Paketname<input type="text" id="p${i}-name" maxlength="60" value="${esc(p.name)}"></label>
      <label>Überschrift<input type="text" id="p${i}-titel" maxlength="120" value="${esc(p.titel)}"></label>
    </div>
    <label>Text<textarea id="p${i}-text" rows="3" maxlength="600">${esc(p.text)}</textarea></label>
    <button type="button" class="pr-link pr-danger" data-paket-weg="${i}">Entfernen</button>
  </fieldset>`).join('')
}

$('paket-neu').addEventListener('click', () => {
  paketeAblesen()
  pakete = [...pakete, { name: '', titel: '', text: '' }]
  renderPakete()
})
$('pakete').addEventListener('click', (e) => {
  const i = e.target.dataset?.paketWeg
  if (i === undefined) return
  paketeAblesen()
  pakete = pakete.filter((_, n) => n !== Number(i))
  renderPakete()
})
$('pakete-speichern').addEventListener('click', async () => {
  paketeAblesen()
  const r = await senden({ action: 'save_pakete', payload: JSON.stringify(pakete) })
  if (r.ok) { pakete = r.pakete; renderPakete() }
})

renderListe()
renderPakete()
