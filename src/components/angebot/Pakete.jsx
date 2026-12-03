import { SectionTitle, InfoText } from '../preisrahmen/ui.jsx'
import { glossarInfos, segmenteMitInfos } from './glossar.js'
import { besprochenes, formatPreis, paketVergleich, preisUnterschied, sortiereVarianten } from '../../lib/angebotData.js'

/** Liste von Angebotszeilen; Fachbegriffe bekommen beim ersten Auftreten ein Fragezeichen. */
function Zeilen({ zeilen, genutzt, infos, onInfo, dark, zeichen = 'punkt', className = '' }) {
  const marke = zeichen === 'nicht'
    ? 'before:content-["–"] before:text-current'
    : 'before:content-[""] before:mt-[0.62em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-warm-stein'
  return (
    <ul className={`space-y-2.5 ${className}`}>
      {zeilen.map((z) => (
        <li key={z} className={`grid grid-cols-[0.9rem_1fr] items-start gap-2 ${marke}`}>
          <InfoText segmente={segmenteMitInfos(z, genutzt)} infos={infos} onInfo={onInfo} dark={dark} />
        </li>
      ))}
    </ul>
  )
}

function Karte({ v, vergleich, besprochen, data, t, infos, onInfo, onDetails, onWahl }) {
  const p = t.pakete
  const dunkel = v.besprochen
  const delta = preisUnterschied(besprochen, v)
  const marke = v.besprochen ? p.markeBesprochen : { mehr: p.markeMehr, weniger: p.markeWeniger, gleich: p.markeGleich }[delta.richtung]
  const bild = data.bilder?.find((b) => b.paket === v.name)
  const genutzt = new Set()
  const leise = dunkel ? 'text-inv-muted' : 'text-warm-mittel'
  const label = `font-dm text-[0.68rem] font-medium uppercase tracking-[2px] ${leise}`

  return (
    <article aria-label={`Paket ${v.name}`} className={`flex flex-col overflow-hidden rounded-2xl ${dunkel ? 'bg-dark-bg text-inv-light' : 'border border-warm-anthrazit/10 bg-white/60 text-warm-text'}`}>
      {bild && <img src={bild.src} alt={`${t.galerie.bild} ${v.name}`} width="600" height="400" loading="lazy" decoding="async" className="aspect-[3/2] w-full object-cover" />}
      <div className="flex flex-1 flex-col p-7 md:p-8">
        <p className={label}>{v.besprochen && <span aria-hidden="true">✓ </span>}{marke}</p>
        <h3 className="mt-3 break-words font-sora text-[1.5rem] font-light tracking-[0.06em]">{v.name}</h3>
        {v.claim && <p className={`mt-1 font-dm text-[0.9rem] ${leise}`}>{v.claim}</p>}
        <p className="mt-5 whitespace-nowrap font-sora text-[clamp(1.7rem,2.5vw,2.1rem)] font-extralight leading-tight tabular-nums">{formatPreis(v.brutto)}</p>
        <p className={`font-dm text-[0.8rem] ${leise}`}>{p.brutto}</p>
        {!v.besprochen && delta.richtung !== 'gleich' && (
          <p className="mt-2 font-dm text-[0.9rem]">{formatPreis(delta.betrag)} {delta.richtung === 'mehr' ? p.mehr : p.weniger}</p>
        )}

        {(v.titel || v.text) && (
          <div className={`mt-6 border-t pt-5 ${dunkel ? 'border-white/10' : 'border-warm-anthrazit/10'}`}>
            {v.titel && <p className="font-sora text-[1.05rem] font-light">{v.titel}</p>}
            {v.text && <InfoText segmente={segmenteMitInfos(v.text, genutzt)} infos={infos} onInfo={onInfo} dark={dunkel} className={`mt-2 font-dm text-[0.93rem] leading-relaxed ${dunkel ? 'text-inv-mid' : 'text-warm-mittel'}`} />}
          </div>
        )}

        {vergleich.unterschiede.length > 0 && (
          <div className="mt-6">
            <p className={label}>{p.unterschiede}</p>
            <Zeilen zeilen={vergleich.unterschiede} genutzt={genutzt} infos={infos} onInfo={onInfo} dark={dunkel} className="mt-3 font-dm text-[0.93rem] leading-relaxed" />
          </div>
        )}

        {vergleich.nicht.length > 0 && (
          <div className="mt-6">
            <p className={label}>{p.nicht}</p>
            <Zeilen zeilen={vergleich.nicht} genutzt={genutzt} infos={infos} onInfo={onInfo} dark={dunkel} zeichen="nicht" className={`mt-3 font-dm text-[0.9rem] leading-relaxed ${leise}`} />
          </div>
        )}

        {vergleich.weitere.length > 0 && (
          <details className="group mt-6" onToggle={(e) => { if (e.currentTarget.open) onDetails(v.name) }}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-dm text-[0.85rem] font-medium underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
              {p.weitere}<span className="text-[1.2rem] leading-none transition-transform group-open:rotate-45" aria-hidden="true">+</span>
            </summary>
            <Zeilen zeilen={vergleich.weitere} genutzt={genutzt} infos={infos} onInfo={onInfo} dark={dunkel} className={`mt-4 font-dm text-[0.88rem] leading-relaxed ${dunkel ? 'text-inv-mid' : 'text-warm-mittel'}`} />
          </details>
        )}

        <div className="mt-auto pt-8">
          <button type="button" onClick={() => onWahl(v.name)} className={`w-full px-5 py-3.5 font-dm text-[0.78rem] font-semibold uppercase tracking-wider transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm-stein ${dunkel ? 'bg-warm-bg text-warm-text hover:bg-white' : 'border border-warm-anthrazit/30 text-warm-text hover:bg-warm-text hover:text-warm-bg'}`}>
            {p.waehlen(v.name)}
          </button>
        </div>
      </div>
    </article>
  )
}

