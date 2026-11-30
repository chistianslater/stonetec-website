import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import SEO from '../components/SEO.jsx'
import PreisrahmenHero from '../components/preisrahmen/PreisrahmenHero.jsx'
import Grundversprechen from '../components/preisrahmen/Grundversprechen.jsx'
import PaketVergleich from '../components/preisrahmen/PaketVergleich.jsx'
import WarumSpanne from '../components/preisrahmen/WarumSpanne.jsx'
import Detailplanung from '../components/preisrahmen/Detailplanung.jsx'
import Fragen from '../components/preisrahmen/Fragen.jsx'
import Abschluss from '../components/preisrahmen/Abschluss.jsx'
import Zustand, { Abgelaufen } from '../components/preisrahmen/Zustand.jsx'
import { texteFuer, anredeVon, gegenstandVon } from '../components/preisrahmen/texte.js'
import { loadPreisrahmen, demoPreisrahmen } from '../lib/preisrahmenData.js'
import { trackEvent } from '../lib/track.js'
import { useScrollDepth } from '../hooks/useScrollDepth.js'

/**
 * Persönliche Preisrahmen-Seite für einen Kunden: /preisrahmen/<id>.
 * Zeigt nur, was der Admin freigegeben hat (Brutto-Spannen der drei Pakete).
 * Lokal ohne PHP: /preisrahmen/demo?demo=1 (Paar-Form: &anrede=ihr) im Dev-Modus.
 */
export default function Preisrahmen() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const isDemo = import.meta.env.DEV && searchParams.get('demo') === '1'
  const demoAnrede = searchParams.get('anrede')
  const [result, setResult] = useState(() =>
    isDemo ? { status: 'ok', data: demoPreisrahmen(demoAnrede) } : { status: 'loading' },
  )
  const viewGemeldet = useRef(false)

  useEffect(() => {
    if (isDemo) return undefined
    let aktiv = true
    loadPreisrahmen(id).then((r) => { if (aktiv) setResult(r) })
    return () => { aktiv = false }
  }, [id, isDemo])

  const data = result.data
  const t = useMemo(
    () => texteFuer(anredeVon(data?.anrede), { gegenstand: gegenstandVon(data?.raeume) }),
    [data],
  )

  useEffect(() => {
    if (result.status !== 'ok' || viewGemeldet.current) return
    viewGemeldet.current = true
    trackEvent('preisrahmen_view', { empfehlung: data.empfehlung, anrede: anredeVon(data.anrede) })
  }, [result.status, data])

  const onCta = useCallback((ort) => trackEvent('preisrahmen_cta_click', { ort }), [])
  const onInfo = useCallback((thema) => trackEvent('preisrahmen_info_open', { thema }), [])
  const onShare = useCallback(() => trackEvent('preisrahmen_share_click', {}), [])
  const onDepth = useCallback((prozent) => trackEvent('preisrahmen_scroll', { prozent }), [])
  useScrollDepth(onDepth, result.status === 'ok')

  const seo = <SEO title="Dein Preisrahmen" description="Dein persönlicher Preisrahmen von stonetec." noindex />

  if (result.status === 'ok') {
    return (
      <div className="min-h-screen bg-warm-bg">
        {seo}
        <PreisrahmenHero data={data} t={t} onCta={onCta} />
        <Grundversprechen t={t} />
        <PaketVergleich data={data} t={t} onInfo={onInfo} />
        <WarumSpanne t={t} />
        <Detailplanung data={data} t={t} onCta={onCta} />
        <Fragen t={t} onShare={onShare} />
        <Abschluss data={data} t={t} onCta={onCta} />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark-bg">
      {seo}
      {result.status === 'expired' ? <Abgelaufen data={result.data} /> : <Zustand art={result.status} />}
    </div>
  )
}
