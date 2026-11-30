import { Link } from 'react-router-dom'
import { TELEFON_ANZEIGE, TELEFON_LINK } from './ui.jsx'
import { texteFuer } from './texte.js'

const TEXTE = {
  loading: { titel: 'Dein Preisrahmen wird geladen …', text: '' },
  notfound: {
    titel: 'Diesen Preisrahmen gibt es nicht (mehr).',
    text: 'Vielleicht ist der Link unvollständig oder wurde gelöscht. Ruf uns gern an, dann schicken wir ihn dir neu.',
  },
  error: {
    titel: 'Gerade können wir den Preisrahmen nicht laden.',
    text: 'Bitte versuch es in ein paar Minuten noch einmal oder ruf uns an.',
  },
}

/** Lade-, Fehler- und „nicht gefunden“-Zustand. */
export default function Zustand({ art }) {
  const t = TEXTE[art] ?? TEXTE.error
  return (
    <section className="flex min-h-[70vh] items-center px-6 pt-32 pb-20 md:px-12 lg:px-20" aria-live="polite">
      <div className="mx-auto w-full max-w-3xl">
        <h1 className="font-sora text-[clamp(1.9rem,4vw,3rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-inv-light text-balance">
          {t.titel}
        </h1>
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

/** Abgelaufen: keine Preise mehr, aber freundliche Ansprache und der Weg zurück. */
export function Abgelaufen({ data }) {
  const t = texteFuer(data.anrede).abgelaufen
  return (
    <section className="flex min-h-[70vh] items-center px-6 pt-32 pb-20 md:px-12 lg:px-20">
      <div className="mx-auto w-full max-w-3xl">
        <h1 className="font-sora text-[clamp(1.9rem,4vw,3rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-inv-light text-balance">
          {t.titel(data.kunde)}
        </h1>
        <p className="mt-5 max-w-xl font-dm text-[1rem] leading-relaxed text-inv-mid">{t.text}</p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <Link
            to={`/kontakt?anliegen=detailplanung&preisrahmen=${data.id}`}
            className="bg-warm-bg px-8 py-4 font-dm text-[0.82rem] font-semibold uppercase tracking-wider text-warm-text transition-colors hover:bg-white"
          >
            {t.knopf}
          </Link>
          <a href={TELEFON_LINK} className="font-dm text-[0.95rem] text-inv-light underline underline-offset-4">{TELEFON_ANZEIGE}</a>
        </div>
      </div>
    </section>
  )
}
