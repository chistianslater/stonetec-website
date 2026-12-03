import { SectionTitle, TELEFON_ANZEIGE, TELEFON_LINK } from '../preisrahmen/ui.jsx'
import { formatDatum } from '../../lib/preisrahmenData.js'

function Block({ titel, children }) {
  return (
    <div className="border-t border-warm-anthrazit/15 pt-4">
      <dt className="font-dm text-[0.68rem] font-medium uppercase tracking-[2px] text-warm-mittel">{titel}</dt>
      <dd className="mt-2 font-sora text-[1.05rem] font-light leading-relaxed text-warm-text">{children}</dd>
    </div>
  )
}

/** Was zu diesem Vorhaben festgehalten ist: Fliesen, Zeitraum, Ansprechpartner. */
export default function Eckdaten({ data, t, onCta }) {
  const e = t.eckdaten
  return (
    <section className="px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto max-w-7xl">
        <SectionTitle>{e.titel}</SectionTitle>
        <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {data.fliesen?.length > 0 && (
            <Block titel={e.fliesen}>
              {data.fliesen.map((f) => <span key={`${f.raum}-${f.auswahl}`} className="block">{f.raum ? `${f.raum}: ` : ''}{f.auswahl}</span>)}
            </Block>
          )}
          {data.zeitraum && <Block titel={e.zeitraum}>{data.zeitraum}</Block>}
          <Block titel={e.partner}>
            {data.ansprechpartner}
            <a href={TELEFON_LINK} onClick={() => onCta('telefon_eckdaten')} className="block whitespace-nowrap underline underline-offset-4">{TELEFON_ANZEIGE}</a>
          </Block>
          <Block titel={e.angebot}>{data.angebotsnummer}<span className="block">{e.vom} {formatDatum(data.angebotsdatum)}</span></Block>
        </dl>
      </div>
    </section>
  )
}
