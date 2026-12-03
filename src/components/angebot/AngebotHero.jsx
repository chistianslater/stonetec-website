import { Eyebrow, TELEFON_ANZEIGE, TELEFON_LINK } from '../preisrahmen/ui.jsx'
import { BELEGE } from '../preisrahmen/texte.js'
import { heroBild } from '../preisrahmen/bilder.js'
import { besprochenes, formatPreis } from '../../lib/angebotData.js'

const BILD_JE_BEREICH = { badezimmer: 'bad-hell', wohnraum: 'wohnen', terrasse: 'terrasse' }

/** Eigene Visualisierung des besprochenen Pakets, sonst eine allgemeine, sonst ein echtes Projektfoto. */
function titelbild(data, paket, t) {
  const eigen = data.bilder?.find((b) => b.paket === paket.name) ?? data.bilder?.find((b) => !b.paket)
  if (eigen) return { src: eigen.src, alt: t.hero.visualisierung, unterzeile: t.hero.visualisierung }
  return heroBild(data.titelbild || BILD_JE_BEREICH[data.bereiche?.[0]])
}

/** Auftakt: „Dein individuelles Angebot ist fertig“, besprochenes Paket mit Preis, Weg zum Vergleich. */
export default function AngebotHero({ data, t, onCta }) {
  const paket = besprochenes(data.varianten)
  const bild = titelbild(data, paket, t)
  return (
    <section className="relative overflow-hidden bg-dark-bg pt-32 pb-12 md:pt-44 md:pb-20">
      <div className="absolute inset-0 z-0">
        <img src={bild.src} alt={bild.alt} width="1600" height="1068" fetchPriority="high" loading="eager" decoding="async" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060606]/75 via-[#060606]/80 to-[#060606]/95 md:bg-gradient-to-r md:from-[#060606]/90 md:via-[#060606]/65 md:to-[#060606]/5" />
      </div>
      <div className="relative z-10 px-6 md:px-12 lg:px-20">
        <div className="mx-auto max-w-7xl">
          <Eyebrow dark>{t.hero.eyebrow(data.projekt)}</Eyebrow>
          <h1 className="max-w-4xl font-sora text-[clamp(2.2rem,5.4vw,4.4rem)] font-extralight leading-[1.08] tracking-[-0.03em] text-inv-light text-balance">
            {t.hero.titel(data.kunde)}
          </h1>
          <div className="mt-8 border-l border-warm-stein/60 pl-5">
            <p className="font-dm text-[0.85rem] text-inv-muted">{t.hero.besprochen}: <span className="text-inv-light">{paket.name}</span></p>
            <p className="mt-1 whitespace-nowrap font-sora text-[clamp(2rem,4.6vw,3.4rem)] font-extralight leading-tight text-inv-light tabular-nums">{formatPreis(paket.brutto)}</p>
            <p className="font-dm text-[0.85rem] text-inv-muted">{t.hero.brutto}</p>
          </div>
          <div className="mt-8">
            <a href="#pakete" onClick={() => onCta('hero')} className="inline-block bg-warm-bg px-8 py-4 font-dm text-[0.82rem] font-semibold uppercase tracking-wider text-warm-text transition-colors duration-300 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm-stein">
              {t.hero.knopf}
            </a>
            <p className="mt-4 font-dm text-[0.9rem] text-inv-muted">
              {t.anrede === 'ihr' ? t.hero.zweiterWegIhr : t.hero.zweiterWeg}{' '}
              <a href={TELEFON_LINK} onClick={() => onCta('telefon_hero')} className="whitespace-nowrap font-medium text-inv-light underline-offset-4 hover:underline">{TELEFON_ANZEIGE}</a>
            </p>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-7 gap-y-2 font-dm text-[0.85rem] text-inv-mid">
            {BELEGE.map((b) => (
              <li key={b} className="flex items-center gap-2.5"><span className="h-1.5 w-1.5 rounded-full bg-warm-stein" aria-hidden="true" />{b}</li>
            ))}
          </ul>
          <p className="mt-10 md:text-right">
            <span className="inline-block rounded bg-[#060606]/70 px-2 py-1 font-dm text-[0.75rem] text-inv-mid">{bild.unterzeile}</span>
          </p>
        </div>
      </div>
    </section>
  )
}
