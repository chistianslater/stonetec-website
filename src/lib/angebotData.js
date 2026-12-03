// Daten der Kunden-Seite /angebot/:id — Laden, Formatieren, Pakete vergleichen.

const ID_RE = /^[a-f0-9]{32}$/

/** Gültige Angebots-ID oder ''. */
export function cleanAngebotId(id) {
  return typeof id === 'string' && ID_RE.test(id) ? id : ''
}

/**
 * @returns {Promise<{status: 'ok'|'expired', data: object} | {status: 'notfound'|'error'}>}
 */
export async function loadAngebot(id, fetchImpl = globalThis.fetch) {
  const clean = cleanAngebotId(id)
  if (!clean) return { status: 'notfound' }
  try {
    const res = await fetchImpl(`/api/angebot.php?id=${clean}`, { headers: { Accept: 'application/json' }, cache: 'no-store' })
    if (res.status === 404) return { status: 'notfound' }
    const body = await res.json().catch(() => null)
    if (!res.ok || !body?.ok || !body.data) return { status: 'error' }
    if (body.data.abgelaufen) return { status: 'expired', data: body.data }
    if (!Array.isArray(body.data.varianten) || body.data.varianten.length === 0) return { status: 'error' }
    return { status: 'ok', data: body.data }
  } catch {
    return { status: 'error' }
  }
}

/**
 * Schickt die (unverbindliche) Paketwahl.
 * @returns {Promise<{ok: true} | {ok: false, error: string}>}
 */
export async function sendePaketwahl(wahl, fetchImpl = globalThis.fetch) {
  const fehler = 'Das Absenden hat nicht geklappt. Bitte ruf uns kurz an.'
  try {
    const res = await fetchImpl('/api/angebot_wahl.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(wahl),
    })
    const body = await res.json().catch(() => null)
    if (res.ok && body?.ok) return { ok: true }
    return { ok: false, error: body?.error || fehler }
  } catch {
    return { ok: false, error: fehler }
  }
}

const PREIS = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Angebotspreise sind verbindlich, deshalb immer centgenau: 17042.07 → „17.042,07 €“. */
export const formatPreis = (n) => `${PREIS.format(n)}\u00a0€`

/** @returns {{betrag: number, richtung: 'mehr'|'weniger'|'gleich'}} Abstand zum besprochenen Paket. */
export function preisUnterschied(besprochen, andere) {
  const cent = Math.round((andere.brutto - besprochen.brutto) * 100)
  return { betrag: Math.abs(cent) / 100, richtung: cent > 0 ? 'mehr' : cent < 0 ? 'weniger' : 'gleich' }
}

export const besprochenes = (varianten) => varianten.find((v) => v.besprochen) ?? varianten[0]

/** Besprochenes zuerst, dann was mehr kostet (aufsteigend), dann was weniger kostet (absteigend). */
export function sortiereVarianten(varianten) {
  const mitte = besprochenes(varianten)
  const rest = varianten.filter((v) => v !== mitte)
  const mehr = rest.filter((v) => v.brutto >= mitte.brutto).sort((a, b) => a.brutto - b.brutto)
  const weniger = rest.filter((v) => v.brutto < mitte.brutto).sort((a, b) => b.brutto - a.brutto)
  return [mitte, ...mehr, ...weniger]
}

const FELDER = ['vorteile', 'umfang', 'ausfuehrung', 'zusatz']
const schluessel = (zeile) => zeile.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
// Dieselbe Regel prüft der Admin (public/admin/angebote-parse.js) — ein Test hält beide gleich.
export const AUSSCHLUSS = /\b(?:nicht(?!\s+nur\b)|keine[rnms]?|kein)\b[^.;!?]{0,70}?\b(?:enthalten|inbegriffen|inklusive|bestandteil|eingerechnet|eingeschlossen|berücksichtigt|teil\s+(?:des|dieses|dieser|der|vom|von))|\bnicht\s+(?:im|in)\s+(?:\p{L}+\s+)?(?:preis|angebot|paket|leistungsumfang|lieferumfang)|\bbauseit(?:s|ig)|\bzzgl\b|\bzuzüglich\b|\bexkl\.|\bexklusive\s+(?:der|des|aller|mwst|material|fliesen\b|montage|entsorgung)|\b(?:durch|seitens)\s+(?:den\s+|die\s+|das\s+|des\s+|der\s+)?(?:bauherr|kunde|kundin|auftraggeber)/iu

/** Nennt die Zeile eine Leistung, die nicht im Preis steckt? */
export const istAusschluss = (zeile) => AUSSCHLUSS.test(zeile)

const alleZeilen = (v) => FELDER.flatMap((f) => v[f] ?? [])

/**
 * Trennt, was in jedem Paket steht, von dem, was ein Paket besonders macht.
 * Ausschlüsse werden gesondert geführt, damit sie nie in Aufklappern verschwinden.
 * @returns {{gemeinsam: string[], gemeinsamNicht: string[], je: Record<string, {unterschiede: string[], nicht: string[], weitere: string[]}>}}
 */
export function paketVergleich(varianten) {
  const mengen = varianten.map((v) => new Set(alleZeilen(v).map(schluessel)))
  const inAllen = (z) => varianten.length > 1 && mengen.every((m) => m.has(schluessel(z)))
  const einmal = (liste) => {
    const gesehen = new Set()
    return liste.filter((z) => !gesehen.has(schluessel(z)) && gesehen.add(schluessel(z)))
  }
  const erste = einmal(alleZeilen(varianten[0] ?? {})).filter(inAllen)

  const je = Object.fromEntries(varianten.map((v) => {
    const eigene = einmal(alleZeilen(v)).filter((z) => !inAllen(z))
    const nicht = eigene.filter(istAusschluss)
    const vorteile = einmal(v.vorteile ?? []).filter((z) => !inAllen(z) && !istAusschluss(z))
    const unterschiede = (vorteile.length ? vorteile : eigene.filter((z) => !istAusschluss(z))).slice(0, 4)
    const gezeigt = new Set([...unterschiede, ...nicht].map(schluessel))
    return [v.name, { unterschiede, nicht, weitere: eigene.filter((z) => !gezeigt.has(schluessel(z))) }]
  }))

  return {
    gemeinsam: erste.filter((z) => !istAusschluss(z)),
    gemeinsamNicht: erste.filter(istAusschluss),
    je,
  }
}

/** Bis zu `anzahl` Referenzfotos, reihum aus den gewählten Lookbook-Bereichen. */
export function referenzBilder(sections, bereiche, anzahl = 6) {
  const gewuenscht = bereiche?.length ? bereiche : ['badezimmer']
  const listen = gewuenscht
    .map((id) => sections.find((s) => s.id === id))
    .filter(Boolean)
    .map((s) => s.images.map((img) => ({ ...img, bereich: s.title })))
  const wahl = []
  for (let i = 0; wahl.length < anzahl && listen.some((l) => i < l.length); i++) {
    for (const l of listen) if (i < l.length && wahl.length < anzahl) wahl.push(l[i])
  }
  return wahl
}
