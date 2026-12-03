// Erfundene Beispieldaten für die lokale Ansicht (?demo=1 im Dev-Modus,
// &anrede=ihr für die Paar-Form, &anzahl=1|2 für weniger Pakete). Keine echten Kunden.

const GEMEINSAM = ['Aufmaß vor Ort und 3D-Visualisierung deines Raums', 'Abdichtung nach DIN 18534']

const VARIANTEN = [
  {
    name: 'PUR', claim: 'klar. präzise. basic.', titel: 'Das Wesentliche, meisterhaft gemacht.',
    text: 'Dasselbe Handwerk in der schlanken Ausführung, mit einem bewusst klaren Umfang.',
    brutto: 13090, besprochen: false,
    vorteile: ['Fliesen im Format 60 × 120 cm', 'Wände halbhoch gefliest'],
    umfang: [...GEMEINSAM, 'ca. 28 m² Fliesenfläche'],
    ausfuehrung: ['Putz- und Estricharbeiten sind nicht enthalten'], zusatz: [],
  },
  {
    name: 'SIGNATURE', claim: 'großzügig. ruhig. durchdacht.', titel: 'Unsere Handschrift.',
    text: 'Die ausgewogene Mitte aus Gestaltung, Format und Ausführung.',
    brutto: 17042.07, besprochen: true,
    vorteile: ['Großformat 120 × 120 cm mit wenigen Fugen', 'Jollykante statt Abschlussschiene', 'Dämm- und Entkopplungsmatten'],
    umfang: [...GEMEINSAM, 'ca. 38 m² Fliesenfläche'],
    ausfuehrung: ['Duschestrich mit Gefälle'], zusatz: ['Nische in der Dusche'],
  },
  {
    name: 'MASTERPIECE', claim: 'maßgefertigt. fugenarm. besonders.', titel: 'Ohne Kompromisse.',
    text: 'Für alle, die beim Material und bei den Details noch weiter gehen wollen.',
    brutto: 25585, besprochen: false,
    vorteile: ['XXL-Format bis unter die Decke', 'Waschtisch nach Maß aus der eigenen Manufaktur', 'CNC- und Wasserstrahl-Zuschnitte'],
    umfang: [...GEMEINSAM, 'ca. 44 m² Fliesenfläche'],
    ausfuehrung: ['Duschestrich mit Gefälle', 'Verklebte Gehrungskanten'], zusatz: [],
  },
]

/** @param {{anrede?: string|null, anzahl?: string|null}} [opt] */
export function demoAngebot({ anrede, anzahl } = {}) {
  const varianten = anzahl === '1' ? [VARIANTEN[1]] : anzahl === '2' ? VARIANTEN.slice(0, 2) : VARIANTEN
  const ihr = anrede === 'ihr'
  return {
    id: '0'.repeat(32),
    kunde: ihr ? 'Erika und Max' : 'Erika',
    anrede: ihr ? 'ihr' : 'du',
    projekt: 'Bad und Gäste-WC',
    ansprechpartner: 'Tim Dunkerbeck',
    angebotsnummer: 'ANG-000',
    angebotsdatum: '2026-12-01',
    gueltig_bis: '2026-12-29',
    abgelaufen: false,
    zeitraum: 'März/April 2027',
    mwst: 19,
    bereiche: ['badezimmer'],
    titelbild: 'bad-hell',
    bilder: [
      { src: '/images/preisrahmen/bad-marmor.webp', paket: '' },
      { src: '/images/preisrahmen/bad-holz.webp', paket: 'MASTERPIECE' },
    ],
    fliesen: [{ raum: 'Bad', auswahl: 'Feinsteinzeug Beige matt, 120 × 120 cm' }],
    varianten,
  }
}
