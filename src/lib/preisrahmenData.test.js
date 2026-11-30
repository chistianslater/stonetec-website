import { describe, it, expect, vi, afterEach } from 'vitest'
import { loadPreisrahmen, formatEuro, formatSpanne, formatDatum, DEMO_PREISRAHMEN } from './preisrahmenData.js'

afterEach(() => vi.unstubAllGlobals())

describe('loadPreisrahmen', () => {
  it('lehnt ungültige IDs ab, ohne den Server zu fragen', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    await expect(loadPreisrahmen('../x')).resolves.toEqual({ status: 'notfound' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('liefert die Daten bei 200', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ ok: true, data: DEMO_PREISRAHMEN }) }))
    const r = await loadPreisrahmen('abcdef0123456789')
    expect(r.status).toBe('ok')
    expect(r.data.kunde).toBe(DEMO_PREISRAHMEN.kunde)
    expect(fetch).toHaveBeenCalledWith('/api/preisrahmen.php?id=abcdef0123456789', expect.any(Object))
  })

  it('meldet abgelaufene Preisrahmen eigens', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ ok: true, data: { ...DEMO_PREISRAHMEN, abgelaufen: true } }) }))
    expect((await loadPreisrahmen('abcdef0123456789')).status).toBe('expired')
  })

  it('unterscheidet „gibt es nicht“ und Serverfehler', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({ ok: false }) }))
    expect((await loadPreisrahmen('abcdef0123456789')).status).toBe('notfound')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    expect((await loadPreisrahmen('abcdef0123456789')).status).toBe('error')
  })
})

describe('Formatierung', () => {
  it('formatiert Euro, Spannen und Datum deutsch', () => {
    expect(formatEuro(16000)).toBe('16.000 €')
    expect(formatSpanne({ von: 16000, bis: 24000 })).toBe('16.000 – 24.000 €')
    expect(formatDatum('2026-12-28')).toBe('28.12.2026')
    expect(formatDatum('kaputt')).toBe('')
  })
})
