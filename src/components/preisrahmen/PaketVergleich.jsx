import { useState } from 'react'
import { Eyebrow, SectionTitle } from './ui.jsx'
import { PAKETE, UNTERSCHIEDE } from './paketInhalte.js'
import { formatSpanne } from '../../lib/preisrahmenData.js'

/** Kennzeichnung relativ zur Empfehlung: günstiger = sparen, teurer = aufwerten. */
function rolle(index, empfIndex) {
  if (index === empfIndex) return 'Unsere Empfehlung für dich'
  return index < empfIndex ? 'Wenn du Budget sparen willst' : 'Wenn du aufwerten willst'
}

function InfoKnopf({ thema, titel, offen, onToggle }) {
  return (
    <button
      type="button"
      onClick={() => onToggle(thema)}
      aria-expanded={offen}
      aria-controls={`info-${thema}`}
      className="ml-2 inline-flex h-5 w-5 items-center justify-center rounded-full border border-warm-stein/60 font-dm text-[0.7rem] text-warm-mittel transition-colors hover:border-warm-text hover:text-warm-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm-text"
    >
      ?<span className="sr-only"> Was bedeutet {titel}?</span>
    </button>
  )
}

/** Drei Pakete nebeneinander, Empfehlung hervorgehoben, Unterschiede mit Erklärung. */
export default function PaketVergleich({ data, onInfo }) {
  const [offen, setOffen] = useState(null)
  const empfIndex = Math.max(0, PAKETE.findIndex((p) => p.key === data.empfehlung))

  const toggle = (thema) => {
    setOffen((aktuell) => (aktuell === thema ? null : thema))
    if (offen !== thema) onInfo(thema)
  }

  return (
    <section id="pakete" className="scroll-mt-24 px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto max-w-7xl">
        <Eyebrow>Deine drei Möglichkeiten</Eyebrow>
        <SectionTitle>Das haben wir besprochen. Und das ginge auch.</SectionTitle>
        <p className="mt-5 max-w-2xl font-dm text-[1rem] leading-relaxed text-warm-mittel">
          Wir empfehlen dir das Paket, das zu unserem Gespräch passt. Die anderen beiden zeigen dir, wo du sparen oder was du ergänzen kannst. Du kannst Pakete auch kombinieren.
        </p>

        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          {PAKETE.map((p, i) => {
            const empfohlen = i === empfIndex
            const spanne = data.pakete?.[p.key]
            const karte = empfohlen
              ? 'bg-dark-bg text-inv-light ring-1 ring-dark-border lg:-my-3 lg:py-10'
              : 'bg-white/60 text-warm-text border border-warm-anthrazit/10'
            return (
              <article key={p.key} className={`flex flex-col rounded-xl p-7 ${karte}`} aria-label={`Paket ${p.name}`}>
                <p className={`mb-4 inline-flex items-center gap-2 self-start font-dm text-[0.68rem] font-medium uppercase tracking-[2px] ${empfohlen ? 'text-inv-light' : 'text-warm-mittel'}`}>
                  {empfohlen && (
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                  {rolle(i, empfIndex)}
                </p>
                <h3 className="font-sora text-[1.6rem] font-light tracking-[0.04em]">{p.name}</h3>
                <p className={`font-dm text-[0.9rem] italic ${empfohlen ? 'text-inv-muted' : 'text-warm-tagline'}`}>{p.claim}</p>
                {spanne && (
                  <p className="mt-6 font-sora text-[1.55rem] font-light tabular-nums">{formatSpanne(spanne)}</p>
                )}
                <p className={`mt-1 font-dm text-[0.78rem] ${empfohlen ? 'text-inv-muted' : 'text-warm-tagline'}`}>unverbindlich, inkl. MwSt.</p>
                <p className={`mt-5 font-dm text-[0.92rem] leading-relaxed ${empfohlen ? 'text-inv-mid' : 'text-warm-mittel'}`}>{p.text}</p>
              </article>
            )
          })}
        </div>

        <div className="mt-14 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse font-dm text-[0.92rem]">
            <caption className="sr-only">Unterschiede zwischen den Paketen</caption>
            <thead>
              <tr className="border-b border-warm-anthrazit/15 text-left">
                <th scope="col" className="py-3 pr-4 font-medium text-warm-tagline">Worin sie sich unterscheiden</th>
                {PAKETE.map((p, i) => (
                  <th key={p.key} scope="col" className={`py-3 pr-4 font-sora font-normal tracking-[0.06em] ${i === empfIndex ? 'text-warm-text' : 'text-warm-mittel'}`}>{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {UNTERSCHIEDE.map((u) => (
                <FragmentZeile key={u.thema} u={u} empfIndex={empfIndex} offen={offen === u.thema} onToggle={toggle} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

function FragmentZeile({ u, empfIndex, offen, onToggle }) {
  return (
    <>
      <tr className="border-b border-warm-anthrazit/10 align-top">
        <th scope="row" className="py-4 pr-4 text-left font-medium text-warm-text">
          {u.titel}
          <InfoKnopf thema={u.thema} titel={u.titel} offen={offen} onToggle={onToggle} />
        </th>
        {PAKETE.map((p, i) => (
          <td key={p.key} className={`py-4 pr-4 ${i === empfIndex ? 'font-medium text-warm-text' : 'text-warm-mittel'}`}>
            {u.werte[p.key] ?? '—'}
          </td>
        ))}
      </tr>
      <tr id={`info-${u.thema}`} hidden={!offen}>
        <td colSpan={4} className="bg-warm-bg-deep/60 px-4 py-4 text-[0.9rem] leading-relaxed text-warm-mittel">
          {u.info}
        </td>
      </tr>
    </>
  )
}
