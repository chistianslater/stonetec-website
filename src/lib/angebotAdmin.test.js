import { describe, it, expect } from 'vitest'
import { parsePreis, preisText, zeilen, parseFliesen, fliesenText, ausschluesse, AUSSCHLUSS as IM_ADMIN } from '../../public/admin/angebote-parse.js'
import { AUSSCHLUSS as AUF_DER_SEITE } from './angebotData.js'

describe('Preiseingabe im Admin', () => {
  it.each([
    ['14.321,07 €', 14321.07],
    ['14321,07', 14321.07],
    ['14321.07', 14321.07],
    ['14.321', 14321],
    ['1.234.567,00', 1234567],
  ])('%s', (text, zahl) => expect(parsePreis(text)).toBe(zahl))

  it.each(['', 'abc', '0', '-5', '12,345', '1,5,0'])('lehnt "%s" ab', (text) => expect(parsePreis(text)).toBeNull())

  it('schreibt Preise deutsch und liest sie wieder', () => {
    expect(preisText(14321.7)).toBe('14.321,70')
    expect(parsePreis(preisText(14321.7))).toBe(14321.7)
    expect(preisText(null)).toBe('')
  })
})

describe('Zeilenfelder', () => {
  it('lässt Leerzeilen weg', () => expect(zeilen(' a \n\n b ')).toEqual(['a', 'b']))
  it('trennt Raum und Fliese und baut den Text zurück', () => {
    const liste = parseFliesen('Bad: Beige 120 × 120\nGrau matt')
    expect(liste).toEqual([{ raum: 'Bad', auswahl: 'Beige 120 × 120' }, { raum: '', auswahl: 'Grau matt' }])
    expect(fliesenText(liste)).toBe('Bad: Beige 120 × 120\nGrau matt')
  })
})

describe('Ausschlüsse im Admin', () => {
  it('prüft mit derselben Regel wie die Kundenseite', () => {
    expect(IM_ADMIN.source).toBe(AUF_DER_SEITE.source)
    expect(IM_ADMIN.flags).toBe(AUF_DER_SEITE.flags)
  })
  it('listet die erkannten Zeilen', () => expect(ausschluesse(['a', 'Putz ist nicht enthalten'])).toEqual(['Putz ist nicht enthalten']))
})
