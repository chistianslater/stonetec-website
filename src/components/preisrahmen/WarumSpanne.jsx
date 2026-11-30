import { SectionTitle } from './ui.jsx'

/** Die Spanne als Zeichen von Sorgfalt, der Festpreis als Versprechen. */
export default function WarumSpanne({ t }) {
  const s = t.spanne
  return (
    <section className="bg-dark-bg px-6 py-20 md:px-12 md:py-28 lg:px-20">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <SectionTitle dark>{s.titel}</SectionTitle>
        </div>
        <div className="space-y-5 font-dm text-[1.02rem] leading-relaxed text-inv-mid lg:col-span-6">
          <p>{s.absatz1}</p>
          <p>{s.absatz2}</p>
        </div>
      </div>
    </section>
  )
}
