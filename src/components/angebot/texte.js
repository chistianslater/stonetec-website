// Alle Kundentexte der Angebotsseite, je Anrede ausformuliert (wie auf der
// Preisrahmen-Seite). ENTWURF — vor dem Livegang mit StoneTec abstimmen.
//
// Bewusst NICHT behauptet, bis StoneTec es bestätigt:
// - „In jedem Paket ein fertiges Bad ohne Eigenleistung“: In den echten Angeboten
//   sind Putz-, Estrich- und Trockenbauarbeiten teils in KEINEM Paket enthalten.
//   Was fehlt, zeigt die Seite je Angebot unter „Nicht enthalten“.
import { texteFuer, anredeVon } from '../preisrahmen/texte.js'

export { anredeVon }

/** Bad, wenn das Angebot ein Bad betrifft, sonst „Projekt“ (beide sächlich). */
export const gegenstandVon = (bereiche) => ((bereiche ?? []).includes('badezimmer') ? 'Bad' : 'Projekt')

/**
 * @param {'du'|'ihr'} anrede
 * @param {{gegenstand?: 'Bad'|'Projekt', anzahl?: number}} [opt]
 */
export function angebotTexte(anrede, { gegenstand = 'Bad', anzahl = 3 } = {}) {
  const a = anredeVon(anrede)
  const ihr = a === 'ihr'
  const g = gegenstand
  const mehrere = anzahl > 1
  const basis = texteFuer(a, { gegenstand: g })
  const [meister, partner, , sauber, alles] = basis.grundversprechen.liste

  return {
    anrede: a,

    hero: {
      eyebrow: (projekt) => `${ihr ? 'Euer' : 'Dein'} Angebot${projekt ? ` · ${projekt}` : ''}`,
      titel: (name) => `${name}, ${ihr ? 'euer' : 'dein'} individuelles Angebot ist fertig.`,
      besprochen: mehrere ? 'So haben wir es besprochen' : ihr ? 'Euer Paket' : 'Dein Paket',
      brutto: 'inklusive Mehrwertsteuer',
      knopf: mehrere ? 'Pakete vergleichen' : 'Das steckt drin',
      zweiterWeg: 'Fragen? Ruf an:',
      zweiterWegIhr: 'Fragen? Ruft an:',
      visualisierung: ihr ? 'Visualisierung zu eurem Projekt' : 'Visualisierung zu deinem Projekt',
    },

    galerie: {
      titel: ihr ? `So kann euer ${g} aussehen.` : `So kann dein ${g} aussehen.`,
      text: 'Visualisierungen zur Orientierung. Verbindlich ist, was im Angebot steht.',
      bild: 'Visualisierung',
    },

    grundversprechen: {
      titel: mehrere ? 'In jedem Paket dieselbe Meisterqualität.' : 'Das bringen wir immer mit.',
      text: mehrere
        ? `${ihr ? 'Bevor ihr Pakete vergleicht' : 'Bevor du Pakete vergleichst'}, das Wichtigste: Es arbeiten dieselben Meister nach denselben Regeln. Die Pakete unterscheiden sich darin, wie weit wir gehen.`
        : `${ihr ? 'Bevor es um Details geht' : 'Bevor es um Details geht'}, das Wichtigste: So arbeiten wir auf jeder Baustelle.`,
      liste: [
        meister,
        partner,
        { titel: 'Dicht nach Norm.', text: 'Wo abgedichtet werden muss, tun wir das nach DIN 18534 mit systemgeprüften Materialien.' },
        sauber,
        alles,
        { titel: 'Ein Preis, der bleibt.', text: 'Für den beschriebenen Umfang gilt der Pauschalpreis, auch wenn wir länger brauchen als gedacht.' },
      ],
      bildAlt: basis.grundversprechen.bildAlt,
    },

    pakete: {
      titel: !mehrere
        ? [ihr ? 'Euer Paket im Detail.' : 'Dein Paket im Detail.']
        : [
            ihr ? 'Eure Auswahl.' : 'Deine Auswahl.',
            'Keine ist falsch.',
          ],
      text: !mehrere
        ? 'Alles, was zu diesem Preis gehört, steht hier.'
        : ihr
          ? 'Ein Paket haben wir mit euch besprochen. Die anderen zeigen, wo ihr sparen könnt und was noch möglich wäre.'
          : 'Ein Paket haben wir mit dir besprochen. Die anderen zeigen, wo du sparen kannst und was noch möglich wäre.',
      markeBesprochen: mehrere ? 'Das haben wir besprochen' : ihr ? 'Euer Paket' : 'Dein Paket',
      markeMehr: ihr ? 'Wenn ihr mehr wollt' : 'Wenn du mehr willst',
      markeWeniger: ihr ? 'Wenn ihr sparen wollt' : 'Wenn du sparen willst',
      markeGleich: 'Gleicher Preis, anderer Schwerpunkt',
      brutto: 'inkl. MwSt.',
      mehr: 'mehr als das besprochene Paket',
      weniger: 'weniger als das besprochene Paket',
      unterschiede: mehrere ? 'Das zeichnet dieses Paket aus' : 'Deine Vorteile',
      nicht: 'Nicht enthalten',
      weitere: 'Alle weiteren Leistungen laut Angebot',
      gemeinsam: 'Laut Angebot in jedem Paket',
      gemeinsamNicht: 'In keinem Paket enthalten',
      waehlen: (name) => (mehrere ? `${name} wählen` : 'Rückmeldung geben'),
      kombinieren: ihr
        ? 'Ihr könnt Leistungen aus den Paketen kombinieren. Sagt uns, was euch wichtig ist.'
        : 'Du kannst Leistungen aus den Paketen kombinieren. Sag uns, was dir wichtig ist.',
    },

    eckdaten: {
      titel: ihr ? 'Eure Eckdaten' : 'Deine Eckdaten',
      fliesen: ihr ? 'Eure Fliesen' : 'Deine Fliesen',
      zeitraum: 'Ausführungszeitraum',
      partner: ihr ? 'Euer Ansprechpartner' : 'Dein Ansprechpartner',
      angebot: 'Angebot',
      vom: 'vom',
    },

    festpreis: {
      titel: 'Der Preis steht, bevor wir anfangen.',
      absatz1: ihr
        ? 'So wie beim Autokauf: Ihr wählt die Ausstattung und kennt den Preis. Niemand ruft später an, weil die Montage länger gedauert hat.'
        : 'So wie beim Autokauf: Du wählst die Ausstattung und kennst den Preis. Niemand ruft später an, weil die Montage länger gedauert hat.',
      absatz2: ihr
        ? 'Was im Preis steckt, steht oben beim jeweiligen Paket und verbindlich in eurem schriftlichen Angebot. Wünscht ihr euch etwas zusätzlich, sprechen wir vorher darüber.'
        : 'Was im Preis steckt, steht oben beim jeweiligen Paket und verbindlich in deinem schriftlichen Angebot. Wünschst du dir etwas zusätzlich, sprechen wir vorher darüber.',
    },

    referenzen: {
      titel: 'Aus unserer Arbeit.',
      alle: 'Zum Lookbook',
      alt: (bereich) => `StoneTec-Projekt: ${bereich}`,
    },

    wahl: {
      titel: !mehrere
        ? (ihr ? 'Passt das für euch?' : 'Passt das für dich?')
        : ihr ? 'Welches Paket passt zu euch?' : 'Welches Paket passt zu dir?',
      text: ihr
        ? 'Sagt uns, wofür ihr euch entscheidet oder was noch offen ist. Das ist noch kein Auftrag: Wir melden uns, klären eure Fragen und bestätigen alles schriftlich.'
        : 'Sag uns, wofür du dich entscheidest oder was noch offen ist. Das ist noch kein Auftrag: Wir melden uns, klären deine Fragen und bestätigen alles schriftlich.',
      legende: 'Paket',
      telefon: 'Telefonnummer für den Rückruf (freiwillig)',
      nachricht: ihr ? 'Eure Fragen oder Wünsche (freiwillig)' : 'Deine Fragen oder Wünsche (freiwillig)',
      knopf: (name) => (mehrere ? `${name} unverbindlich anfragen` : 'Unverbindlich zurückmelden'),
      sendet: 'Wird gesendet …',
      datenschutz: ihr
        ? 'Wir nutzen eure Angaben nur, um dieses Angebot zu besprechen.'
        : 'Wir nutzen deine Angaben nur, um dieses Angebot zu besprechen.',
      datenschutzLink: 'Datenschutz',
      erfolgTitel: ihr ? 'Danke, eure Wahl ist bei uns.' : 'Danke, deine Wahl ist bei uns.',
      erfolg: (name, partnerName) => ihr
        ? `${partnerName} meldet sich bei euch zu ${name}. Beauftragt ist damit noch nichts.`
        : `${partnerName} meldet sich bei dir zu ${name}. Beauftragt ist damit noch nichts.`,
    },

    fragen: {
      titel: 'Gut zu wissen, bevor die Entscheidung fällt',
      liste: [
        {
          frage: ihr ? 'Beauftragen wir etwas, wenn wir ein Paket anfragen?' : 'Beauftrage ich etwas, wenn ich ein Paket anfrage?',
          antwort: ihr
            ? 'Nein. Wir erfahren nur, wofür ihr euch interessiert. Ein Auftrag entsteht erst mit eurer schriftlichen Bestätigung.'
            : 'Nein. Wir erfahren nur, wofür du dich interessierst. Ein Auftrag entsteht erst mit deiner schriftlichen Bestätigung.',
        },
        ...(mehrere
          ? [{
              frage: ihr ? 'Können wir Pakete kombinieren?' : 'Kann ich Pakete kombinieren?',
              antwort: ihr
                ? 'Ja. Schreibt uns, was ihr aus welchem Paket haben möchtet. Wir passen das Angebot an.'
                : 'Ja. Schreib uns, was du aus welchem Paket haben möchtest. Wir passen das Angebot an.',
            }]
          : []),
        {
          frage: 'Wo stehen Zahlungsplan und Bedingungen?',
          antwort: ihr
            ? 'In eurem schriftlichen Angebot (PDF). Dort findet ihr auch die Voraussetzungen und die Widerrufsbelehrung.'
            : 'In deinem schriftlichen Angebot (PDF). Dort findest du auch die Voraussetzungen und die Widerrufsbelehrung.',
        },
        {
          frage: ihr ? 'Können wir das noch mit jemandem anschauen?' : 'Kann ich das mit meinem Partner oder meiner Partnerin anschauen?',
          antwort: ihr
            ? 'Ja. Schickt diesen Link weiter. Wer ihn hat, sieht das Angebot.'
            : 'Ja. Schick diesen Link weiter. Wer ihn hat, sieht das Angebot.',
          teilen: true,
        },
      ],
      teilen: basis.fragen.teilen,
      kopiert: basis.fragen.kopiert,
    },

    abschluss: {
      titel: (datum) => `${ihr ? 'Euer' : 'Dein'} Angebot gilt bis ${datum}.`,
      text: (name) => ihr ? `Fragen dazu? Ruft ${name} direkt an.` : `Fragen dazu? Ruf ${name} direkt an.`,
      verbindlich: (nummer) => `Verbindlich ist ${ihr ? 'euer' : 'dein'} schriftliches Angebot ${nummer}. Diese Seite hilft beim Vergleichen.`,
      knopf: 'Rückmeldung geben',
    },

    abgelaufen: {
      titel: (name) => `Hallo ${name}, ${ihr ? 'euer' : 'dein'} Angebot ist abgelaufen.`,
      text: ihr
        ? 'Preise für Material und Arbeit ändern sich, deshalb zeigen wir sie nicht mehr an. Ruft uns an, dann aktualisieren wir das Angebot für euch.'
        : 'Preise für Material und Arbeit ändern sich, deshalb zeigen wir sie nicht mehr an. Ruf uns an, dann aktualisieren wir das Angebot für dich.',
    },
  }
}
