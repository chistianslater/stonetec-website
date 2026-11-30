import { Eyebrow } from './ui.jsx'
import { PAKETE } from './paketInhalte.js'
import { formatSpanne, formatDatum } from '../../lib/preisrahmenData.js'

/** Kopf: persönliche Ansprache und die Spanne des empfohlenen Pakets. */
export default function PreisrahmenHero({ data, onCta }) {
  const paket = PAKETE.find((p) => p.key === data.empfehlung) ?? PAKETE[1]
  const spanne = data.pakete?.[paket.key]
  return (
    <section className="relative overflow-hidden bg-black pt-44 pb-16 md:pt-48 md:pb-24">
      <div className="absolute inset-0 z-0">
        <img
          src="/images/lp/3d-badplanung-hero-1920.webp"
          alt=""
          width={1920}
          height={1314}
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060606] via-[#06060699] to-[#06060640]" />
      </div>

      <div className="relative z-10 px-6 md:px-12 lg:px-20">
        <div className="mx-auto max-w-7xl">
          <Eyebrow dark>Dein persönlicher Preisrahmen{data.projekt ? ` · ${data.projekt}` : ''}</Eyebrow>
          <h1 className="mb-8 max-w-4xl font-sora text-[clamp(2.1rem,5vw,4.25rem)] font-extralight leading-[1.1] tracking-[-0.03em] text-inv-light text-balance">
            Hallo {data.kunde}, dein Preisrahmen ist da.
          </h1>

          {spanne && (
            <div className="max-w-2xl border-l-2 border-warm-stein bg-black/40 px-5 py-5 backdrop-blur-sm md:px-7 md:py-6">
              <p className="mb-2 font-dm text-[0.68rem] font-medium uppercase tracking-[3px] text-warm-stein">
                Unsere Empfehlung: {paket.name}
              </p>
              <p className="font-sora text-[clamp(2rem,4.4vw,3.4rem)] font-light leading-none tracking-[-0.02em] text-inv-light tabular-nums">
                {formatSpanne(spanne)}
              </p>
              <p className="mt-3 font-dm text-[0.9rem] text-inv-muted">
                Unverbindlich, inkl. MwSt. · für ca. {String(data.flaeche_m2).replace('.', ',')} m² Fliesenfläche
                {data.gueltig_bis ? ` · gültig bis ${formatDatum(data.gueltig_bis)}` : ''}
              </p>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <a
              href="#detailplanung"
              onClick={() => onCta('hero')}
              className="bg-warm-bg px-8 py-4 font-dm text-[0.82rem] font-semibold uppercase tracking-wider text-warm-text transition-colors duration-300 hover:bg-white"
            >
              Festpreis anfragen
            </a>
            <a
              href="#pakete"
              className="border border-inv-muted/40 px-8 py-4 font-dm text-[0.82rem] font-semibold uppercase tracking-wider text-inv-light transition-colors duration-300 hover:border-inv-light"
            >
              Pakete vergleichen
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
