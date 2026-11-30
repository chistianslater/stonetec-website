// Bedienlogik der Preisrahmen-Kalkulationshilfe im Admin.
// Rechnet live im Browser (preisrahmen-calc.js); speichert Stellschrauben und
// Freigaben über preisrahmen_actions.php.
import {
  ROOM_TYPES, FORMATS, MATERIALS, LIMITS, PARAM_PATHS,
  toNum, getParam, setParam, estimateArea, areaOf, calc, packageRanges,
} from './preisrahmen-calc.js'

const BOOT = window.PREISRAHMEN
const $ = (id) => document.getElementById(id)
const eur = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })
const num1 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
const money = (v) => `${eur.format(Math.round(v))} €`
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const PAKET_NAMEN = { pur: 'PUR', signature: 'SIGNATURE', masterpiece: 'MASTERPIECE' }

let params = structuredClone(BOOT.params)
let savedParams = structuredClone(BOOT.params)
let liste = BOOT.liste
let state = {
  rooms: [{ typ: 'bad', grund: 8, wand: 'decke' }, { typ: 'gwc', grund: 3, wand: 'halb' }],
  format: 'gross', material: 'gehoben', estrich: false, gehrung: false, cnc: false, brutto: true,
}

/* ─── Statusmeldung ─────────────────────────────────────────── */
let statusTimer = null
function melden(text, istFehler) {
  const el = $('statusleiste')
  el.textContent = text
  el.classList.toggle('fehlerhaft', Boolean(istFehler))
  el.hidden = false
  clearTimeout(statusTimer)
  statusTimer = setTimeout(() => { el.hidden = true }, 3000)
}

async function senden(felder) {
  const body = new FormData()
  body.append('csrf', BOOT.csrf)
  for (const [name, wert] of Object.entries(felder)) body.append(name, wert)
  try {
    const res = await fetch('preisrahmen_actions.php', { method: 'POST', body, credentials: 'same-origin' })
    const daten = await res.json().catch(() => ({ ok: false, message: 'Unerwartete Antwort vom Server.' }))
    melden(daten.message || (daten.ok ? 'Gespeichert.' : 'Fehlgeschlagen.'), !daten.ok)
    return daten
  } catch {
    melden('Keine Verbindung zum Server.', true)
    return { ok: false }
  }
}

/* ─── Räume, Format, Material ───────────────────────────────── */
function roomFields(r, i) {
  const t = ROOM_TYPES[r.typ]
  const feld = (key, label, step, extra = '') =>
    `<label>${label}<input type="number" id="r${i}-${key}" data-i="${i}" data-k="${key}" min="0" step="${step}" value="${esc(r[key] ?? '')}"${extra}></label>`
  let html = ''
  if (t.mode === 'walls' || t.mode === 'floor') html += feld('grund', 'Grundfläche in m²', '0.5')
  if (t.mode === 'walls') {
    const w = r.wand || t.wand
    const opt = (v, l) => `<option value="${v}"${w === v ? ' selected' : ''}>${l}</option>`
    html += `<label>Wände gefliest<select id="r${i}-wand" data-i="${i}" data-k="wand">${opt('keine', 'keine')}${opt('halb', 'halbhoch (1,2 m)')}${opt('decke', 'deckenhoch')}</select></label>`
  }
  if (t.mode === 'direct') html += feld('flaeche', 'Wandfläche in m²', '0.5')
  if (t.mode === 'stairs') html += feld('stufen', 'Anzahl Stufen', '1')
  if (t.mode === 'walls' || t.mode === 'floor') {
    html += feld('override', 'Fliesenfläche bekannt?', '0.5', ` placeholder="geschätzt ${num1.format(estimateArea(r))}"`)
  }
  return html
}

function renderRooms() {
  $('rooms').innerHTML = state.rooms.map((r, i) => {
    const t = ROOM_TYPES[r.typ]
    const opts = Object.entries(ROOM_TYPES).map(([k, v]) => `<option value="${k}"${k === r.typ ? ' selected' : ''}>${v.label}</option>`).join('')
    const how = toNum(r.override) > 0 ? 'eingetragen' : t.mode === 'walls' ? 'geschätzt aus Boden und Wänden' : t.mode === 'stairs' ? 'ca. 1 m² je Stufe' : 'Fläche'
    return `<div class="pr-room">
      <div class="pr-room-top">
        <select id="r${i}-typ" data-i="${i}" data-k="typ" aria-label="Raumart">${opts}</select>
        <button type="button" class="pr-link" data-del="${i}"${state.rooms.length < 2 ? ' disabled' : ''}>Entfernen</button>
      </div>
      <div class="pr-fields">${roomFields(r, i)}</div>
      <div class="pr-room-area">Fliesenfläche: <b>${num1.format(areaOf(r))} m²</b> · ${how}</div>
    </div>`
  }).join('')
}

