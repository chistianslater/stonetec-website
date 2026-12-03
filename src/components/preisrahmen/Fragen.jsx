import { useState } from 'react'
import { SectionTitle } from './ui.jsx'

/** Teilen: natives Teilen-Menü, sonst Link in die Zwischenablage. */
function TeilenKnopf({ label, kopiertLabel, onShare, titel }) {
  const [kopiert, setKopiert] = useState(false)
  const teilen = async () => {
    const url = window.location.href.split('#')[0]
    onShare?.()
    if (navigator.share) {
      try {
        await navigator.share({ title: titel, url })
        return
      } catch (e) {
        if (e?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setKopiert(true)
      setTimeout(() => setKopiert(false), 2500)
    } catch {
      window.prompt('Link kopieren:', url)
    }
  }
  return (
    <button
      type="button"
      onClick={teilen}
      className="mt-4 inline-flex items-center gap-2 border border-warm-anthrazit/30 px-5 py-2.5 font-dm text-[0.78rem] font-semibold uppercase tracking-wider text-warm-text transition-colors hover:border-warm-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm-stein"
    >
      {kopiert ? kopiertLabel : label}
    </button>
  )
}

/** Kurze Antworten auf die Fragen vor der Entscheidung, mit Teilen-Knopf. */
export default function Fragen({ t, onShare, teilenTitel = 'Preisrahmen von StoneTec' }) {
  const f = t.fragen
  return (
    <section className="bg-warm-bg-deep/50 px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto max-w-4xl">
        <SectionTitle>{f.titel}</SectionTitle>
        <div className="mt-10 divide-y divide-warm-anthrazit/10 border-y border-warm-anthrazit/10">
          {f.liste.map((item) => (
            <details key={item.frage} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-dm text-[1rem] font-medium text-warm-text [&::-webkit-details-marker]:hidden">
                {item.frage}
                <svg className="h-5 w-5 shrink-0 text-warm-mittel transition-transform duration-300 group-open:rotate-45" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                </svg>
              </summary>
              <p className="max-w-3xl pt-4 font-dm text-[0.95rem] leading-relaxed text-warm-mittel">{item.antwort}</p>
              {item.teilen && <TeilenKnopf label={f.teilen} kopiertLabel={f.kopiert} onShare={onShare} titel={teilenTitel} />}
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
