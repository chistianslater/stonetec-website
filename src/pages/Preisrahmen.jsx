import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import SEO from '../components/SEO.jsx'
import FaqBlock from '../components/landing/FaqBlock.jsx'
import PreisrahmenHero from '../components/preisrahmen/PreisrahmenHero.jsx'
import Grundversprechen from '../components/preisrahmen/Grundversprechen.jsx'
import PaketVergleich from '../components/preisrahmen/PaketVergleich.jsx'
import WarumSpanne from '../components/preisrahmen/WarumSpanne.jsx'
import Detailplanung from '../components/preisrahmen/Detailplanung.jsx'
import Zustand, { Abgelaufen } from '../components/preisrahmen/Zustand.jsx'
import { FAQ } from '../components/preisrahmen/paketInhalte.js'
import { loadPreisrahmen, DEMO_PREISRAHMEN } from '../lib/preisrahmenData.js'
import { trackEvent } from '../lib/track.js'
import { useScrollDepth } from '../hooks/useScrollDepth.js'

/**
 * Persönliche Preisrahmen-Seite für einen Kunden: /preisrahmen/<id>.
 * Zeigt nur, was der Admin freigegeben hat (Brutto-Spannen der drei Pakete).
 * Lokal ohne PHP: /preisrahmen/demo?demo=1 im Dev-Modus.
 */
export default function Preisrahmen() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const isDemo = import.meta.env.DEV && searchParams.get('demo') === '1'
  const [result, setResult] = useState(() => (isDemo ? { status: 'ok', data: DEMO_PREISRAHMEN } : { status: 'loading' }))
  const viewGemeldet = useRef(false)

  useEffect(() => {
    if (isDemo) return undefined
    let aktiv = true
    loadPreisrahmen(id).then((r) => { if (aktiv) setResult(r) })
    return () => { aktiv = false }
  }, [id, isDemo])

  const data = result.data
  useEffect(() => {
    if (result.status !== 'ok' || viewGemeldet.current) return
    viewGemeldet.current = true
    trackEvent('preisrahmen_view', { empfehlung: data.empfehlung })
  }, [result.status, data])

  const onCta = useCallback((ort) => trackEvent('preisrahmen_cta_click', { ort }), [])
  const onInfo = useCallback((thema) => trackEvent('preisrahmen_info_open', { thema }), [])
  const onDepth = useCallback((prozent) => trackEvent('preisrahmen_scroll', { prozent }), [])
  useScrollDepth(onDepth, result.status === 'ok')

  const seo = <SEO title="Dein Preisrahmen" description="Dein persönlicher Preisrahmen von stonetec." noindex />

  if (result.status === 'ok') {
    return (
      <div className="min-h-screen bg-warm-bg">
        {seo}
        <PreisrahmenHero data={data} onCta={onCta} />
        <Grundversprechen data={data} />
        <PaketVergleich data={data} onInfo={onInfo} />
        <WarumSpanne />
        <Detailplanung data={data} onCta={onCta} />
        <section className="bg-white/50 px-6 py-20 md:px-12 lg:px-20">
          <div className="mx-auto max-w-4xl">
            <FaqBlock items={FAQ} />
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-warm-bg">
      {seo}
      {result.status === 'expired' ? <Abgelaufen data={result.data} /> : <Zustand art={result.status} />}
    </div>
  )
}
