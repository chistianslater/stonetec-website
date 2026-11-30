import { Eyebrow, SectionTitle } from './ui.jsx'

const PUNKTE = [
  {
    titel: 'Erst die Planung zeigt die Details',
    text: 'Nischen, Ablagen, Kanten, der Zustand des Untergrunds und die genauen Maße verändern den Aufwand. Das sehen wir erst beim Aufmaß und in der Planung.',
  },
  {
    titel: 'Ein exakter Preis wäre jetzt geraten',
    text: 'Eine Zahl auf den Euro genau würde Sicherheit nur vortäuschen. Die Spanne ist ehrlich: So viel kostet ein Projekt wie deins bei uns.',
  },
  {
    titel: 'Danach gilt ein Festpreis',
    text: 'Wie beim Autokauf: Du wählst die Ausstattung und kennst den Preis. Niemand ruft später an, weil die Montage länger gedauert hat. Bei uns gibt es keine Nachträge.',
  },
]

export default function WarumSpanne() {
  return (
    <section className="bg-dark-bg px-6 py-20 md:px-12 md:py-24 lg:px-20">
      <div className="mx-auto max-w-7xl">
        <Eyebrow dark>Warum eine Spanne?</Eyebrow>
        <SectionTitle dark>Ehrlich schätzen, dann verbindlich festlegen.</SectionTitle>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {PUNKTE.map((p, i) => (
            <li key={p.titel} className="border-t border-inv-light/15 pt-6">
              <p className="mb-3 font-dm text-[0.75rem] tabular-nums text-inv-tagline">Schritt {i + 1}</p>
              <h3 className="mb-3 font-sora text-[1.2rem] font-light text-inv-light">{p.titel}</h3>
              <p className="font-dm text-[0.95rem] leading-relaxed text-inv-muted">{p.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
