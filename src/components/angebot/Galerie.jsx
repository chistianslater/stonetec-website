import { useEffect, useState } from 'react'
import { SectionTitle } from '../preisrahmen/ui.jsx'

const WECHSEL_MS = 6000

/** Visualisierungen im Wechsel; sobald der Besucher selbst wählt, bleibt das Bild stehen. */
export default function Galerie({ bilder, t }) {
  const [aktiv, setAktiv] = useState(0)
  const [selbst, setSelbst] = useState(false)

  useEffect(() => {
    if (selbst || bilder.length < 2) return undefined
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const timer = setInterval(() => setAktiv((i) => (i + 1) % bilder.length), WECHSEL_MS)
    return () => clearInterval(timer)
  }, [selbst, bilder.length])

  if (bilder.length === 0) return null
  const index = aktiv % bilder.length
  const name = (b, i) => `${t.galerie.bild} ${i + 1}${b.paket ? ` · ${b.paket}` : ''}`
  const waehle = (i) => { setSelbst(true); setAktiv(i) }

  return (
    <section className="bg-dark-bg px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto max-w-7xl">
        <SectionTitle dark>{t.galerie.titel}</SectionTitle>
        <p className="mt-4 max-w-2xl font-dm text-[0.95rem] text-inv-muted">{t.galerie.text}</p>
        <figure className="mt-10">
          <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-white/5">
            {bilder.map((b, i) => (
              <img
                key={b.src}
                src={b.src}
                alt={i === index ? name(b, i) : ''}
                aria-hidden={i !== index}
                loading="lazy"
                decoding="async"
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${i === index ? 'opacity-100' : 'opacity-0'}`}
              />
            ))}
          </div>
          <figcaption className="mt-3 font-dm text-[0.85rem] text-inv-muted">{name(bilder[index], index)}</figcaption>
        </figure>
        {bilder.length > 1 && (
          <ul className="mt-4 flex gap-3 overflow-x-auto pb-2">
            {bilder.map((b, i) => (
              <li key={b.src} className="shrink-0">
                <button
                  type="button"
                  onClick={() => waehle(i)}
                  aria-label={name(b, i)}
                  aria-pressed={i === index}
                  className={`block overflow-hidden rounded-lg border-2 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm-stein ${i === index ? 'border-inv-light' : 'border-transparent opacity-55 hover:opacity-100'}`}
                >
                  <img src={b.src} alt="" width="112" height="75" loading="lazy" className="h-[4.7rem] w-28 object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
