import { SectionTitle, TELEFON_ANZEIGE, TELEFON_LINK } from './ui.jsx'
import { KNOPF, SATZ_AM_KNOPF } from './texte.js'
import { BILD_VISUALISIERUNG } from './bilder.js'
import AnfrageWizard from '../anfrage/AnfrageWizard.jsx'
import { DETAILPLANUNG_NACHRICHT } from '../../lib/anfragePrefill.js'

/** Der nächste Schritt: Ablauf, Risiko umgedreht, Kundenstimme, Anfrageformular. */
export default function Detailplanung({ data, t, onCta }) {
  const d = t.detailplanung
  const prefill = { anliegen: 'detailplanung', preisrahmen: data.id, message: DETAILPLANUNG_NACHRICHT }
  return (
    <section id="detailplanung" className="scroll-mt-24 px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto max-w-7xl">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionTitle>{d.titel}</SectionTitle>
            <ol className="mt-10 space-y-6">
              {d.schritte.map((s, i) => (
                <li key={s.titel} className="grid grid-cols-[2.5rem_1fr] gap-4 border-t border-warm-anthrazit/15 pt-4">
                  <span className="font-sora text-[1.4rem] font-extralight leading-none text-warm-stein tabular-nums">{i + 1}</span>
                  <div>
                    <p className="font-sora text-[1.05rem] font-light text-warm-text">{s.titel}</p>
                    <p className="mt-1 font-dm text-[0.95rem] leading-relaxed text-warm-mittel">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-8 max-w-xl font-dm text-[1rem] leading-relaxed text-warm-text">{d.text}</p>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <img
              src={BILD_VISUALISIERUNG.src}
              alt={d.bildAlt}
              width={BILD_VISUALISIERUNG.width}
              height={BILD_VISUALISIERUNG.height}
              loading="lazy"
              decoding="async"
              className="w-full rounded-2xl object-cover"
            />
            <blockquote className="rounded-2xl border border-warm-anthrazit/10 bg-white/60 p-6 md:p-8">
              <p className="font-sora text-[1.15rem] font-extralight leading-relaxed text-warm-text">„{d.stimme.text}“</p>
              <footer className="mt-4 font-dm text-[0.85rem] text-warm-mittel">
                {d.stimme.name}, {d.stimme.quelle} <span aria-hidden="true">·</span> 5,0 Sterne
              </footer>
            </blockquote>
          </div>
        </div>

        <div id="anfrage" className="mt-16 grid scroll-mt-24 items-start gap-10 border-t border-warm-anthrazit/15 pt-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="font-sora text-[clamp(1.6rem,2.6vw,2.2rem)] font-extralight leading-tight text-warm-text">{KNOPF}</p>
            <p className="mt-3 font-dm text-[0.95rem] text-warm-mittel">{SATZ_AM_KNOPF}</p>
            <p className="mt-6 font-dm text-[0.95rem] text-warm-mittel">
              {t.hero.zweiterWeg} {data.ansprechpartner}{' '}
              <a href={TELEFON_LINK} onClick={() => onCta('telefon_formular')} className="whitespace-nowrap font-medium text-warm-text underline underline-offset-4 hover:text-warm-anthrazit">
                {TELEFON_ANZEIGE}
              </a>
            </p>
          </div>
          {/* Absenden misst das Formular selbst (generate_lead), hier kein Doppel-Tracking. */}
          <div className="lg:col-span-8">
            <AnfrageWizard prefill={prefill} />
          </div>
        </div>
      </div>
    </section>
  )
}
