import { SectionTitle, Spanne, InfoText } from './ui.jsx'
import { deltaSpanne, massstab, formatZahl } from '../../lib/preisrahmenData.js'

const PAKETE = [
  { key: 'pur', name: 'PUR' },
  { key: 'signature', name: 'SIGNATURE' },
  { key: 'masterpiece', name: 'MASTERPIECE' },
]

/** Empfehlung zuerst, dann was mehr kostet, dann was weniger kostet. */
function reihenfolge(empfKey) {
  const i = PAKETE.findIndex((p) => p.key === empfKey)
  return [PAKETE[i], ...PAKETE.slice(i + 1), ...PAKETE.slice(0, i).reverse()]
}

function Massstab({ zeilen, achse, titel }) {
  const breite = achse.bis - achse.von
  const pos = (x) => `${((x - achse.von) / breite) * 100}%`
  return (
    <figure className="rounded-2xl border border-warm-anthrazit/10 bg-white/60 p-6 md:p-8">
      <figcaption className="sr-only">{titel}</figcaption>
      <div className="space-y-4">
        {zeilen.map((z) => (
          <div key={z.key} className="grid items-center gap-2 md:grid-cols-[9rem_1fr] md:gap-6">
            <div className="flex items-baseline justify-between gap-3 md:block">
              <span className="font-sora text-[0.95rem] font-light tracking-[0.06em] text-warm-text">{z.name}</span>
              <span className="font-dm text-[0.8rem] text-warm-mittel tabular-nums md:hidden">{z.label}</span>
            </div>
            <div className="relative h-7">
              <div
                className={`absolute inset-y-0 flex items-center overflow-hidden rounded-full px-3 font-dm text-[0.78rem] tabular-nums ${
                  z.empfohlen ? 'bg-warm-anthrazit text-inv-light' : 'border border-warm-anthrazit/15 bg-warm-bg-deep text-warm-text'
                }`}
                style={{ left: pos(z.spanne.von), width: `calc(${pos(z.spanne.bis)} - ${pos(z.spanne.von)})` }}
              >
                <span className="hidden truncate md:inline">{z.label}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 md:ml-[calc(9rem+1.5rem)]" aria-hidden="true">
        <div className="relative h-5 border-t border-warm-anthrazit/20">
          {achse.striche.map((x, i) => (
            <span
              key={x}
              className={`absolute top-1.5 font-dm text-[0.7rem] text-warm-mittel tabular-nums ${i === 0 ? '' : i === achse.striche.length - 1 ? '-translate-x-full' : '-translate-x-1/2'} ${i % 2 === 1 ? 'hidden sm:inline' : ''}`}
              style={{ left: pos(x) }}
            >
              {formatZahl(x)}{i === achse.striche.length - 1 ? ' €' : ''}
            </span>
          ))}
        </div>
      </div>
    </figure>
  )
}

/** Pakete über den Unterschied: Empfehlung mit Spanne, Alternativen als „mehr“ oder „weniger“. */
export default function PaketVergleich({ data, t, onInfo }) {
  const p = t.paketteil
  const empfKey = PAKETE.some((x) => x.key === data.empfehlung) ? data.empfehlung : 'signature'
  const empfName = PAKETE.find((x) => x.key === empfKey).name
  const empfSpanne = data.pakete?.[empfKey]
  if (!empfSpanne) return null

  const zeilen = reihenfolge(empfKey)
    .filter((x) => data.pakete?.[x.key])
    .map((x) => {
      const spanne = data.pakete[x.key]
      const empfohlen = x.key === empfKey
      const delta = empfohlen ? null : deltaSpanne(empfSpanne, spanne)
      const label = empfohlen
        ? `${formatZahl(spanne.von)} bis ${formatZahl(spanne.bis)} €`
        : `rund ${formatZahl(delta.von)} bis ${formatZahl(delta.bis)} € ${delta.richtung === 'mehr' ? p.mehr : p.weniger}`
      return { ...x, spanne, empfohlen, delta, label }
    })
  const achse = massstab(zeilen.map((z) => z.spanne))
  const [titel1, titel2] = p.titel(empfName, empfKey)

  return (
    <section id="pakete" className="scroll-mt-24 bg-warm-bg-deep/50 px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto max-w-7xl">
        <SectionTitle>
          {titel1}
          <br />
          {titel2}
        </SectionTitle>
        <p className="mt-5 max-w-2xl font-dm text-[1rem] leading-relaxed text-warm-mittel">{p.text}</p>

        <div className="mt-12">
          <Massstab zeilen={zeilen} achse={achse} titel={p.massstab} />
        </div>

        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1.15fr_1fr_1fr]">
          {zeilen.map((z) => {
            const texte = t.pakete[z.key]
            const segmente = z.empfohlen ? texte.empfohlen ?? texte.alternativ : texte.alternativ
            const marke = z.empfohlen ? p.markeEmpfohlen : z.delta.richtung === 'mehr' ? p.markeMehr : p.markeWeniger
            return (
              <article
                key={z.key}
                aria-label={`Paket ${z.name}`}
                className={`rounded-2xl p-7 md:p-9 ${z.empfohlen ? 'bg-dark-bg text-inv-light' : 'border border-warm-anthrazit/10 bg-white/60 text-warm-text'}`}
              >
                <p className={`font-dm text-[0.68rem] font-medium uppercase tracking-[3px] ${z.empfohlen ? 'text-inv-muted' : 'text-warm-mittel'}`}>{marke}</p>
                <h3 className="mt-3 font-sora text-[1.4rem] font-light tracking-[0.06em]">{z.name}</h3>
                <p className="mt-4 font-sora text-[clamp(1.6rem,2.4vw,2.1rem)] font-extralight leading-[1.15] tabular-nums">
                  {z.empfohlen ? (
                    <Spanne von={z.spanne.von} bis={z.spanne.bis} />
                  ) : (
                    <>rund <Spanne von={z.delta.von} bis={z.delta.bis} suffix={` ${z.delta.richtung === 'mehr' ? p.mehr : p.weniger}`} /></>
                  )}
                </p>
                <InfoText
                  segmente={segmente}
                  infos={t.infos}
                  onInfo={onInfo}
                  dark={z.empfohlen}
                  className={`mt-5 font-dm text-[0.95rem] leading-relaxed ${z.empfohlen ? 'text-inv-mid' : 'text-warm-mittel'}`}
                />
              </article>
            )
          })}
        </div>

        <p className="mt-8 max-w-2xl font-dm text-[0.95rem] leading-relaxed text-warm-mittel">{p.kombinieren}</p>
      </div>
    </section>
  )
}
