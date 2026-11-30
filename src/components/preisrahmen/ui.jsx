// Kleine, wiederverwendete Bausteine der Preisrahmen-Seite (Stil wie die Landingpages).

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
    <h2 className={`font-sora font-extralight text-[clamp(1.9rem,3.2vw,2.8rem)] ${farbe} tracking-[-0.02em] leading-[1.05] text-balance`}>
      {children}
    </h2>
  )
}

export const TELEFON_ANZEIGE = '02871 99 12 480'
export const TELEFON_LINK = 'tel:+4928719912480'
