import { Eyebrow, SectionTitle, TELEFON_ANZEIGE, TELEFON_LINK } from './ui.jsx'
import AnfrageWizard from '../anfrage/AnfrageWizard.jsx'
import { DETAILPLANUNG_NACHRICHT } from '../../lib/anfragePrefill.js'
import { formatDatum } from '../../lib/preisrahmenData.js'

const SCHRITTE = ['Aufmaß bei dir vor Ort', 'Detailplanung und 3D-Visualisierung', 'Festpreis-Angebot ohne Nachträge']

/** Der nächste Schritt: Detailplanung für 599 €, angerechnet bei Auftrag. */
export default function Detailplanung({ data, onCta }) {
  const prefill = { anliegen: 'detailplanung', preisrahmen: data.id, message: DETAILPLANUNG_NACHRICHT }
  return (
    <section id="detailplanung" className="scroll-mt-24 px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Eyebrow>Der nächste Schritt</Eyebrow>
          <SectionTitle>Vom Preisrahmen zum Festpreis.</SectionTitle>
          <p className="mt-5 font-dm text-[1rem] leading-relaxed text-warm-mittel">
            In der Detailplanung legen wir alles fest, was den Preis bestimmt. Danach bekommst du einen Festpreis, auf den du dich verlassen kannst.
          </p>
          <div className="mt-8 rounded-xl border border-warm-anthrazit/10 bg-white/60 p-6">
            <p className="font-sora text-[2.2rem] font-light leading-none text-warm-text tabular-nums">599 €</p>
            <p className="mt-2 font-dm text-[0.9rem] text-warm-mittel">Wird bei Auftrag voll angerechnet.</p>
            <ol className="mt-6 space-y-3 font-dm text-[0.95rem] text-warm-text">
              {SCHRITTE.map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span className="font-dm tabular-nums text-warm-tagline">{i + 1}.</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>
          <p className="mt-6 font-dm text-[0.95rem] text-warm-mittel">
            Lieber direkt sprechen?{' '}
            <a href={TELEFON_LINK} onClick={() => onCta('telefon')} className="whitespace-nowrap text-warm-text underline underline-offset-4 hover:text-warm-anthrazit">
              {TELEFON_ANZEIGE}
            </a>
            {data.ansprechpartner ? ` · ${data.ansprechpartner} ist dein Ansprechpartner.` : ''}
          </p>
          {data.gueltig_bis && (
            <p className="mt-3 font-dm text-[0.82rem] text-warm-tagline">
              Dieser Preisrahmen gilt bis {formatDatum(data.gueltig_bis)}.
            </p>
          )}
        </div>
        {/* Absenden misst das Formular selbst (generate_lead), hier kein Doppel-Tracking. */}
        <div id="anfrage" className="scroll-mt-24 lg:col-span-7">
          <AnfrageWizard prefill={prefill} />
        </div>
      </div>
    </section>
  )
}
