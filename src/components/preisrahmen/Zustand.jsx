import { Link } from 'react-router-dom'
import { TELEFON_ANZEIGE, TELEFON_LINK } from './ui.jsx'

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
        <h1 className="font-sora text-[clamp(1.9rem,4vw,3rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-warm-text text-balance">
          {t.titel}
        </h1>
        {t.text && (
          <>
            <p className="mt-5 max-w-xl font-dm text-[1rem] leading-relaxed text-warm-mittel">{t.text}</p>
            <div className="mt-8 flex flex-wrap gap-5 font-dm text-[0.95rem]">
              <a href={TELEFON_LINK} className="text-warm-text underline underline-offset-4">{TELEFON_ANZEIGE}</a>
              <Link to="/kontakt" className="text-warm-mittel underline underline-offset-4 hover:text-warm-text">Zum Kontaktformular</Link>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

/** Abgelaufen: keine Preise mehr, aber freundliche Ansprache und der Weg zurück. */
export function Abgelaufen({ data }) {
  return (
    <section className="flex min-h-[70vh] items-center px-6 pt-32 pb-20 md:px-12 lg:px-20">
      <div className="mx-auto w-full max-w-3xl">
        <h1 className="font-sora text-[clamp(1.9rem,4vw,3rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-warm-text text-balance">
          Hallo {data.kunde}, dein Preisrahmen ist abgelaufen.
        </h1>
        <p className="mt-5 max-w-xl font-dm text-[1rem] leading-relaxed text-warm-mittel">
          Preise für Material und Arbeit ändern sich. Deshalb zeigen wir die Spanne nach Ablauf nicht mehr an. Melde dich, dann aktualisieren wir sie für dich, oder starte direkt mit der Detailplanung.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <Link
            to={`/kontakt?anliegen=detailplanung&preisrahmen=${data.id}`}
            className="bg-warm-text px-8 py-4 font-dm text-[0.82rem] font-semibold uppercase tracking-wider text-warm-bg transition-colors hover:bg-warm-anthrazit"
          >
            Neu anfragen
          </Link>
          <a href={TELEFON_LINK} className="font-dm text-[0.95rem] text-warm-text underline underline-offset-4">{TELEFON_ANZEIGE}</a>
        </div>
      </div>
    </section>
  )
}