/** Pakete über den Unterschied: besprochenes zuerst, Gemeinsames einmal, Ausschlüsse sichtbar. */
export default function Pakete({ data, t, onInfo, onDetails, onWahl }) {
  const p = t.pakete
  const infos = glossarInfos(t.anrede)
  const sortiert = sortiereVarianten(data.varianten)
  const mitte = besprochenes(data.varianten)
  const vergleich = paketVergleich(data.varianten)
  const spalten = { 1: 'mx-auto max-w-2xl', 2: 'lg:grid-cols-[1.15fr_1fr]', 3: 'lg:grid-cols-[1.15fr_1fr_1fr]' }[sortiert.length]
  const genutztGemeinsam = new Set()

  return (
    <section id="pakete" className="scroll-mt-24 bg-warm-bg-deep/50 px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto max-w-7xl">
        <SectionTitle>{p.titel.map((z, i) => <span key={z} className="block">{z}{i === 0 ? ' ' : ''}</span>)}</SectionTitle>
        <p className="mt-5 max-w-2xl font-dm text-[1rem] leading-relaxed text-warm-mittel">{p.text}</p>

        {(vergleich.gemeinsam.length > 0 || vergleich.gemeinsamNicht.length > 0) && (
          <div className="mt-10 grid gap-8 rounded-2xl border border-warm-anthrazit/10 bg-white/60 p-6 md:grid-cols-2 md:p-8">
            {vergleich.gemeinsam.length > 0 && (
              <div>
                <h3 className="font-sora text-[1.05rem] font-light text-warm-text">{p.gemeinsam}</h3>
                <Zeilen zeilen={vergleich.gemeinsam} genutzt={genutztGemeinsam} infos={infos} onInfo={onInfo} className="mt-4 font-dm text-[0.93rem] leading-relaxed text-warm-mittel" />
              </div>
            )}
            {vergleich.gemeinsamNicht.length > 0 && (
              <div>
                <h3 className="font-sora text-[1.05rem] font-light text-warm-text">{p.gemeinsamNicht}</h3>
                <Zeilen zeilen={vergleich.gemeinsamNicht} genutzt={genutztGemeinsam} infos={infos} onInfo={onInfo} zeichen="nicht" className="mt-4 font-dm text-[0.93rem] leading-relaxed text-warm-mittel" />
              </div>
            )}
          </div>
        )}

        <div className={`mt-6 grid items-stretch gap-5 ${spalten}`}>
          {sortiert.map((v) => (
            <Karte key={v.name} v={v} vergleich={vergleich.je[v.name]} besprochen={mitte} data={data} t={t} infos={infos} onInfo={onInfo} onDetails={onDetails} onWahl={onWahl} />
          ))}
        </div>
        {sortiert.length > 1 && <p className="mt-8 max-w-2xl font-dm text-[0.95rem] leading-relaxed text-warm-mittel">{p.kombinieren}</p>}
      </div>
    </section>
  )
}
