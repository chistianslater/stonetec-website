import { SectionTitle, TELEFON_ANZEIGE, TELEFON_LINK } from '../preisrahmen/ui.jsx'
import { formatDatum } from '../../lib/preisrahmenData.js'

/** Gültigkeit, Ansprechpartner und der Hinweis, welches Dokument verbindlich ist. */
export default function Abschluss({ data, t, onCta }) {
  const a = t.abschluss
  const datum = formatDatum(data.gueltig_bis)
  return (
    <section className="bg-dark-bg px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto max-w-4xl">
        {datum && <SectionTitle dark>{a.titel(datum)}</SectionTitle>}
        <p className="mt-5 max-w-2xl font-dm text-[1.02rem] leading-relaxed text-inv-mid">{a.text(data.ansprechpartner)}</p>
        <p className="mt-3 font-sora text-[1.5rem] font-extralight text-inv-light">
          <a href={TELEFON_LINK} onClick={() => onCta('telefon_abschluss')} className="whitespace-nowrap underline-offset-4 hover:underline">{TELEFON_ANZEIGE}</a>
        </p>
        <div className="mt-8">
          <a href="#wahl" onClick={() => onCta('abschluss')} className="inline-block bg-warm-bg px-8 py-4 font-dm text-[0.82rem] font-semibold uppercase tracking-wider text-warm-text transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm-stein">{a.knopf}</a>
        </div>
        <p className="mt-10 max-w-2xl font-dm text-[0.85rem] leading-relaxed text-inv-muted">{a.verbindlich(data.angebotsnummer)}</p>
      </div>
    </section>
  )
}
