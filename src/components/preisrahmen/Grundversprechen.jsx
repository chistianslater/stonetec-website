import { Eyebrow, SectionTitle } from './ui.jsx'
import { GEMEINSAM } from './paketInhalte.js'

/** Was in jedem Paket gleich ist — bevor es um Unterschiede geht. */
export default function Grundversprechen({ data }) {
  const raeume = data.raeume?.map((r) => r.label).join(', ')
  return (
    <section className="bg-white/50 px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Eyebrow>In jedem Paket</Eyebrow>
          <SectionTitle>Egal, wofür du dich entscheidest: Du bekommst einen fertigen Raum.</SectionTitle>
          <p className="mt-5 max-w-md font-dm text-[1rem] leading-relaxed text-warm-mittel">
            Die Pakete unterscheiden sich im Umfang, nicht in der Qualität. Auch das kleinste Paket ist ein vollwertiges Ergebnis in StoneTec-Qualität.
          </p>
          {raeume && (
            <dl className="mt-8 grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-warm-anthrazit/10 pt-6 font-dm text-[0.9rem]">
              <dt className="text-warm-tagline">Räume</dt>
              <dd className="text-warm-text">{raeume}</dd>
              {data.format && (<><dt className="text-warm-tagline">Format</dt><dd className="text-warm-text">{data.format}</dd></>)}
              {data.material && (<><dt className="text-warm-tagline">Material</dt><dd className="text-warm-text">{data.material}</dd></>)}
              {data.extras?.length > 0 && (<><dt className="text-warm-tagline">Extras</dt><dd className="text-warm-text">{data.extras.join(', ')}</dd></>)}
            </dl>
          )}
        </div>
        <ul className="grid gap-px overflow-hidden rounded-xl bg-warm-anthrazit/10 sm:grid-cols-2 lg:col-span-7">
          {GEMEINSAM.map((g) => (
            <li key={g.titel} className="bg-warm-bg p-6">
              <p className="mb-2 flex items-center gap-3 font-sora text-[1.05rem] font-light text-warm-text">
                <svg className="h-4 w-4 shrink-0 text-warm-mittel" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                {g.titel}
              </p>
              <p className="font-dm text-[0.9rem] leading-relaxed text-warm-mittel">{g.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
