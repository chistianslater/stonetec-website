import { describe, it, expect, vi } from 'vitest'
import {
  cleanAngebotId, loadAngebot, sendePaketwahl, formatPreis, preisUnterschied,
  sortiereVarianten, istAusschluss, paketVergleich, referenzBilder,
} from './angebotData.js'
import { demoAngebot } from './angebotDemo.js'

const ID = 'a'.repeat(32)
const antwort = (status, body) => vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => body })

describe('loadAngebot', () => {
  it('fragt ungültige IDs gar nicht erst an', async () => {
    const f = vi.fn()
    expect(await loadAngebot('../x', f)).toEqual({ status: 'notfound' })
    expect(f).not.toHaveBeenCalled()
    expect(cleanAngebotId(ID)).toBe(ID)
  })

  it.each([
    [404, {}, 'notfound'],
    [500, {}, 'error'],
    [200, { ok: true, data: { abgelaufen: true } }, 'expired'],
    [200, { ok: true, data: { varianten: [] } }, 'error'],
    [200, { ok: true, data: { varianten: [{}] } }, 'ok'],
  ])('Status %i → %s', async (status, body, erwartet) => {
    expect((await loadAngebot(ID, antwort(status, body))).status).toBe(erwartet)
  })

  it('meldet Netzfehler als error', async () => {
    expect(await loadAngebot(ID, vi.fn().mockRejectedValue(new Error('offline')))).toEqual({ status: 'error' })
  })
})

describe('sendePaketwahl', () => {
  it('meldet Erfolg nur, wenn der Server ok sagt', async () => {
    expect(await sendePaketwahl({}, antwort(200, { ok: true }))).toEqual({ ok: true })
    expect(await sendePaketwahl({}, antwort(502, { ok: false, error: 'Bitte anrufen.' }))).toEqual({ ok: false, error: 'Bitte anrufen.' })
    expect((await sendePaketwahl({}, vi.fn().mockRejectedValue(new Error('x')))).ok).toBe(false)
  })
})

describe('Preise', () => {
  it('zeigt Angebotspreise centgenau', () => {
    expect(formatPreis(17042.07)).toBe('17.042,07 €')
  })

  it('rechnet den Abstand ohne Rundungsfehler', () => {
    expect(preisUnterschied({ brutto: 17042.07 }, { brutto: 13090 })).toEqual({ betrag: 3952.07, richtung: 'weniger' })
    expect(preisUnterschied({ brutto: 0.3 }, { brutto: 0.1 + 0.2 }).richtung).toBe('gleich')
  })

  it('stellt das besprochene Paket nach vorn, dann mehr, dann weniger', () => {
    expect(sortiereVarianten(demoAngebot().varianten).map((v) => v.name)).toEqual(['SIGNATURE', 'MASTERPIECE', 'PUR'])
  })
})

describe('paketVergleich', () => {
  it('erkennt Ausschlüsse', () => {
    expect(istAusschluss('Vorarbeiten sind nicht enthalten')).toBe(true)
    expect(istAusschluss('Estrich nicht im Preis inbegriffen')).toBe(true)
    expect(istAusschluss('Elektroarbeiten bauseits')).toBe(true)
    expect(istAusschluss('Abdichtung enthalten')).toBe(false)
  })

  it.each([
    'Putzarbeiten sind nicht in diesem Paket enthalten',
    'Nicht für Türzargen enthalten',
    'Keine Putzarbeiten enthalten',
    'Entsorgung ist nicht eingerechnet',
    'Elektroarbeiten sind nicht Teil des Angebots',
    'Sanitärobjekte zzgl.',
    'Armaturen durch den Bauherrn',
    'Strom und Wasser bauseitig',
    'Nicht im Preis: Malerarbeiten',
  ])('erkennt „%s“ als Ausschluss', (z) => expect(istAusschluss(z)).toBe(true))

  it.each([
    'Exklusive Großformate',
    'Exklusiv für euch: 3D-Visualisierung',
    'Nicht nur Boden, auch Sockel inklusive',
    'Abdichtung nach DIN 18534 inklusive',
    'Nischen in der Dusche',
  ])('hält „%s“ nicht für einen Ausschluss', (z) => expect(istAusschluss(z)).toBe(false))

  it('zeigt Gemeinsames einmal und Ausschlüsse nie im Aufklapper', () => {
    const v = [
      { name: 'A', vorteile: ['Nur A'], umfang: ['Aufmaß', 'Putz ist nicht enthalten'] },
      { name: 'B', vorteile: [], umfang: ['aufmaß.', 'B1', 'B2', 'B3', 'B4', 'B5', 'Elektro bauseits'] },
    ]
    const r = paketVergleich(v)
    expect(r.gemeinsam).toEqual(['Aufmaß'])
    expect(r.je.A).toEqual({ unterschiede: ['Nur A'], nicht: ['Putz ist nicht enthalten'], weitere: [] })
    expect(r.je.B).toEqual({ unterschiede: ['B1', 'B2', 'B3', 'B4'], nicht: ['Elektro bauseits'], weitere: ['B5'] })
  })

  it('führt einen Ausschluss aller Pakete zentral auf', () => {
    const z = 'Vorarbeiten sind nicht enthalten'
    const r = paketVergleich([{ name: 'A', umfang: [z] }, { name: 'B', umfang: [z] }])
    expect(r.gemeinsamNicht).toEqual([z])
    expect(r.gemeinsam).toEqual([])
  })

  it('vergleicht ein einzelnes Paket nicht mit sich selbst', () => {
    const r = paketVergleich(demoAngebot({ anzahl: '1' }).varianten)
    expect(r.gemeinsam).toEqual([])
    expect(r.je.SIGNATURE.unterschiede.length).toBeGreaterThan(0)
  })

  it('verliert keine Zeile', () => {
    const { varianten } = demoAngebot()
    const r = paketVergleich(varianten)
    for (const v of varianten) {
      const gezeigt = [...r.gemeinsam, ...r.gemeinsamNicht, ...r.je[v.name].unterschiede, ...r.je[v.name].nicht, ...r.je[v.name].weitere]
      for (const z of [...v.vorteile, ...v.umfang, ...v.ausfuehrung, ...v.zusatz]) expect(gezeigt).toContain(z)
    }
  })
})

describe('referenzBilder', () => {
  const sections = [
    { id: 'badezimmer', title: 'Bad', images: [{ id: 1 }, { id: 2 }, { id: 3 }] },
    { id: 'terrasse', title: 'Terrasse', images: [{ id: 4 }] },
  ]
  it('wechselt reihum zwischen den Bereichen', () => {
    expect(referenzBilder(sections, ['badezimmer', 'terrasse'], 3).map((b) => b.id)).toEqual([1, 4, 2])
  })
  it('nimmt ohne Auswahl das Bad und übersteht Unbekanntes', () => {
    expect(referenzBilder(sections, [], 6)).toHaveLength(3)
    expect(referenzBilder(sections, ['pool'], 6)).toEqual([])
  })
})
