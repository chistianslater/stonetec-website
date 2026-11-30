import { SectionTitle } from './ui.jsx'
import { BILD_VERLEGUNG } from './bilder.js'

/** Das Gemeinsame zuerst: In jedem Paket ein fertiges Bad, gleiche Meister, gleiche Regeln. */
export default function Grundversprechen({ t }) {
  const g = t.grundversprechen
  return (
    <section className="px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto grid max-w-7xl items-start gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SectionTitle>{g.titel}</SectionTitle>
          <p className="mt-5 max-w-2xl font-dm text-[1rem] leading-relaxed text-warm-mittel">{g.text}</p>
          <ul className="mt-10 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {g.liste.map((p) => (
              <li key={p.titel} className="border-t border-warm-anthrazit/15 pt-4">
                <p className="font-sora text-[1.05rem] font-light text-warm-text">{p.titel}</p>
                <p className="mt-1 font-dm text-[0.95rem] leading-relaxed text-warm-mittel">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
        <figure className="lg:col-span-5">
          <img
            src={BILD_VERLEGUNG.src}
            alt={g.bildAlt}
            width={BILD_VERLEGUNG.width}
            height={BILD_VERLEGUNG.height}
            loading="lazy"
            decoding="async"
            className="aspect-square w-full rounded-2xl object-cover"
          />
        </figure>
      </div>
    </section>
  )
}
