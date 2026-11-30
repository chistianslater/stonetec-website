// Hero-Bilder der Preisrahmen-Seite. Die Schlüssel müssen mit PREISRAHMEN_BILDER in
// public/api/preisrahmen_store.php übereinstimmen (serverseitige Whitelist).
// Alle Bilder sind echte StoneTec-Projekte von der Website, als WebP unter /images/preisrahmen/.

const BAD = 'Ein fertiges Bad von StoneTec.'
const BODEN = 'Ein fertiger Boden von StoneTec.'
const TERRASSE = 'Eine fertige Terrasse von StoneTec.'

export const HERO_BILDER = {
  'bad-hell': { width: 1600, height: 1066, alt: 'Helles Bad mit Rundspiegel und bodengleicher Dusche', unterzeile: BAD },
  'bad-wanne': { width: 1600, height: 1068, alt: 'Bad mit freistehender Wanne und Holzbalken', unterzeile: BAD },
  'bad-holz': { width: 1600, height: 1068, alt: 'Bad mit Doppelwaschtisch aus Holz', unterzeile: BAD },
  'bad-marmor': { width: 1500, height: 1005, alt: 'Dusche mit großformatigen Fliesen in Marmoroptik', unterzeile: BAD },
  'gaeste-wc': { width: 1600, height: 1068, alt: 'Kleines Bad mit großformatigen Fliesen', unterzeile: BAD },
  kueche: { width: 1600, height: 1066, alt: 'Küche mit großformatigem Fliesenboden', unterzeile: BODEN },
  wohnen: { width: 1600, height: 1068, alt: 'Wohnraum mit großformatigem Fliesenboden', unterzeile: BODEN },
  'wohnen-hell': { width: 1600, height: 1068, alt: 'Heller Wohnraum mit Fliesenboden', unterzeile: BODEN },
  terrasse: { width: 1400, height: 935, alt: 'Terrasse mit großformatigen Platten', unterzeile: TERRASSE },
  pool: { width: 1400, height: 938, alt: 'Terrasse mit Pool', unterzeile: TERRASSE },
}

export const BILD_STANDARD = 'bad-hell'

/** @param {unknown} key */
export function heroBild(key) {
  const k = typeof key === 'string' && HERO_BILDER[key] ? key : BILD_STANDARD
  return { key: k, src: `/images/preisrahmen/${k}.webp`, ...HERO_BILDER[k] }
}

export const BILD_VERLEGUNG = { src: '/images/preisrahmen/verlegung.webp', width: 900, height: 900 }
export const BILD_VISUALISIERUNG = { src: '/images/preisrahmen/visualisierung.webp', width: 1080, height: 750 }
