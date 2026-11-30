// Vorbelegung des Anfrageformulars, wenn der Besucher von einer Preisrahmen-Seite
// kommt (z. B. /kontakt?anliegen=detailplanung&preisrahmen=<id>). Bewusst nur ein
// bekanntes Anliegen und eine streng geprüfte ID — alles andere wird ignoriert.

export const DETAILPLANUNG_NACHRICHT =
  'Ich möchte die Detailplanung (599 €) für meinen Preisrahmen beauftragen.'

const ID_RE = /^[a-f0-9]{16}$/

/** Gültige Preisrahmen-ID oder ''. */
export function cleanPreisrahmenId(id) {
  return typeof id === 'string' && ID_RE.test(id) ? id : ''
}

/**
 * @param {string} search  z. B. window.location.search
 * @returns {{anliegen: string, preisrahmen: string, message: string} | null}
 */
export function parseAnfragePrefill(search) {
  const params = new URLSearchParams(search || '')
  if (params.get('anliegen') !== 'detailplanung') return null
  return {
    anliegen: 'detailplanung',
    preisrahmen: cleanPreisrahmenId(params.get('preisrahmen')),
    message: DETAILPLANUNG_NACHRICHT,
  }
}
