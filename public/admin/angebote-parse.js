// Reine Umrechnungen zwischen Formulartext und Daten (ohne DOM, testbar).

/** "14.321,07 €", "14321.07" oder "14.321" → Zahl; Unlesbares → null. */
export function parsePreis(text) {
  let s = String(text ?? '').replace(/[€\s]/g, '')
  if (!s) return null
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null
  const n = Number(s)
  return n > 0 ? n : null
}

const PREIS = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const preisText = (n) => (typeof n === 'number' ? PREIS.format(n) : '')

export const zeilen = (text) => String(text ?? '').split('\n').map((z) => z.trim()).filter(Boolean)

/** "Bad: Beige 120×120" → {raum: 'Bad', auswahl: 'Beige 120×120'}; ohne Doppelpunkt nur Auswahl. */
export function parseFliesen(text) {
  return zeilen(text).map((z) => {
    const i = z.indexOf(':')
    return i > 0 ? { raum: z.slice(0, i).trim(), auswahl: z.slice(i + 1).trim() } : { raum: '', auswahl: z }
  })
}

export const fliesenText = (liste) =>
  (liste ?? []).map((f) => (f.raum ? `${f.raum}: ${f.auswahl}` : f.auswahl)).join('\n')

// Welche Zeilen zeigt die Kundenseite unter „Nicht enthalten“? Dieselbe Regel wie in
// src/lib/angebotData.js — ein Test hält beide gleich.
export const AUSSCHLUSS = /\b(?:nicht(?!\s+nur\b)|keine[rnms]?|kein)\b[^.;!?]{0,70}?\b(?:enthalten|inbegriffen|inklusive|bestandteil|eingerechnet|eingeschlossen|berücksichtigt|teil\s+(?:des|dieses|dieser|der|vom|von))|\bnicht\s+(?:im|in)\s+(?:\p{L}+\s+)?(?:preis|angebot|paket|leistungsumfang|lieferumfang)|\bbauseit(?:s|ig)|\bzzgl\b|\bzuzüglich\b|\bexkl\.|\bexklusive\s+(?:der|des|aller|mwst|material|fliesen\b|montage|entsorgung)|\b(?:durch|seitens)\s+(?:den\s+|die\s+|das\s+|des\s+|der\s+)?(?:bauherr|kunde|kundin|auftraggeber)/iu

export const ausschluesse = (zeilenListe) => zeilenListe.filter((z) => AUSSCHLUSS.test(z))
