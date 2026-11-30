// Kleine, wiederverwendete Bausteine der Preisrahmen-Seite (Stil wie die Landingpages).
import { useId, useState } from 'react'
import { formatZahl } from '../../lib/preisrahmenData.js'

export function Eyebrow({ children, dark = false }) {
  const farbe = dark ? 'text-inv-muted' : 'text-warm-mittel'
  return (
    <p className={`font-dm text-[0.68rem] font-medium tracking-[3px] uppercase ${farbe} mb-4`}>
      {children}
    </p>
  )
}

export function SectionTitle({ children, dark = false }) {
  const farbe = dark ? 'text-inv-light' : 'text-warm-text'
  return (
    <h2 className={`font-sora font-extralight text-[clamp(1.9rem,3.2vw,2.8rem)] ${farbe} tracking-[-0.02em] leading-[1.08] text-balance`}>
      {children}
    </h2>
  )
}

/** „23.000 bis 31.000 €“ – Zahl und Währung brechen nie auseinander. */
export function Spanne({ von, bis, suffix = '' }) {
  return (
    <>
      <span className="whitespace-nowrap">{formatZahl(von)}</span> bis{' '}
      <span className="whitespace-nowrap">{formatZahl(bis)}&nbsp;€{suffix}</span>
    </>
  )
}

/**
 * Fließtext mit Info-Begriffen: Segmente sind Strings oder {info, text}.
 * Ein Klick auf das Fragezeichen klappt die Erklärung unter dem Absatz auf.
 */
export function InfoText({ segmente, infos, onInfo, dark = false, className = '' }) {
  const [offen, setOffen] = useState(null)
  const basisId = useId()
  const toggle = (thema) => {
    setOffen((akt) => (akt === thema ? null : thema))
    if (offen !== thema) onInfo?.(thema)
  }
  const knopf = dark
    ? 'border-inv-muted/60 text-inv-muted hover:border-inv-light hover:text-inv-light'
    : 'border-warm-stein/70 text-warm-mittel hover:border-warm-text hover:text-warm-text'
  const box = dark ? 'bg-white/5 text-inv-mid' : 'bg-warm-bg-deep/70 text-warm-mittel'
  return (
    <div className={className}>
      <p>
        {segmente.map((s, i) => {
          if (typeof s === 'string') return <span key={i}>{s}</span>
          const id = `${basisId}-${s.info}`
          return (
            <span key={i} className="whitespace-nowrap">
              <span className="underline decoration-dotted underline-offset-4">{s.text}</span>
              <button
                type="button"
                onClick={() => toggle(s.info)}
                aria-expanded={offen === s.info}
                aria-controls={id}
                className={`ml-1 inline-flex h-[1.1rem] w-[1.1rem] -translate-y-px items-center justify-center rounded-full border font-dm text-[0.65rem] leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm-stein ${knopf}`}
              >
                ?<span className="sr-only"> Was bedeutet {infos[s.info]?.titel}?</span>
              </button>
            </span>
          )
        })}
      </p>
      {segmente.filter((s) => typeof s !== 'string').map((s) => (
        <div
          key={s.info}
          id={`${basisId}-${s.info}`}
          hidden={offen !== s.info}
          className={`mt-4 rounded-lg px-4 py-3 font-dm text-[0.88rem] leading-relaxed ${box}`}
        >
          <strong className="font-medium">{infos[s.info]?.titel}.</strong> {infos[s.info]?.text}
        </div>
      ))}
    </div>
  )
}

export const TELEFON_ANZEIGE = '02871 99 12 480'
export const TELEFON_LINK = 'tel:+4928719912480'

/** Heller Knopf der Landingpages, scrollt zum Anfrageformular. */
export function FestpreisKnopf({ children, onClick, hell = true }) {
  const stil = hell
    ? 'bg-warm-bg text-warm-text hover:bg-white'
    : 'bg-warm-text text-warm-bg hover:bg-warm-anthrazit'
  return (
    <a
      href="#anfrage"
      onClick={onClick}
      className={`inline-block px-8 py-4 font-dm text-[0.82rem] font-semibold uppercase tracking-wider transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm-stein ${stil}`}
    >
      {children}
    </a>
  )
}
