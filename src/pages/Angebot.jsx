import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import SEO from '../components/SEO.jsx'
import Grundversprechen from '../components/preisrahmen/Grundversprechen.jsx'
import WarumSpanne from '../components/preisrahmen/WarumSpanne.jsx'
import Fragen from '../components/preisrahmen/Fragen.jsx'
import AngebotHero from '../components/angebot/AngebotHero.jsx'
import Galerie from '../components/angebot/Galerie.jsx'
import Pakete from '../components/angebot/Pakete.jsx'
import Eckdaten from '../components/angebot/Eckdaten.jsx'
import Referenzen from '../components/angebot/Referenzen.jsx'
import Auswahl from '../components/angebot/Auswahl.jsx'
import Abschluss from '../components/angebot/Abschluss.jsx'
import Zustand from '../components/angebot/Zustand.jsx'
import { angebotTexte, gegenstandVon } from '../components/angebot/texte.js'
import { besprochenes, loadAngebot } from '../lib/angebotData.js'
import { demoAngebot } from '../lib/angebotDemo.js'
import { trackEvent } from '../lib/track.js'
import { useScrollDepth } from '../hooks/useScrollDepth.js'
import { useGeheimerLink } from '../hooks/useGeheimerLink.js'

/** Inhalt eines gültigen Angebots. */
function Seite({ data, demo }) {
  const t = useMemo(
    () => angebotTexte(data.anrede, { gegenstand: gegenstandVon(data.bereiche), anzahl: data.varianten.length }),
    [data],
  )
  const [paket, setPaket] = useState(() => besprochenes(data.varianten).name)

  // An Analytics gehen nur Positionen und Anzahl, nie Name, Nummer oder Preise.
  const position = useCallback((name) => data.varianten.findIndex((v) => v.name === name) + 1, [data])
  const onCta = useCallback((ort) => trackEvent('angebot_cta_click', { ort }), [])
  const onInfo = useCallback((thema) => trackEvent('angebot_info_open', { thema }), [])
  const onShare = useCallback(() => trackEvent('angebot_share_click', {}), [])
  const onDepth = useCallback((prozent) => trackEvent('angebot_scroll', { prozent }), [])
  const onDetails = useCallback((name) => trackEvent('angebot_details_open', { paket_position: position(name) }), [position])
  const onGesendet = useCallback((name) => trackEvent('angebot_wahl_gesendet', { paket_position: position(name), besprochen: name === besprochenes(data.varianten).name }), [position, data])
  const onWahl = useCallback((name) => {
    setPaket(name)
    trackEvent('angebot_paket_click', { paket_position: position(name) })
    const ruhig = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    document.getElementById('wahl')?.scrollIntoView({ behavior: ruhig ? 'auto' : 'smooth' })
  }, [position])
  useScrollDepth(onDepth, true)

  const gemeldet = useRef(false)
  useEffect(() => {
    if (gemeldet.current) return
    gemeldet.current = true
    trackEvent('angebot_view', { pakete: data.varianten.length, anrede: t.anrede })
  }, [data, t])

  return (
    // data-clarity-mask: Sitzungsaufzeichnungen dürfen Name und Preise nicht mitschneiden.
    <div className="min-h-screen bg-warm-bg" data-clarity-mask="True">
      <AngebotHero data={data} t={t} onCta={onCta} />
      <Galerie bilder={data.bilder ?? []} t={t} />
      <Grundversprechen t={t} />
      <Pakete data={data} t={t} onInfo={onInfo} onDetails={onDetails} onWahl={onWahl} />
      <Eckdaten data={data} t={t} onCta={onCta} />
      <WarumSpanne t={{ spanne: t.festpreis }} />
      <Referenzen bereiche={data.bereiche} t={t} />
      <Auswahl data={data} t={t} paket={paket} onPaket={setPaket} onCta={onCta} onGesendet={onGesendet} demo={demo} />
      <Fragen t={t} onShare={onShare} teilenTitel="Angebot von StoneTec" />
      <Abschluss data={data} t={t} onCta={onCta} />
    </div>
  )
}

/**
 * Persönliche Angebotsseite eines Kunden: /angebot/<id>.
 * Lokal ohne PHP: /angebot/demo?demo=1 (&anrede=ihr, &anzahl=1|2) im Dev-Modus.
 */
export default function Angebot() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const isDemo = import.meta.env.DEV && searchParams.get('demo') === '1'
  const [geladen, setGeladen] = useState({ id: null, status: 'loading' })
  useGeheimerLink()

  useEffect(() => {
    if (isDemo) return undefined
    let aktiv = true
    loadAngebot(id).then((r) => { if (aktiv) setGeladen({ id, ...r }) })
    return () => { aktiv = false }
  }, [id, isDemo])

  const demoDaten = useMemo(
    () => (isDemo ? demoAngebot({ anrede: searchParams.get('anrede'), anzahl: searchParams.get('anzahl') }) : null),
    [isDemo, searchParams],
  )
  const result = isDemo ? { status: 'ok', data: demoDaten } : geladen.id === id ? geladen : { status: 'loading' }
  const seo = <SEO title="Dein Angebot" description="Dein persönliches Angebot von stonetec." noindex />

  if (result.status === 'ok') {
    return (
      <>
        {seo}
        <Seite key={result.data.id} data={result.data} demo={isDemo} />
      </>
    )
  }
  return (
    <div className="min-h-screen bg-dark-bg" data-clarity-mask="True">
      {seo}
      <Zustand art={result.status} data={result.data} />
    </div>
  )
}
