import { Link } from 'react-router-dom'
import { TELEFON_ANZEIGE, TELEFON_LINK } from '../preisrahmen/ui.jsx'
import { angebotTexte } from './texte.js'

const TEXTE = {
  loading: { titel: 'Dein Angebot wird geladen …', text: '' },
  notfound: {
    titel: 'Dieses Angebot gibt es nicht (mehr).',
    text: 'Vielleicht ist der Link unvollständig oder die Seite wurde gelöscht. Ruf uns gern an, dann schicken wir dir den Link neu.',
  },
  error: {
    titel: 'Gerade können wir das Angebot nicht laden.',
    text: 'Bitte versuch es in ein paar Minuten noch einmal oder ruf uns an.',
  },
}

/** Lade-, Fehler-, „nicht gefunden“- und Abgelaufen-Zustand. */
export default function Zustand({ art, data }) {
  const abgelaufen = art === 'expired' && data
  const t = abgelaufen
    ? (() => { const a = angebotTexte(data.anrede).abgelaufen; return { titel: a.titel(data.kunde), text: a.text } })()
    : TEXTE[art] ?? TEXTE.error
  return (
    <section className="flex min-h-[70vh] items-center px-6 pt-32 pb-20 md:px-12 lg:px-20" aria-live="polite">
      <div className="mx-auto w-full max-w-3xl">
        <h1 className="font-sora text-[clamp(1.9rem,4vw,3rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-inv-light text-balance">{t.titel}</h1>
        {t.text && (
          <>
            <p className="mt-5 max-w-xl font-dm text-[1rem] leading-relaxed text-inv-mid">{t.text}</p>
            <div className="mt-8 flex flex-wrap gap-5 font-dm text-[0.95rem]">
              <a href={TELEFON_LINK} className="text-inv-light underline underline-offset-4">{TELEFON_ANZEIGE}</a>
              <Link to="/kontakt" className="text-inv-mid underline underline-offset-4 hover:text-white">Zum Kontaktformular</Link>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
