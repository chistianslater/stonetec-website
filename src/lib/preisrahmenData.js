// Daten der Kunden-Seite /preisrahmen/:id — Laden und Formatieren.
import { cleanPreisrahmenId } from './anfragePrefill.js'

/** Beispieldaten nur für die lokale Ansicht (?demo=1 im Dev-Modus). */
export const DEMO_PREISRAHMEN = {
  id: 'demo000000000000',
  kunde: 'Linda und Max',
  projekt: 'Badsanierung mit Gäste-WC',
  ansprechpartner: 'Tim Dunkerbeck',
  empfehlung: 'signature',
  erstellt: '2026-11-30',
  gueltig_bis: '2026-12-28',
  abgelaufen: false,
  raeume: [{ label: 'Badezimmer', m2: 37.5 }, { label: 'Gäste-WC', m2: 12.2 }],
  flaeche_m2: 49.7,
  format: 'Groß',
  material: 'Gehoben',
  extras: ['Gehrungskanten'],
  pakete: {
    pur: { von: 12000, bis: 17000 },
    signature: { von: 16000, bis: 23000 },
    masterpiece: { von: 22000, bis: 32000 },
  },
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