function renderSeg(id, list, key) {
  $(id).innerHTML = list.map((o) =>
    `<label><input type="radio" name="${key}" id="${key}-${o.id}" value="${o.id}"${state[key] === o.id ? ' checked' : ''}><strong>${o.name}</strong><span>${o.note}</span></label>`
  ).join('')
}

/* ─── Ergebnis ──────────────────────────────────────────────── */
function renderResult() {
  const c = calc(state, params)
  const r = packageRanges(c.mid, params, { brutto: state.brutto })
  const vat = state.brutto ? `inkl. ${params.mwst} % MwSt.` : 'netto, zzgl. MwSt.'
  $('range').innerHTML = c.mid > 0
    ? `${eur.format(r.signature.von)} – ${eur.format(r.signature.bis)} €<small>${vat} · für ${num1.format(c.area)} m² Fliesenfläche</small>`
    : '—<small>Bitte mindestens einen Raum mit Fläche eintragen.</small>'
  $('t-brutto').setAttribute('aria-pressed', String(state.brutto))
  $('t-netto').setAttribute('aria-pressed', String(!state.brutto))
  $('pkgs').innerHTML = ['pur', 'signature', 'masterpiece'].map((k) =>
    `<div class="pr-pkg${k === 'signature' ? ' main' : ''}"><b>${PAKET_NAMEN[k]}</b><span>${eur.format(r[k].von)} – ${eur.format(r[k].bis)} €</span></div>`
  ).join('')

  const extras = [state.gehrung && 'Gehrung/Sockel', state.cnc && 'CNC'].filter(Boolean).join(', ')
  $('breakdown').innerHTML = `
    <tr><td>Fliesen<small>${num1.format(c.area)} m² × ${eur.format(params.mat[state.material])} €${state.format === 'xxl' ? ' + Sonderfracht' : ''}</small></td><td>${money(c.fliesen)}</td></tr>
    <tr><td>Nebenmaterial<small>${state.estrich ? 'mit Estrich und Trockenbau' : 'Kleber, Fuge, Grundierung, Entkopplung'}</small></td><td>${money(c.neben)}</td></tr>
    <tr><td>Fliesenleger<small>ca. ${eur.format(c.hours)} Std. × ${eur.format(params.rate)} €</small></td><td>${money(c.lohn)}</td></tr>
    ${c.extras > 0 ? `<tr><td>Maschinen und Zuschnitte<small>${extras}</small></td><td>${money(c.extras)}</td></tr>` : ''}
    <tr class="sum"><td>Mittelwert netto<small>Spanne: ${Math.round(params.lo * 100)} % bis ${Math.round(params.hi * 100)} % davon</small></td><td>${money(c.mid)}</td></tr>`
}

/* ─── Stellschrauben ────────────────────────────────────────── */
const KNOB_GROUPS = [
  ['Lohn', [['rate', 'Stundensatz Fliesenleger', '€/Std.'], ['hStufe', 'Stunden je Treppenstufe', 'Std.'], ['gehrungH', 'Gehrung: Zusatz je m²', 'Std.']]],
  ['Stunden pro m² nach Format', [['hFmt.standard', 'Standard', 'Std./m²'], ['hFmt.gross', 'Groß', 'Std./m²'], ['hFmt.xxl', 'XXL', 'Std./m²']]],
  ['Aufwand nach Raum (Faktor)', [['roomF.bad', 'Badezimmer', '×'], ['roomF.gwc', 'Gäste-WC', '×'], ['roomF.kueche', 'Küchenspiegel', '×'], ['roomF.boden', 'Boden', '×'], ['roomF.terrasse', 'Terrasse', '×']]],
  ['Material', [['mat.standard', 'Fliese Standard', '€/m²'], ['mat.gehoben', 'Fliese Gehoben', '€/m²'], ['mat.naturstein', 'Fliese Naturstein', '€/m²'], ['neben.verlegung', 'Nebenmat. reine Verlegung', '€/m²'], ['neben.estrich', 'Nebenmat. mit Estrich', '€/m²'], ['xxlFracht', 'Sonderfracht XXL', '€']]],
  ['Pauschalen', [['gehrungMaschine', 'Maschine Gehrung/Sockel', '€'], ['cnc', 'CNC-Zuschnitte', '€']]],
  ['Spanne, Pakete, Steuer', [['lo', 'Untergrenze (× Mitte)', '×'], ['hi', 'Obergrenze (× Mitte)', '×'], ['pur', 'PUR im Verhältnis zu SIGNATURE', '×'], ['mp', 'MASTERPIECE im Verhältnis', '×'], ['mwst', 'Mehrwertsteuer', '%']]],
]
const STEP = { '×': 0.05, 'Std./m²': 0.1, 'Std.': 0.1, '€/m²': 1, '€': 50, '€/Std.': 1, '%': 1 }
const fmtLim = (n) => String(n).replace('.', ',')

