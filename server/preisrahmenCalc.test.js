import { describe, it, expect } from 'vitest'
import {
  ROOM_TYPES, LIMITS, estimateArea, areaOf, calc, roundRange, packageRanges, validateParams,
} from '../public/admin/preisrahmen-calc.js'

// Startwerte wie in der freigegebenen Kalkulationshilfe v1. Die echten
// Startwerte liegen serverseitig (public/api/preisrahmen_store.php), damit sie
// nicht öffentlich im Webroot stehen — dieser Satz dient nur dem Test der Formeln.
const P = {
  rate: 95,
  hFmt: { standard: 0.9, gross: 1.1, xxl: 3.5 },
  roomF: { bad: 1.0, gwc: 1.2, kueche: 1.0, boden: 0.7, terrasse: 1.1 },
  hStufe: 5,
  mat: { standard: 46, gehoben: 75, naturstein: 125 },
  neben: { verlegung: 21.5, estrich: 65 },
  gehrungH: 0.4, gehrungMaschine: 450, cnc: 1000, xxlFracht: 370,
  lo: 0.85, hi: 1.2, pur: 0.75, mp: 1.4, mwst: 19,
}

// Laura, 30.11.2026: beide Beispiele sind SIGNATURE-Angebote (netto).
const BEISPIEL_1 = {
  rooms: [{ typ: 'bad', grund: 10, wand: 'decke', override: 42 }, { typ: 'treppe', stufen: 16 }],
  format: 'xxl', material: 'naturstein', estrich: true, gehrung: true, cnc: true,
}
const BEISPIEL_2 = {
  rooms: [
    { typ: 'bad', grund: 12, wand: 'decke', override: 55 },
    { typ: 'gwc', grund: 4, wand: 'decke', override: 25 },
    { typ: 'kueche', flaeche: 13 },
  ],
  format: 'gross', material: 'standard', estrich: false, gehrung: false, cnc: false,
}

describe('Preisrahmen-Rechner', () => {
  it('Beispiel 1 (Bad + Treppe, XXL) liegt mit 38.078 € netto in der Spanne', () => {
    const c = calc(BEISPIEL_1, P)
    expect(c.area).toBe(58)
    expect(38078.05).toBeGreaterThanOrEqual(c.mid * P.lo)
    expect(38078.05).toBeLessThanOrEqual(c.mid * P.hi)
  })

  it('Beispiel 2 (Bad, Gäste-WC, Küchenspiegel) liegt mit 15.808 € netto in der Spanne', () => {
    const c = calc(BEISPIEL_2, P)
    expect(c.area).toBe(93)
    expect(15807.57).toBeGreaterThanOrEqual(c.mid * P.lo)
    expect(15807.57).toBeLessThanOrEqual(c.mid * P.hi)
  })

  it('schätzt die Fliesenfläche aus Grundfläche und Wandhöhe, eine eingetragene Fläche gewinnt', () => {
    const geschaetzt = estimateArea({ typ: 'bad', grund: 9, wand: 'decke' })
    expect(geschaetzt).toBeCloseTo(9 + 4.1 * 3 * 2.5 * 0.85, 5)
    expect(areaOf({ typ: 'bad', grund: 9, wand: 'decke', override: 30 })).toBe(30)
    expect(estimateArea({ typ: 'treppe', stufen: 14 })).toBe(14)
    expect(estimateArea({ typ: 'boden', grund: 20 })).toBe(20)
  })

  it('ignoriert unsinnige Eingaben statt NaN zu liefern', () => {
    const c = calc({ ...BEISPIEL_2, rooms: [{ typ: 'bad', grund: 'abc', wand: 'decke' }] }, P)
    expect(Number.isFinite(c.mid)).toBe(true)
    expect(c.mid).toBe(0)
    expect(calc({ ...BEISPIEL_2, rooms: [{ typ: 'gibtsnicht', grund: 5 }] }, P).mid).toBe(0)
  })

  it('rundet Spannen unter 20.000 € auf 500 €, darüber auf 1.000 €, immer klein vor groß', () => {
    expect(roundRange(14040, 19823)).toEqual([14000, 20000])
    expect(roundRange(30601, 43201)).toEqual([30000, 44000])
    expect(roundRange(43201, 30601)).toEqual([30000, 44000])
  })

  it('liefert gerundete Brutto-Spannen für alle drei Pakete', () => {
    const c = calc(BEISPIEL_2, P)
    const r = packageRanges(c.mid, P)
    expect(r.signature).toEqual({ von: 16000, bis: 24000 })
    expect(r.pur.von).toBeLessThan(r.signature.von)
    expect(r.masterpiece.bis).toBeGreaterThan(r.signature.bis)
    for (const k of ['pur', 'signature', 'masterpiece']) {
      expect(r[k].von).toBeLessThanOrEqual(r[k].bis)
    }
  })

  it('prüft die Grenzen der Stellschrauben', () => {
    expect(validateParams(P).ok).toBe(true)
    expect(validateParams({ ...P, lo: 9.85 }).ok).toBe(false)
    expect(validateParams({ ...P, hi: 0.9 }).errors).toContain('hi')
    expect(validateParams({ ...P, rate: -1 }).ok).toBe(false)
    expect(validateParams({ ...P, hFmt: { ...P.hFmt, xxl: 'x' } }).errors).toContain('hFmt.xxl')
    expect(LIMITS.lo).toEqual([0.5, 1])
  })

  it('kennt alle Raumarten der Admin-Oberfläche', () => {
    expect(Object.keys(ROOM_TYPES)).toEqual(['bad', 'gwc', 'kueche', 'boden', 'terrasse', 'treppe'])
  })
})
