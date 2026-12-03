import { describe, it, expect } from 'vitest'
import { glossarInfos, segmenteMitInfos } from '../components/angebot/glossar.js'
import { angebotTexte, gegenstandVon } from '../components/angebot/texte.js'
import { seitenAdresse, istAngebotsAdresse, zielAusserhalb } from './consent.js'

const infos = (segmente) => segmente.filter((s) => typeof s !== 'string').map((s) => s.info)
const zusammen = (segmente) => segmente.map((s) => (typeof s === 'string' ? s : s.text)).join('')

describe('Glossar', () => {
  it.each([
    ['Abdichtung nach DIN 18534', 'abdichtung'],
    ['Verklebte Gehrungskanten', 'gehrung'],
    ['Jollykante statt Schiene', 'gehrung'],
    ['Dämm- und Entkopplungsmatten', 'entkopplung'],
    ['XXL-Formate im Bad', 'formate'],
    ['Großformat 120 × 120 cm', 'formate'],
    ['bis unter die Decke', 'deckenhoch'],
    ['Waschtisch nach Maß', 'waschtisch'],
    ['Duschestrich mit Gefälle', 'estrich'],
    ['CNC- und Wasserstrahl-Zuschnitte', 'cnc'],
    ['Steuervorteil nach § 35a EStG', 'steuer'],
  ])('erkennt „%s“', (text, info) => {
    const s = segmenteMitInfos(text)
    expect(infos(s)).toContain(info)
    expect(zusammen(s)).toBe(text)
  })

  it('markiert jeden Begriff nur einmal über mehrere Zeilen', () => {
    const genutzt = new Set()
    expect(infos(segmenteMitInfos('Gehrung hier', genutzt))).toEqual(['gehrung'])
    expect(segmenteMitInfos('Gehrung dort', genutzt)).toEqual(['Gehrung dort'])
  })

  it.each(['du', 'ihr'])('hat für jeden markierbaren Begriff eine Erklärung (%s)', (anrede) => {
    const alle = infos(segmenteMitInfos('DIN 18534, Entkopplung, Gehrung, CNC, Großformat, deckenhoch, Waschtisch nach Maß, Duschestrich, Trockenbau, Vorarbeiten, 3D-Visualisierung, § 35a'))
    expect(alle).toHaveLength(12)
    for (const key of alle) {
      expect(glossarInfos(anrede)[key]?.titel).toBeTruthy()
      expect(glossarInfos(anrede)[key]?.text).toBeTruthy()
    }
  })
})

describe('Angebotstexte', () => {
  it('spricht eine Person mit du, mehrere mit ihr an', () => {
    expect(angebotTexte('du').hero.titel('Erika')).toBe('Erika, dein individuelles Angebot ist fertig.')
    expect(angebotTexte('ihr').hero.titel('Erika und Max')).toContain('euer individuelles Angebot')
    expect(angebotTexte('quatsch').anrede).toBe('du')
  })

  it('verspricht keinen Vergleich, wenn es nur ein Paket gibt', () => {
    const t = angebotTexte('du', { anzahl: 1 })
    expect(t.hero.knopf).not.toMatch(/vergleich/i)
    expect(t.pakete.titel).toHaveLength(1)
    expect(t.fragen.liste.some((f) => /kombinieren/.test(f.frage))).toBe(false)
  })

  it('sagt klar, dass die Wahl noch kein Auftrag ist', () => {
    expect(angebotTexte('du').wahl.text).toContain('noch kein Auftrag')
    expect(angebotTexte('ihr').wahl.text).toContain('noch kein Auftrag')
  })

  it('behauptet nicht, Vorarbeiten seien immer enthalten', () => {
    expect(JSON.stringify(angebotTexte('du').grundversprechen)).not.toMatch(/Vorarbeiten|Eigenleistung/)
  })

  it('nennt ein Projekt ohne Bad nicht Bad', () => {
    expect(gegenstandVon(['terrasse'])).toBe('Projekt')
    expect(gegenstandVon(['wohnraum', 'badezimmer'])).toBe('Bad')
  })
})

describe('Seitenadresse für Analytics', () => {
  it('entfernt die geheime ID einer Angebotsseite', () => {
    expect(seitenAdresse(`https://x.test/angebot/${'ab'.repeat(16)}?utm=1`)).toEqual({ page_location: 'https://x.test/angebot/persoenlich?utm=1' })
  })
  it('lässt andere Seiten unverändert', () => {
    expect(seitenAdresse('https://x.test/preisrahmen/abc')).toEqual({})
  })
})

describe('Verlassen der Angebotsseite', () => {
  const hier = `https://x.test/angebot/${'ab'.repeat(16)}`

  it('erkennt den persönlichen Link', () => {
    expect(istAngebotsAdresse(hier)).toBe(true)
    expect(istAngebotsAdresse('https://x.test/angebote')).toBe(false)
  })

  it('macht aus Links auf andere Seiten echte Seitenwechsel', () => {
    expect(zielAusserhalb('/lookbook', hier)).toBe('https://x.test/lookbook')
    expect(zielAusserhalb('/', hier)).toBe('https://x.test/')
  })

  it.each(['#wahl', 'tel:028719912480', 'mailto:a@x.test', 'https://example.org/'])('lässt %s in Ruhe', (href) => {
    expect(zielAusserhalb(href, hier)).toBeNull()
  })
})
