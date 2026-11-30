// Daten der Kunden-Seite /preisrahmen/:id — Laden und Formatieren.
import { cleanPreisrahmenId } from './anfragePrefill.js'

/** Beispieldaten nur für die lokale Ansicht (?demo=1 im Dev-Modus, &anrede=ihr für die Paar-Form). */
export const DEMO_PREISRAHMEN = {
  id: 'demo000000000000',
  kunde: 'Linda',
  anrede: 'du',
  bild: 'bad-hell',
  projekt: 'Bad und Gäste-WC',
  ansprechpartner: 'Tim Dunkerbeck',
  empfehlung: 'signature',
  erstellt: '2026-11-30',
  gueltig_bis: '2026-12-28',
  abgelaufen: false,
  raeume: [{ label: 'Badezimmer', m2: 42 }, { label: 'Gäste-WC', m2: 16 }],
  flaeche_m2: 58,
  format: 'Groß',
  material: 'Gehoben',
  extras: [],
  pakete: {
    pur: { von: 17000, bis: 27000 },
    signature: { von: 23000, bis: 31000 },
    masterpiece: { von: 29000, bis: 40000 },
  },
}

/** Demo-Daten für die gewünschte Anrede. */
export function demoPreisrahmen(anrede) {
  return anrede === 'ihr'
    ? { ...DEMO_PREISRAHMEN, kunde: 'Linda und Max', anrede: 'ihr' }
    : DEMO_PREISRAHMEN
}

/**
 * Lädt einen freigegebenen Preisrahmen.
 * @returns {Promise<{status: 'ok'|'expired', data: object} | {status: 'notfound'|'error'}>}
 */
export async function loadPreisrahmen(id) {
  const clean = cleanPreisrahmenId(id)
  if (!clean) return { status: 'notfound' }
  try {
    const res = await fetch(`/api/preisrahmen.php?id=${clean}`, { headers: { Accept: 'application/json' }, cache: 'no-store' })
    if (res.status === 404 || res.status === 400) return { status: 'notfound' }
    const body = await res.json().catch(() => null)
    if (!res.ok || !body?.ok || !body.data) return { status: 'error' }
    return { status: body.data.abgelaufen ? 'expired' : 'ok', data: body.data }
  } catch {
    return { status: 'error' }
  }
}

const EUR = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })

export const formatEuro = (n) => `${EUR.format(n)} €`
export const formatSpanne = (s) => `${EUR.format(s.von)} – ${EUR.format(s.bis)} €`

/** "2026-12-28" → "28.12.2026" */
export function formatDatum(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso))
  return m ? `${m[3]}.${m[2]}.${m[1]}` : ''
}

/** „23.000“ ohne Währung, für Spannen mit „bis“. */
export const formatZahl = (n) => EUR.format(n)

const auf500 = (n) => Math.round(n / 500) * 500

/**
 * Unterschied eines Pakets zur Empfehlung als positive Spanne, gerundet auf 500 €.
 * @returns {{von: number, bis: number, richtung: 'mehr'|'weniger'}}
 */
export function deltaSpanne(empfohlen, anderes) {
  const a = Math.abs(auf500(anderes.von - empfohlen.von))
  const b = Math.abs(auf500(anderes.bis - empfohlen.bis))
  const richtung = anderes.von + anderes.bis >= empfohlen.von + empfohlen.bis ? 'mehr' : 'weniger'
  return { von: Math.min(a, b), bis: Math.max(a, b), richtung }
}

/** Achse für den Preis-Maßstab: runde Grenzen und 4–6 Striche. */
export function massstab(spannen) {
  const min = Math.min(...spannen.map((s) => s.von))
  const max = Math.max(...spannen.map((s) => s.bis))
  const roh = (max - min) / 5
  const schritt = [1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000].find((s) => s >= roh) ?? 100000
  const von = Math.floor(min / schritt) * schritt
  const bis = Math.ceil(max / schritt) * schritt
  const striche = []
  for (let x = von; x <= bis; x += schritt) striche.push(x)
  return { von, bis, striche }
}