function renderKnobs() {
  $('knob-body').innerHTML = KNOB_GROUPS.map(([title, items]) => `<div class="pr-knob-group"><h3>${title}</h3><div class="pr-knob-grid">${
    items.map(([path, label, unit]) => {
      const lim = LIMITS[path]
      const range = lim ? `, ${fmtLim(lim[0])}–${fmtLim(lim[1])}` : ''
      return `<label>${label} (${unit}${range})<input type="number" id="k-${path.replace('.', '-')}" data-knob="${path}" step="${STEP[unit] || 0.1}" min="${lim ? lim[0] : 0}"${lim ? ` max="${lim[1]}"` : ''} value="${getParam(params, path)}"></label>`
    }).join('')
  }</div></div>`).join('')
}

function knobDirty() {
  const dirty = PARAM_PATHS.some((p) => getParam(params, p) !== getParam(savedParams, p))
  $('knob-state').hidden = !dirty
}

/* ─── Freigabe und Liste ────────────────────────────────────── */
const linkFor = (id) => `${BOOT.siteUrl}/preisrahmen/${id}`

async function kopieren(text) {
  try {
    await navigator.clipboard.writeText(text)
    melden('Link kopiert.')
  } catch {
    window.prompt('Link kopieren:', text)
  }
}

function renderListe() {
  if (!liste.length) {
    $('liste').innerHTML = '<p class="klein">Noch keine Preisrahmen freigegeben.</p>'
    return
  }
  $('liste').innerHTML = `<ul class="pr-liste">${liste.map((p) => {
    const s = p.pakete?.signature
    const preis = p.abgelaufen ? '<span class="pr-badge">abgelaufen</span>' : s ? `SIGNATURE ${eur.format(s.von)} – ${eur.format(s.bis)} €` : ''
    return `<li>
      <div class="pr-liste-text"><b>${esc(p.kunde)}</b>${p.projekt ? ` · ${esc(p.projekt)}` : ''}<small>erstellt ${esc(p.erstellt)} · gültig bis ${esc(p.gueltig_bis)} · ${preis}</small></div>
      <div class="pr-liste-aktionen">
        <a class="pr-link" href="${esc(linkFor(p.id))}" target="_blank" rel="noopener">Ansehen</a>
        <button type="button" class="pr-link" data-copy="${esc(p.id)}">Link kopieren</button>
        <button type="button" class="pr-link pr-danger" data-delete="${esc(p.id)}">Löschen</button>
      </div>
    </li>`
  }).join('')}</ul>`
}

function freigabePayload() {
  const c = calc(state, params)
  const pakete = packageRanges(c.mid, params, { brutto: true })
  const tage = parseInt($('f-tage').value, 10)
  return {
    name: $('f-name').value.trim(),
    projekt: $('f-projekt').value.trim(),
    empfehlung: $('f-empfehlung').value,
    anrede: $('f-anrede').value === 'ihr' ? 'ihr' : 'du',
    bild: $('f-bild').value,
    ansprechpartner: $('f-ansprech').value.trim(),
    gueltig_tage: Number.isFinite(tage) ? tage : 28,
    raeume: state.rooms
      .map((r) => ({ typ: r.typ, m2: Math.round(areaOf(r) * 10) / 10 }))
      .filter((r) => r.m2 > 0),
    flaeche_m2: Math.round(c.area * 10) / 10,
    format: state.format,
    material: state.material,
    extras: ['estrich', 'gehrung', 'cnc'].filter((k) => state[k]),
    pakete,
  }
}

