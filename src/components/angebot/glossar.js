// Fachbegriffe aus den Angeboten bekommen automatisch ein Fragezeichen. Die
// Erklärungen liegen hier zentral — für jedes Angebot und jeden Raum gleich.
import { texteFuer } from '../preisrahmen/texte.js'

/** Reihenfolge zählt: spezifischere Begriffe zuerst. */
const BEGRIFFE = [
  ['abdichtung', /(?:Abdichtung nach )?DIN\s*18534/i],
  ['entkopplung', /(?:Dämm-?\s*(?:und|&)\s*)?Entkopplungs(?:matten?|ebene|bahn)?|Entkopplung/i],
  ['gehrung', /Jolly(?:kante|schnitt)n?|Gehrungskanten?|Gehrungsschnitte?|auf Gehrung|Gehrung/i],
  ['cnc', /CNC(?:-\s*und\s*(?:5-Achs-)?Wasserstrahl\w*)?(?:-?Zuschnitte?)?|(?:5-Achs-)?Wasserstrahl\w*(?:-Zuschnitte?)?/i],
  ['formate', /XXL-?\s?(?:Formate?n?|Fliesen)|Großformat\w*|großformatige\w*(?: Keramik| Fliesen)?/i],
  ['deckenhoch', /deckenhoch\w*|bis unter die Decke/i],
  ['waschtisch', /Waschtisch(?:e|en)? nach Maß|maßgefertigte\w* Waschtisch\w*|Keramik-?Waschtisch\w*/i],
  ['estrich', /Duschestrich\w*|Gefälleestrich\w*/i],
  ['trockenbau', /Trockenbau\w*/i],
  ['vorarbeiten', /Vorarbeiten|Untergrundvorbereitung/i],
  ['visualisierung', /3D-Visualisierung\w*|3D-Planung/i],
  ['steuer', /§\s*35a(?:\s*EStG)?/i],
]

/** @param {'du'|'ihr'} anrede */
export function glossarInfos(anrede) {
  const ihr = anrede === 'ihr'
  return {
    ...texteFuer(anrede).infos,
    abdichtung: {
      titel: 'Abdichtung nach DIN 18534',
      text: 'Die Norm regelt, wie Räume mit Wasser abgedichtet werden. Die Dichtschicht liegt unter den Fliesen und schützt Wände und Boden, denn Fugen allein sind nicht wasserdicht.',
    },
    entkopplung: {
      titel: 'Entkopplung',
      text: 'Eine Zwischenlage zwischen Untergrund und Fliese. Sie fängt Spannungen auf, damit sich Bewegungen im Boden nicht als Riss in der Fliese zeigen.',
    },
    gehrung: {
      titel: 'Gehrung oder Jollykante',
      text: 'Statt einer Abschlussschiene werden die Fliesenkanten schräg geschliffen und an der Ecke zusammengesetzt. Die Ecke sieht aus wie aus einem Stück.',
    },
    cnc: {
      titel: 'CNC- und Wasserstrahl-Zuschnitte',
      text: 'Computergesteuerte Maschinen schneiden Ausschnitte, Rundungen und Sonderformen millimetergenau, auch in große und harte Platten.',
    },
    estrich: {
      titel: 'Duschestrich',
      text: 'Die Schicht unter den Fliesen in der bodengleichen Dusche. Sie bekommt ein Gefälle, damit das Wasser sicher zum Ablauf läuft.',
    },
    trockenbau: {
      titel: 'Trockenbau',
      text: 'Wände, Verkleidungen oder Ablagen aus Bauplatten, zum Beispiel vor Leitungen oder für eine Nische.',
    },
    visualisierung: {
      titel: '3D-Visualisierung',
      text: ihr
        ? 'Ein räumliches Bild eurer Planung, damit ihr Fliesen und Aufteilung seht, bevor der erste Stein liegt.'
        : 'Ein räumliches Bild deiner Planung, damit du Fliesen und Aufteilung siehst, bevor der erste Stein liegt.',
    },
    steuer: {
      titel: 'Steuervorteil nach § 35a EStG',
      text: 'Von den Lohnkosten für Handwerkerleistungen im eigenen Haushalt lassen sich 20 %, höchstens 1.200 € im Jahr, von der Steuer abziehen, wenn per Rechnung und Überweisung bezahlt wird. Im Zweifel hilft die Steuerberatung.',
    },
  }
}

/**
 * Zerlegt einen Satz in Segmente für InfoText. Jeder Begriff wird nur beim ersten
 * Vorkommen markiert; `genutzt` sorgt dafür, dass das über mehrere Zeilen gilt.
 * @param {string} text
 * @param {Set<string>} [genutzt]
 * @returns {(string | {info: string, text: string})[]}
 */
export function segmenteMitInfos(text, genutzt = new Set()) {
  const treffer = []
  for (const [info, re] of BEGRIFFE) {
    if (genutzt.has(info)) continue
    const m = re.exec(text)
    if (!m) continue
    const von = m.index
    const bis = von + m[0].length
    if (treffer.some((t) => von < t.bis && bis > t.von)) continue
    treffer.push({ info, von, bis })
    genutzt.add(info)
  }
  if (treffer.length === 0) return [text]
  const segmente = []
  let ende = 0
  for (const t of treffer.sort((a, b) => a.von - b.von)) {
    if (t.von > ende) segmente.push(text.slice(ende, t.von))
    segmente.push({ info: t.info, text: text.slice(t.von, t.bis) })
    ende = t.bis
  }
  if (ende < text.length) segmente.push(text.slice(ende))
  return segmente
}
