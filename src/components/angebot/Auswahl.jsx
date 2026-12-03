import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SectionTitle, TELEFON_ANZEIGE, TELEFON_LINK } from '../preisrahmen/ui.jsx'
import { formatPreis, sendePaketwahl, sortiereVarianten } from '../../lib/angebotData.js'

const FELD = 'mt-2 w-full rounded-lg border border-inv-light/20 bg-white/5 px-4 py-3 font-dm text-[0.95rem] text-inv-light outline-none transition-colors focus:border-inv-light'

/** Unverbindliche Paketwahl: Paket antippen, optional Nummer und Nachricht, absenden. */
export default function Auswahl({ data, t, paket, onPaket, onCta, onGesendet, demo = false }) {
  const w = t.wahl
  const [telefon, setTelefon] = useState('')
  const [nachricht, setNachricht] = useState('')
  const [falle, setFalle] = useState('')
  const [status, setStatus] = useState({ art: 'offen' })
  const varianten = sortiereVarianten(data.varianten)

  const absenden = async (e) => {
    e.preventDefault()
    setStatus({ art: 'sendet' })
    const r = demo ? { ok: true } : await sendePaketwahl({ id: data.id, paket, telefon, nachricht, feld_leer_lassen: falle })
    if (r.ok) {
      setStatus({ art: 'erfolg', paket })
      onGesendet(paket)
    } else {
      setStatus({ art: 'fehler', text: r.error })
    }
  }

  return (
    <section id="wahl" className="scroll-mt-24 bg-dark-bg px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionTitle dark>{w.titel}</SectionTitle>
          <p className="mt-5 font-dm text-[1rem] leading-relaxed text-inv-mid">{w.text}</p>
          <p className="mt-6 font-sora text-[1.5rem] font-extralight text-inv-light">
            <a href={TELEFON_LINK} onClick={() => onCta('telefon_wahl')} className="whitespace-nowrap underline-offset-4 hover:underline">{TELEFON_ANZEIGE}</a>
          </p>
        </div>

        <div className="lg:col-span-7" aria-live="polite">
          {status.art === 'erfolg' ? (
            <div className="rounded-2xl border border-inv-light/15 bg-white/5 p-8">
              <p className="font-sora text-[1.4rem] font-extralight text-inv-light">{w.erfolgTitel}</p>
              <p className="mt-3 font-dm text-[0.95rem] leading-relaxed text-inv-mid">{w.erfolg(status.paket, data.ansprechpartner)}</p>
            </div>
          ) : (
            <form onSubmit={absenden}>
              <fieldset>
                <legend className="sr-only">{w.legende}</legend>
                <div className="grid gap-3">
                  {varianten.map((v) => (
                    <label key={v.name} className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-lg border px-5 py-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-warm-stein ${paket === v.name ? 'border-inv-light bg-white/10' : 'border-inv-light/20 hover:border-inv-light/50'}`}>
                      <span className="flex items-center gap-3">
                        <input type="radio" name="paket" value={v.name} checked={paket === v.name} onChange={() => onPaket(v.name)} className="accent-[#e8e4df]" />
                        <span className="font-sora text-[1.05rem] font-light tracking-[0.05em] text-inv-light">{v.name}</span>
                      </span>
                      <span className="whitespace-nowrap font-dm text-[0.95rem] text-inv-mid tabular-nums">{formatPreis(v.brutto)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="mt-6 block font-dm text-[0.85rem] text-inv-mid">
                {w.telefon}
                <input type="tel" autoComplete="tel" maxLength={40} value={telefon} onChange={(e) => setTelefon(e.target.value)} className={FELD} />
              </label>
              <label className="mt-4 block font-dm text-[0.85rem] text-inv-mid">
                {w.nachricht}
                <textarea rows={4} maxLength={1000} value={nachricht} onChange={(e) => setNachricht(e.target.value)} className={FELD} />
              </label>
              <input type="text" name="feld_leer_lassen" tabIndex={-1} autoComplete="off" aria-hidden="true" value={falle} onChange={(e) => setFalle(e.target.value)} className="absolute -left-[9999px]" />
              {status.art === 'fehler' && <p role="alert" className="mt-4 font-dm text-[0.9rem] text-red-300">{status.text}</p>}
              <button type="submit" disabled={!paket || status.art === 'sendet'} className="mt-6 w-full bg-warm-bg px-8 py-4 font-dm text-[0.82rem] font-semibold uppercase tracking-wider text-warm-text transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm-stein disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto">
                {status.art === 'sendet' ? w.sendet : w.knopf(paket)}
              </button>
              <p className="mt-4 font-dm text-[0.8rem] text-inv-muted">
                {w.datenschutz} <Link to="/datenschutz" target="_blank" rel="noreferrer" className="underline underline-offset-2">{w.datenschutzLink}</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
