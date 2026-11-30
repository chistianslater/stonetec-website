import { describe, it, expect } from 'vitest'
import { texteFuer, anredeVon, gegenstandVon, SATZ_AM_KNOPF } from './texte.js'
import { heroBild, HERO_BILDER } from './bilder.js'

/** Alle Strings eines Textobjekts einsammeln (Funktionen mit Beispielwerten aufrufen). */
function alleTexte(t) {
  const out = []
  const walk = (v) => {
    if (typeof v === 'string') out.push(v)
    else if (typeof v === 'function') {
      const r = v.length > 1 ? v('SIGNATURE', 'signature') : v({ projekt: 'Bad', m2: '58', paket: 'SIGNATURE' })
      walk(typeof r === 'string' ? r : r)
      walk(v('Linda'))
    } else if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') Object.values(v).forEach(walk)
  }
  walk(t)
  return out.join(' \n ')
}

describe('Anrede', () => {
  it('fällt bei unbekannten Werten auf du zurück', () => {
    expect(anredeVon('ihr')).toBe('ihr')
    expect(anredeVon(undefined)).toBe('du')
    expect(anredeVon('Sie')).toBe('du')
  })

  it('du: Kernsätze in der Einzahl', () => {
    const t = texteFuer('du')
    expect(t.hero.titel('Linda')).toBe('Linda, dein neues Bad liegt bei')
    expect(t.hero.eyebrow('Bad und Gäste-WC')).toBe('Dein Preisrahmen · Bad und Gäste-WC')
    expect(t.hero.unterzeile({ projekt: 'Bad und Gäste-WC', m2: '58', paket: 'SIGNATURE' }))
      .toBe('Gerechnet für Bad und Gäste-WC mit rund 58 m² Fliesenfläche, im Paket SIGNATURE, so wie wir es mit dir besprochen haben. Inklusive Mehrwertsteuer.')
    expect(t.grundversprechen.titel).toBe('In jedem Paket bekommst du ein fertiges Bad.')
    expect(t.spanne.titel).toBe('Eine genaue Zahl wäre heute geraten. Darum bekommst du eine ehrliche Spanne.')
    expect(t.detailplanung.titel).toBe('In der Detailplanung wird aus der Spanne dein Festpreis.')
    expect(t.abschluss.titel('28.12.2026')).toBe('Dein Preisrahmen gilt bis 28.12.2026.')
    expect(t.paketteil.markeMehr).toBe('Wenn du mehr willst')
  })

  it('ihr: Kernsätze in der Mehrzahl', () => {
    const t = texteFuer('ihr')
    expect(t.hero.titel('Linda und Max')).toBe('Linda und Max, euer neues Bad liegt bei')
    expect(t.hero.eyebrow('')).toBe('Euer Preisrahmen')
    expect(t.hero.unterzeile({ projekt: '', m2: '58', paket: 'SIGNATURE' }))
      .toBe('Gerechnet für rund 58 m² Fliesenfläche, im Paket SIGNATURE, so wie wir es mit euch besprochen haben. Inklusive Mehrwertsteuer.')
    expect(t.grundversprechen.titel).toBe('In jedem Paket bekommt ihr ein fertiges Bad.')
    expect(t.spanne.titel).toBe('Eine genaue Zahl wäre heute geraten. Darum bekommt ihr eine ehrliche Spanne.')
    expect(t.detailplanung.titel).toBe('In der Detailplanung wird aus der Spanne euer Festpreis.')
    expect(t.abschluss.titel('28.12.2026')).toBe('Euer Preisrahmen gilt bis 28.12.2026.')
    expect(t.paketteil.markeWeniger).toBe('Wenn ihr sparen wollt')
    expect(t.abgelaufen.titel('Linda und Max')).toBe('Hallo Linda und Max, euer Preisrahmen ist abgelaufen.')
  })

  it('ihr-Texte enthalten keine du-Formen und umgekehrt', () => {
    const ihr = alleTexte(texteFuer('ihr'))
    expect(ihr).not.toMatch(/\b(du|dein|deine|deinen|dir|dich|kannst|bekommst|hast|willst)\b/i)
    // „Wann könnt ihr anfangen?“ fragt der Kunde StoneTec – das „ihr“ dort ist gewollt.
    const du = alleTexte(texteFuer('du')).replace('Wann könnt ihr anfangen?', '')
    expect(du).not.toMatch(/\b(euer|eure|euren|euch|könnt|bekommt ihr|habt)\b/i)
  })

  it('kein Projekt ohne Bad: Gegenstand „Projekt“', () => {
    expect(gegenstandVon([{ label: 'Terrasse / Balkon' }])).toBe('Projekt')
    expect(gegenstandVon([{ label: 'Gäste-WC' }])).toBe('Bad')
    const t = texteFuer('du', { gegenstand: 'Projekt' })
    expect(t.hero.titel('Linda')).toBe('Linda, dein Projekt liegt bei')
    expect(t.grundversprechen.titel).toBe('In jedem Paket bekommst du ein fertiges Projekt.')
  })

  it('live: keine Platzhalter und keine unbestätigten Zusagen', () => {
    const alles = alleTexte(texteFuer('du')) + alleTexte(texteFuer('ihr')) + SATZ_AM_KNOPF
    expect(alles).not.toMatch(/\[(BELEG|ANNAHME|ORT|PRÜFEN)/)
    expect(alles).not.toContain('innerhalb eines Werktags')
    expect(alles).not.toContain('Die meisten unserer Kunden')
  })
})

describe('Hero-Bild', () => {
  it('liefert nur Bilder aus der Liste', () => {
    expect(heroBild('pool').src).toBe('/images/preisrahmen/pool.webp')
    expect(heroBild('../x').key).toBe('bad-hell')
    expect(heroBild(undefined).key).toBe('bad-hell')
    expect(Object.keys(HERO_BILDER)).toHaveLength(10)
  })
})