/* ─── Ereignisse ────────────────────────────────────────────── */
$('rooms').addEventListener('input', (e) => {
  const el = e.target
  if (!el.dataset.k) return
  const i = Number(el.dataset.i)
  const k = el.dataset.k
  state = { ...state, rooms: state.rooms.map((r, j) => (j === i ? { ...r, [k]: el.value } : r)) }
  if (k === 'typ' || k === 'wand') {
    renderRooms()
  } else {
    const box = el.closest('.pr-room')
    const r = state.rooms[i]
    const ov = box.querySelector('[data-k="override"]')
    if (ov && k !== 'override') ov.placeholder = `geschätzt ${num1.format(estimateArea(r))}`
    box.querySelector('.pr-room-area b').textContent = `${num1.format(areaOf(r))} m²`
  }
  renderResult()
})
$('rooms').addEventListener('click', (e) => {
  const b = e.target.closest('[data-del]')
  if (!b || state.rooms.length < 2) return
  state = { ...state, rooms: state.rooms.filter((_, j) => j !== Number(b.dataset.del)) }
  renderRooms(); renderResult()
})
$('add-room').addEventListener('click', () => {
  state = { ...state, rooms: [...state.rooms, { typ: 'boden', grund: 10 }] }
  renderRooms(); renderResult()
})
for (const key of ['format', 'material']) {
  $(key).addEventListener('change', (e) => { state = { ...state, [key]: e.target.value }; renderResult() })
}
for (const key of ['estrich', 'gehrung', 'cnc']) {
  $(key).addEventListener('change', (e) => { state = { ...state, [key]: e.target.checked }; renderResult() })
}
$('t-brutto').addEventListener('click', () => { state = { ...state, brutto: true }; renderResult() })
$('t-netto').addEventListener('click', () => { state = { ...state, brutto: false }; renderResult() })

$('knob-body').addEventListener('input', (e) => {
  const path = e.target.dataset.knob
  if (!path) return
  const v = parseFloat(String(e.target.value).replace(',', '.'))
  const [mn, mx] = LIMITS[path] || [0, 100000]
  const ok = Number.isFinite(v) && v >= mn && v <= mx
  e.target.setAttribute('aria-invalid', String(!ok))
  if (!ok) return
  params = setParam(params, path, v)
  knobDirty(); renderResult()
})
$('knob-save').addEventListener('click', async () => {
  const res = await senden({ action: 'save_params', payload: JSON.stringify(params) })
  if (res.ok) { savedParams = structuredClone(params); knobDirty() }
})
$('knob-reset').addEventListener('click', () => {
  params = structuredClone(BOOT.defaults)
  renderKnobs(); knobDirty(); renderResult()
  melden('Startwerte geladen. Zum Übernehmen „Stellschrauben speichern“.')
})
// Mausrad soll Zahlenfelder nicht still verändern.
document.addEventListener('wheel', () => {
  const a = document.activeElement
  if (a && a.type === 'number') a.blur()
}, { passive: true })

$('freigabe').addEventListener('submit', async (e) => {
  e.preventDefault()
  const payload = freigabePayload()
  if (!payload.name) { melden('Bitte die Anrede für den Kunden eintragen.', true); $('f-name').focus(); return }
  if (payload.flaeche_m2 <= 0) { melden('Bitte mindestens einen Raum mit Fläche eintragen.', true); return }
  const res = await senden({ action: 'create', payload: JSON.stringify(payload) })
  if (!res.ok) return
  liste = res.liste
  renderListe()
  const link = linkFor(res.id)
  const box = $('neu')
  box.hidden = false
  box.innerHTML = `<p>Link für ${esc(payload.name)}:</p><code>${esc(link)}</code>
    <div class="pr-liste-aktionen"><button type="button" class="pr-link" data-copy="${esc(res.id)}">Link kopieren</button>
    <a class="pr-link" href="${esc(link)}" target="_blank" rel="noopener">Ansehen</a></div>`
})

document.addEventListener('click', async (e) => {
  const copy = e.target.closest('[data-copy]')
  if (copy) { await kopieren(linkFor(copy.dataset.copy)); return }
  const del = e.target.closest('[data-delete]')
  if (del) {
    if (!window.confirm('Diesen Preisrahmen löschen? Der Link funktioniert danach nicht mehr.')) return
    const res = await senden({ action: 'delete', id: del.dataset.delete })
    if (res.ok) { liste = res.liste; renderListe() }
  }
})

function syncControls() {
  renderSeg('format', FORMATS, 'format')
  renderSeg('material', MATERIALS, 'material')
  for (const k of ['estrich', 'gehrung', 'cnc']) $(k).checked = Boolean(state[k])
}

syncControls(); renderRooms(); renderResult(); renderKnobs(); renderListe()

/* Bildvorschau bei der Freigabe */
function zeigeBildVorschau() {
  const key = $('f-bild').value
  const img = $('f-bild-vorschau')
  if (!key) { img.hidden = true; img.removeAttribute('src'); return }
  img.src = `/images/preisrahmen/${key}.webp`
  img.hidden = false
}
$('f-bild').addEventListener('change', zeigeBildVorschau)
