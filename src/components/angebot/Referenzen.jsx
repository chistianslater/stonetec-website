import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { SectionTitle } from '../preisrahmen/ui.jsx'
import { loadLookbook } from '../../lib/lookbookData.js'
import { referenzBilder } from '../../lib/angebotData.js'

/** Fotos aus dem Lookbook, passend zu den Bereichen des Vorhabens. */
export default function Referenzen({ bereiche, t }) {
  const [sections, setSections] = useState([])

  useEffect(() => {
    let aktiv = true
    loadLookbook().then((s) => { if (aktiv) setSections(s) })
    return () => { aktiv = false }
  }, [])

  const bilder = referenzBilder(sections, bereiche)
  if (bilder.length === 0) return null

  return (
    <section className="bg-warm-bg-deep/50 px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle>{t.referenzen.titel}</SectionTitle>
          <Link to="/lookbook" target="_blank" rel="noreferrer" className="font-dm text-[0.9rem] text-warm-text underline underline-offset-4">{t.referenzen.alle}</Link>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          {bilder.map((b) => (
            <li key={b.id}>
              <img src={b.src} alt={b.caption || t.referenzen.alt(b.bereich)} width="600" height="750" loading="lazy" decoding="async" className="aspect-[4/5] w-full rounded-2xl object-cover" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
