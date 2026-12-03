import { useEffect } from 'react'
import { zielAusserhalb } from '../lib/consent.js'

/**
 * Hält den persönlichen Link einer Angebotsseite aus Statistik und Referrern:
 * Wer die Seite verlässt, tut das mit echtem Seitenwechsel und ohne Herkunftsangabe.
 */
export function useGeheimerLink() {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'referrer'
    meta.content = 'no-referrer'
    document.head.appendChild(meta)

    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const link = e.target.closest?.('a[href]')
      if (!link || (link.target && link.target !== '_self')) return
      const ziel = zielAusserhalb(link.getAttribute('href'), window.location.href)
      if (!ziel) return
      e.preventDefault() // React Router übernimmt dann nicht mehr
      window.location.assign(ziel)
    }
    document.addEventListener('click', onClick, true)

    return () => {
      document.removeEventListener('click', onClick, true)
      meta.remove()
    }
  }, [])
}
