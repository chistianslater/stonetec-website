import { useEffect } from 'react'

/**
 * Meldet einmalig, wenn der Besucher 50 % bzw. 90 % der Seite gesehen hat.
 * @param {(prozent: number) => void} onDepth
 * @param {boolean} aktiv  erst messen, wenn der Inhalt steht
 */
export function useScrollDepth(onDepth, aktiv) {
  useEffect(() => {
    if (!aktiv) return undefined
    const offen = new Set([50, 90])
    let frame = 0
    const pruefen = () => {
      frame = 0
      const doc = document.documentElement
      const sichtbar = window.scrollY + window.innerHeight
      const prozent = doc.scrollHeight > 0 ? (sichtbar / doc.scrollHeight) * 100 : 0
      for (const marke of [...offen]) {
        if (prozent >= marke) {
          offen.delete(marke)
          onDepth(marke)
        }
      }
      if (offen.size === 0) window.removeEventListener('scroll', beimScrollen)
    }
    const beimScrollen = () => { if (!frame) frame = window.requestAnimationFrame(pruefen) }
    window.addEventListener('scroll', beimScrollen, { passive: true })
    return () => {
      window.removeEventListener('scroll', beimScrollen)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [onDepth, aktiv])
}
