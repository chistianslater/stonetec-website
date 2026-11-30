import { SectionTitle, FestpreisKnopf, TELEFON_ANZEIGE, TELEFON_LINK } from './ui.jsx'
import { KNOPF, SATZ_AM_KNOPF } from './texte.js'
import { formatDatum } from '../../lib/preisrahmenData.js'

/** Gültigkeit, Ansprechpartner, noch einmal der Knopf. */
export default function Abschluss({ data, t, onCta }) {
  const datum = formatDatum(data.gueltig_bis)
  return (
    <section className="bg-dark-bg px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto max-w-4xl">
        {datum && <SectionTitle dark>{t.abschluss.titel(datum)}</SectionTitle>}
        <p className="mt-5 max-w-2xl font-dm text-[1.02rem] leading-relaxed text-inv-mid">
          {t.abschluss.text(data.ansprechpartner)}
        </p>
        <p className="mt-3 font-sora text-[1.5rem] font-extralight text-inv-light">
          <a href={TELEFON_LINK} onClick={() => onCta('telefon_abschluss')} className="whitespace-nowrap underline-offset-4 hover:underline">
            {TELEFON_ANZEIGE}
          </a>
        </p>
        <div className="mt-8">
          <FestpreisKnopf onClick={() => onCta('abschluss')}>{KNOPF}</FestpreisKnopf>
          <p className="mt-3 font-dm text-[0.85rem] text-inv-muted">{SATZ_AM_KNOPF}</p>
        </div>
      </div>
    </section>
  )
}
