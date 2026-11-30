import { describe, it, expect } from 'vitest'
import { parseAnfragePrefill, DETAILPLANUNG_NACHRICHT } from './anfragePrefill.js'

describe('parseAnfragePrefill', () => {
  it('liest Anliegen Detailplanung und Preisrahmen-ID aus der URL', () => {
    expect(parseAnfragePrefill('?anliegen=detailplanung&preisrahmen=abcdef0123456789')).toEqual({
      anliegen: 'detailplanung', preisrahmen: 'abcdef0123456789', message: DETAILPLANUNG_NACHRICHT,
    })
  })
  it('liefert null ohne passende Parameter', () => {
    expect(parseAnfragePrefill('')).toBeNull()
    expect(parseAnfragePrefill('?utm_source=x')).toBeNull()
  })
  it('verwirft ungültige IDs, behält aber das Anliegen', () => {
    expect(parseAnfragePrefill('?anliegen=detailplanung&preisrahmen=<script>')).toEqual({
      anliegen: 'detailplanung', preisrahmen: '', message: DETAILPLANUNG_NACHRICHT,
    })
  })
  it('ignoriert unbekannte Anliegen', () => {
    expect(parseAnfragePrefill('?anliegen=rabatt')).toBeNull()
  })
})
