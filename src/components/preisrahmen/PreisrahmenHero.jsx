import { Eyebrow, Spanne, FestpreisKnopf, TELEFON_ANZEIGE, TELEFON_LINK } from './ui.jsx'
import { BELEGE, KNOPF, SATZ_AM_KNOPF } from './texte.js'
import { heroBild } from './bilder.js'

const PAKET_NAMEN = { pur: 'PUR', signature: 'SIGNATURE', masterpiece: 'MASTERPIECE' }

/** Auftakt: Name, Spanne der Empfehlung, Knopf mit Satz, Belege, echtes Projektfoto. */
export default function PreisrahmenHero({ data, t, onCta }) {
  const empf = data.empfehlung in PAKET_NAMEN ? data.empfehlung : 'signature'
  const spanne = data.pakete?.[empf]
  const bild = heroBild(data.bild)
  const m2 = String(data.flaeche_m2 ?? '').replace('.', ',')

  return (
    <section className="relative overflow-hidden bg-dark-bg pt-32 pb-12 md:pt-44 md:pb-20">
      <div className="absolute inset-0 z-0">
        <img
          src={bild.src}
          alt={bild.alt}
          width={bild.width}
          height={bild.height}
          fetchPriority="high"
          loading="eager"
          decoding="async"
          className="h-full w-full object-cover"
        />
        {/* Schleier nur hinter dem Text: auf dem Handy von oben nach unten, ab md von links */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#060606]/75 via-[#060606]/80 to-[#060606]/95 md:bg-gradient-to-r md:from-[#060606]/90 md:via-[#060606]/65 md:to-[#060606]/5" />
      </div>

      <div className="relative z-10 px-6 md:px-12 lg:px-20">
        <div className="mx-auto max-w-7xl">
          <Eyebrow dark>{t.hero.eyebrow(data.projekt)}</Eyebrow>
          <h1 className="max-w-6xl font-sora font-extralight tracking-[-0.03em] text-inv-light">
            <span className="block max-w-4xl text-[clamp(1.7rem,3.6vw,2.9rem)] leading-[1.15] text-balance">
              {t.hero.titel(data.kunde)}
            </span>
            {spanne && (
              <span className="mt-2 block text-[clamp(2.5rem,7vw,5.6rem)] leading-[1.02] tabular-nums">
                <Spanne von={spanne.von} bis={spanne.bis} suffix="." />
              </span>
            )}
          </h1>

          <p className="mt-6 max-w-2xl font-dm text-[1rem] leading-relaxed text-inv-mid md:text-[1.05rem]">
            {t.hero.unterzeile({ projekt: data.projekt, m2, paket: PAKET_NAMEN[empf] })}
          </p>

          <div className="mt-8">
            <FestpreisKnopf onClick={() => onCta('hero')}>{KNOPF}</FestpreisKnopf>
            <p className="mt-3 font-dm text-[0.85rem] text-inv-muted">{SATZ_AM_KNOPF}</p>
            <p className="mt-2 font-dm text-[0.9rem] text-inv-muted">
              {t.hero.zweiterWeg} {data.ansprechpartner}{' '}
              <a
                href={TELEFON_LINK}
                onClick={() => onCta('telefon_hero')}
                className="whitespace-nowrap font-medium text-inv-light underline-offset-4 hover:underline"
              >
                {TELEFON_ANZEIGE}
              </a>
            </p>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-7 gap-y-2 font-dm text-[0.85rem] text-inv-mid">
            {BELEGE.map((b) => (
              <li key={b} className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-warm-stein" aria-hidden="true" />
                {b}
              </li>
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
