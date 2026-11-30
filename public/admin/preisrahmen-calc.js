// Reine Rechenlogik der Preisrahmen-Kalkulationshilfe (kein DOM, kein I/O).
// Genutzt von public/admin/preisrahmen.js, getestet in server/preisrahmenCalc.test.js.
//
// Bewusst OHNE Zahlenwerte: Die Stellschrauben (Stundensatz, Stunden pro m²,
// Materialpreise …) sind Betriebsinterna und kommen nach dem Login vom Server
// (<home>/preisrahmen/params.json, Startwerte in api/preisrahmen_store.php).
// Diese Datei liegt im Webroot und ist öffentlich abrufbar.

/** Raumarten: wie die Fliesenfläche ermittelt wird. */
export const ROOM_TYPES = {
  bad: { label: 'Badezimmer', mode: 'walls', wand: 'decke' },
  gwc: { label: 'Gäste-WC', mode: 'walls', wand: 'halb' },
  kueche: { label: 'Küchenspiegel', mode: 'direct' },
  boden: { label: 'Boden (Flur, Wohnraum)', mode: 'floor' },
  terrasse: { label: 'Terrasse / Balkon', mode: 'floor' },
  treppe: { label: 'Treppe', mode: 'stairs' },
}

/** Fliesenhöhe an der Wand in Metern. */
export const WAND_H = { keine: 0, halb: 1.2, decke: 2.5 }

export const FORMATS = [
  { id: 'standard', name: 'Standard', note: 'bis 60 × 60 cm, Mosaik' },
  { id: 'gross', name: 'Groß', note: '60 × 120 cm und ähnlich' },
  { id: 'xxl', name: 'XXL', note: 'ab 120 × 260 cm, 2–3 Leute' },
]

export const MATERIALS = [
  { id: 'standard', name: 'Standard', note: 'Feinsteinzeug' },
  { id: 'gehoben', name: 'Gehoben', note: 'Designserien' },
  { id: 'naturstein', name: 'Naturstein / Premium', note: 'z. B. Limestone' },
]

/** Erlaubte Bereiche je Stellschraube [min, max]. Ohne Eintrag: 0 … 100.000. */
export const LIMITS = { lo: [0.5, 1], hi: [1, 2], pur: [0.3, 1], mp: [1, 3], mwst: [0, 30] }

/** Alle Stellschrauben als Pfade, in der Reihenfolge der Admin-Oberfläche. */
export const PARAM_PATHS = [
  'rate', 'hStufe', 'gehrungH',
  'hFmt.standard', 'hFmt.gross', 'hFmt.xxl',
  'roomF.bad', 'roomF.gwc', 'roomF.kueche', 'roomF.boden', 'roomF.terrasse',
  'mat.standard', 'mat.gehoben', 'mat.naturstein', 'neben.verlegung', 'neben.estrich', 'xxlFracht',
  'gehrungMaschine', 'cnc',
  'lo', 'hi', 'pur', 'mp', 'mwst',
]

const PARAM_MAX = 100000

/** Positive Zahl aus Eingabe (auch "12,5"), sonst 0. */
export function toNum(v) {
  const n = parseFloat(String(v ?? '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function getParam(params, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), params)
}

/** Unveränderlich: liefert eine Kopie mit geändertem Wert. */
export function setParam(params, path, value) {
  const [head, ...rest] = path.split('.')
  if (rest.length === 0) return { ...params, [head]: value }
  return { ...params, [head]: setParam(params[head] || {}, rest.join('.'), value) }
}

/** Prüft alle Stellschrauben. errors = Liste der fehlerhaften Pfade. */
export function validateParams(params) {
  const errors = PARAM_PATHS.filter((path) => {
    const v = getParam(params, path)
    const [min, max] = LIMITS[path] || [0, PARAM_MAX]
    return typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max
  })
  return { ok: errors.length === 0, errors }
}

/** Geschätzte Fliesenfläche eines Raums in m². */
export function estimateArea(room) {
  const t = ROOM_TYPES[room?.typ]
  if (!t) return 0
  const g = toNum(room.grund)
  if (t.mode === 'walls') {
    const perim = 4.1 * Math.sqrt(g) // Raum etwa 1 : 1,5
    const h = WAND_H[room.wand] ?? WAND_H[t.wand]
    return g + perim * h * 0.85 // 15 % für Tür, Fenster, Möbel
  }
  if (t.mode === 'floor') return g
  if (t.mode === 'direct') return toNum(room.flaeche)
  return toNum(room.stufen) * 1.0 // ca. 1 m² Fliese je Stufe inkl. Setzstufe und Sockel
}

/** Eingetragene Fläche, sonst Schätzung. */
export function areaOf(room) {
  if (!ROOM_TYPES[room?.typ]) return 0
  const override = toNum(room.override)
  return override > 0 ? override : estimateArea(room)
}

/**
 * Netto-Kalkulation für SIGNATURE.
 * @returns {{area:number, hours:number, fliesen:number, neben:number, lohn:number, extras:number, mid:number}}
 */
export function calc(state, params) {
  let area = 0
  let flatArea = 0
  let hours = 0
  const hFmt = params.hFmt[state.format] ?? 0
  for (const r of state.rooms || []) {
    if (!ROOM_TYPES[r?.typ]) continue
    const a = areaOf(r)
    area += a
    if (r.typ === 'treppe') {
      hours += toNum(r.stufen) * params.hStufe
      continue
    }
    flatArea += a
    hours += a * hFmt * (params.roomF[r.typ] ?? 1)
  }
  if (state.gehrung) hours += flatArea * params.gehrungH
  const matPreis = params.mat[state.material] ?? 0
  const fliesen = area * matPreis + (state.format === 'xxl' && area > 0 ? params.xxlFracht : 0)
  const neben = area * (state.estrich ? params.neben.estrich : params.neben.verlegung)
  const lohn = hours * params.rate
  const extras = area > 0 ? (state.gehrung ? params.gehrungMaschine : 0) + (state.cnc ? params.cnc : 0) : 0
  const mid = fliesen + neben + lohn + extras
  return { area, hours, fliesen, neben, lohn, extras, mid }
}

/** Unter 20.000 € auf 500 €, darüber auf 1.000 € runden; immer [klein, groß]. */
export function roundRange(a, b) {
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  const step = hi < 20000 ? 500 : 1000
  return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step]
}

/**
 * Gerundete Spannen aller Pakete, brutto (mit MwSt.) oder netto.
 * @returns {{pur:{von:number,bis:number}, signature:{von:number,bis:number}, masterpiece:{von:number,bis:number}}}
 */
export function packageRanges(mid, params, { brutto = true } = {}) {
  const tax = brutto ? 1 + params.mwst / 100 : 1
  const range = (f) => {
    const [von, bis] = roundRange(mid * params.lo * f * tax, mid * params.hi * f * tax)
    return { von, bis }
  }
  return { pur: range(params.pur), signature: range(1), masterpiece: range(params.mp) }
}
