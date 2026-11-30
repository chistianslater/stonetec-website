// Alle Kundentexte der Preisrahmen-Seite, je Anrede ausformuliert.
// Quelle: Angebots-Landingpage/preisrahmen-seite/botschaft.md (freigegeben 30.11.2026).
// Jeder Satz steht für „du“ (eine Person) und „ihr“ (Paar/Familie) vollständig da,
// damit nichts per Ersetzung grammatisch schiefgeht.
//
// Bewusst weggelassen, bis StoneTec bestätigt (danach wieder einsetzen):
// - Paket SIGNATURE: „Die meisten unserer Kunden entscheiden sich für dieses Paket.“
// - Satz am Knopf: „Wir melden uns innerhalb eines Werktags.“
// - FAQ „Wann könnt ihr anfangen?“: Angabe einer typischen Vorlaufzeit
// - je Paket ein Referenzbild (Zuordnung der Projekte fehlt noch)
// - Porträt des Ansprechpartners im Abschluss

/** @typedef {'du'|'ihr'} Anrede */

/** @param {unknown} a @returns {Anrede} */
export function anredeVon(a) {
  return a === 'ihr' ? 'ihr' : 'du'
}

/**
 * Bad, wenn ein Bad oder Gäste-WC dabei ist, sonst „Projekt“. Beide sind sächlich,
 * die Sätze bleiben also gleich gebaut.
 * @param {{label?: string}[]|undefined} raeume
 */
export function gegenstandVon(raeume) {
  const labels = (raeume ?? []).map((r) => r.label ?? '')
  return labels.some((l) => l === 'Badezimmer' || l === 'Gäste-WC') ? 'Bad' : 'Projekt'
}

export const BELEGE = ['5,0 Sterne bei Google', 'sieben Fliesenlegermeister', 'keine Subunternehmer']
export const KNOPF = 'Festpreis planen lassen'
export const SATZ_AM_KNOPF = '599 €, bei Auftrag voll angerechnet.'

/** Erklärungen hinter den Fragezeichen. */
function infos(a) {
  return {
    formate: {
      titel: 'Großformat und XXL',
      text: 'Große Fliesen bedeuten weniger Fugen und ein ruhigeres Bild. Ab etwa 120 × 260 cm tragen zwei bis drei Leute eine Platte. Das kostet Zeit, darum wird es teurer.',
    },
    vorarbeiten: {
      titel: 'Vorarbeiten',
      text: a === 'ihr'
        ? 'Untergrund, Duschestrich und kleiner Trockenbau. Übernehmt ihr sie selbst, spart ihr Budget. Wir prüfen den Untergrund trotzdem, bevor wir verlegen.'
        : 'Untergrund, Duschestrich und kleiner Trockenbau. Übernimmst du sie selbst, sparst du Budget. Wir prüfen den Untergrund trotzdem, bevor wir verlegen.',
    },
    deckenhoch: {
      titel: 'Deckenhoch',
      text: 'Bis unter die Decke gefliest wirkt der Raum größer und ist leichter zu putzen. Es braucht mehr Fläche und mehr Zeit.',
    },
    gehrung: {
      titel: 'Gehrungskante',
      text: 'Statt einer Abschlussschiene werden zwei Fliesen im 45-Grad-Winkel geschnitten und verklebt. Die Ecke sieht aus wie aus einem Stück.',
    },
    waschtisch: {
      titel: 'Waschtisch nach Maß',
      text: a === 'ihr'
        ? 'In unserer Manufaktur fertigen wir Waschtische exakt für euren Raum, passend zur Fliese. Ein Standard-Waschtisch ist ebenfalls eine gute Lösung.'
        : 'In unserer Manufaktur fertigen wir Waschtische exakt für deinen Raum, passend zur Fliese. Ein Standard-Waschtisch ist ebenfalls eine gute Lösung.',
    },
  }
}

/**
 * Beschreibung je Paket als Folge aus Text und Info-Begriffen ({info, text}).
 * SIGNATURE klingt als Empfehlung nach „besprochen“, sonst sachlich.
 */
function paketTexte(a, g) {
  const dein = a === 'ihr' ? 'Euer' : 'Dein'
  return {
    signature: {
      empfohlen: [
        `${dein} ${g} so, wie wir es im Gespräch geplant haben: `,
        { info: 'formate', text: 'große Formate' }, ', alle ',
        { info: 'vorarbeiten', text: 'Vorarbeiten' }, ' von uns, Wände und Kanten wie besprochen.',
      ],
      alternativ: [
        { info: 'formate', text: 'Große Formate' }, ', alle ',
        { info: 'vorarbeiten', text: 'Vorarbeiten' }, ' von uns, Wände und Kanten nach Plan.',
      ],
    },
    masterpiece: {
      empfohlen: null,
      alternativ: [
        { info: 'formate', text: 'XXL-Fliesen' }, ' ', { info: 'deckenhoch', text: 'bis unter die Decke' },
        ', Ecken auf ', { info: 'gehrung', text: 'Gehrung' }, ' verklebt und fast unsichtbar, ein ',
        { info: 'waschtisch', text: 'Waschtisch nach Maß' }, ' aus unserer eigenen Keramikmanufaktur.',
      ],
    },
    pur: {
      empfohlen: null,
      alternativ: [
        'Gleiches Handwerk, kleinere Formate. ', { info: 'vorarbeiten', text: 'Vorarbeiten' },
        a === 'ihr'
          ? ' wie den Duschestrich könnt ihr selbst übernehmen oder weglassen, wo sie nicht nötig sind.'
          : ' wie den Duschestrich kannst du selbst übernehmen oder weglassen, wo sie nicht nötig sind.',
      ],
    },
  }
}

/**
 * Alle Texte für eine Anrede.
 * @param {Anrede} anrede
 * @param {{gegenstand?: 'Bad'|'Projekt'}} [opt]
 */
export function texteFuer(anrede, { gegenstand = 'Bad' } = {}) {
  const a = anredeVon(anrede)
  const ihr = a === 'ihr'
  const g = gegenstand
  const fertig = g === 'Bad' ? 'ein fertiges Bad' : 'ein fertiges Projekt'

  return {
    anrede: a,
    infos: infos(a),
    pakete: paketTexte(a, g),

    hero: {
      eyebrow: (projekt) => `${ihr ? 'Euer' : 'Dein'} Preisrahmen${projekt ? ` · ${projekt}` : ''}`,
      titel: (name) => `${name}, ${ihr ? 'euer' : 'dein'} ${g === 'Bad' ? 'neues Bad' : 'Projekt'} liegt bei`,
      unterzeile: ({ projekt, m2, paket }) =>
        `Gerechnet für ${projekt ? `${projekt} mit ` : ''}rund ${m2} m² Fliesenfläche, im Paket ${paket}, so wie wir es mit ${ihr ? 'euch' : 'dir'} besprochen haben. Inklusive Mehrwertsteuer.`,
      zweiterWeg: 'Lieber kurz sprechen?',
    },

    grundversprechen: {
      titel: `In jedem Paket ${ihr ? 'bekommt ihr' : 'bekommst du'} ${fertig}.`,
      text: `${ihr ? 'Bevor ihr Pakete vergleicht' : 'Bevor du Pakete vergleichst'}, das Wichtigste: Die Qualität ist überall dieselbe. Es verlegen dieselben Meister, mit denselben Materialien, nach denselben Regeln. Die Pakete unterscheiden sich nur darin, wie weit wir gehen.`,
      liste: [
        { titel: 'Eigene Meister.', text: 'Sieben Fliesenlegermeister, alle bei uns angestellt. Keine Subunternehmer.' },
        {
          titel: 'Ein Ansprechpartner.',
          text: ihr
            ? `Von der Planung bis zur Abnahme habt ihr eine Person, die euer ${g} kennt.`
            : `Von der Planung bis zur Abnahme hast du eine Person, die dein ${g} kennt.`,
        },
        { titel: 'Dicht nach Norm.', text: 'Abdichtung nach DIN 18534 mit systemgeprüften Materialien, in jedem Paket.' },
        { titel: 'Sauber gearbeitet.', text: 'Staubschutz während der Arbeit, Ebenheitskontrolle zum Schluss.' },
        { titel: 'Alles drin.', text: 'Anfahrt, Rüstzeiten und Schutzmaterial sind im Preis enthalten.' },
        { titel: 'Ein Preis, der bleibt.', text: 'Nach der Detailplanung gilt der Festpreis bis zur Abnahme.' },
      ],
      bildAlt: 'Ein StoneTec-Meister verlegt Fliesen.',
    },

    paketteil: {
      titel: (empfName, empfKey) => {
        const zusatz = empfKey === 'pur' ? 'Größer geht auch.' : empfKey === 'masterpiece' ? 'Kleiner geht auch.' : 'Kleiner und größer geht auch.'
        return [`Wir empfehlen ${empfName}.`, zusatz]
      },
      text: ihr
        ? 'Die Pakete sind kein Wettbewerb. Sie zeigen euch, wo ihr sparen könnt und was noch möglich wäre.'
        : 'Die Pakete sind kein Wettbewerb. Sie zeigen dir, wo du sparen kannst und was noch möglich wäre.',
      markeEmpfohlen: 'So haben wir es besprochen',
      markeMehr: ihr ? 'Wenn ihr mehr wollt' : 'Wenn du mehr willst',
      markeWeniger: ihr ? 'Wenn ihr sparen wollt' : 'Wenn du sparen willst',
      mehr: 'mehr',
      weniger: 'weniger',
      kombinieren: ihr
        ? 'Ihr könnt auch kombinieren, zum Beispiel SIGNATURE mit dem Waschtisch aus MASTERPIECE. Das klären wir in der Detailplanung.'
        : 'Du kannst auch kombinieren, zum Beispiel SIGNATURE mit dem Waschtisch aus MASTERPIECE. Das klären wir in der Detailplanung.',
      massstab: 'Die drei Pakete im Vergleich, Preise inklusive Mehrwertsteuer',
    },

    spanne: {
      titel: ihr
        ? 'Eine genaue Zahl wäre heute geraten. Darum bekommt ihr eine ehrliche Spanne.'
        : 'Eine genaue Zahl wäre heute geraten. Darum bekommst du eine ehrliche Spanne.',
      absatz1: `Ob die Wände gerade sind, wie der Untergrund aussieht, wie viele Nischen ${ihr ? 'euer' : 'dein'} ${g} bekommt: Das wissen wir erst, wenn wir gemessen und geplant haben. Viele Angebote sehen am Anfang günstig aus und werden auf der Baustelle teurer. Das wollen wir nicht.`,
      absatz2: ihr
        ? `Darum gehen wir den umgekehrten Weg. Erst planen wir euer ${g} bis ins Detail, dann bekommt ihr einen Festpreis. Der gilt bis zur Abnahme, auch wenn wir länger brauchen als gedacht. So wie beim Autokauf: Ihr wählt die Ausstattung und kennt den Preis. Niemand ruft später an, weil die Montage länger gedauert hat.`
        : `Darum gehen wir den umgekehrten Weg. Erst planen wir dein ${g} bis ins Detail, dann bekommst du einen Festpreis. Der gilt bis zur Abnahme, auch wenn wir länger brauchen als gedacht. So wie beim Autokauf: Du wählst die Ausstattung und kennst den Preis. Niemand ruft später an, weil die Montage länger gedauert hat.`,
    },

    detailplanung: {
      titel: `In der Detailplanung wird aus der Spanne ${ihr ? 'euer' : 'dein'} Festpreis.`,
      schritte: [
        {
          titel: ihr ? 'Aufmaß bei euch.' : 'Aufmaß bei dir.',
          text: ihr ? 'Wir messen euren Raum und prüfen den Untergrund.' : 'Wir messen deinen Raum und prüfen den Untergrund.',
        },
        {
          titel: 'Planung in 3D.',
          text: ihr
            ? `Laura plant euer ${g} mit den Fliesen, die ihr ausgesucht habt. In unserer Ausstellung könnt ihr es mit der VR-Brille betreten.`
            : `Laura plant dein ${g} mit den Fliesen, die du ausgesucht hast. In unserer Ausstellung kannst du es mit der VR-Brille betreten.`,
        },
        {
          titel: ihr ? 'Euer Festpreis.' : 'Dein Festpreis.',
          text: ihr
            ? `Ihr bekommt den Preis für genau dieses ${g}, ohne Nachträge.`
            : `Du bekommst den Preis für genau dieses ${g}, ohne Nachträge.`,
        },
        {
          titel: ihr ? 'Eure Entscheidung.' : 'Deine Entscheidung.',
          text: ihr
            ? 'Passt alles, legen wir los. Wenn nicht, gehört die Planung trotzdem euch.'
            : 'Passt alles, legen wir los. Wenn nicht, gehört die Planung trotzdem dir.',
        },
      ],
      text: ihr
        ? 'Die Detailplanung kostet 599 €. Beauftragt ihr uns, rechnen wir den Betrag voll an. Entscheidet ihr euch anders, behaltet ihr Pläne und Visualisierung. Damit kann jeder Handwerker weiterarbeiten.'
        : 'Die Detailplanung kostet 599 €. Beauftragst du uns, rechnen wir den Betrag voll an. Entscheidest du dich anders, behältst du Pläne und Visualisierung. Damit kann jeder Handwerker weiterarbeiten.',
      // Wörtlich aus src/components/landing/KundenStimmen.jsx (echte Google-Rezension).
      stimme: {
        text: 'Top! Wir haben … unsere Traumfliese gefunden und nach anschließender 3D-Visualisierung auch direkt unser Traumbad kreiert. Immer wieder gerne!',
        name: 'Laura Pyschny',
        quelle: 'Google-Bewertung',
      },
      bildAlt: 'Eine 3D-Visualisierung eines Bades von StoneTec.',
    },

    fragen: {
      titel: 'Was andere vor der Entscheidung gefragt haben',
      liste: [
        {
          frage: 'Ist der Preisrahmen verbindlich?',
          antwort: 'Nein. Er beruht auf den Eckdaten aus unserem Gespräch. Verbindlich wird der Preis mit der Detailplanung, dann als Festpreis.',
        },
        {
          frage: ihr ? 'Können wir Pakete kombinieren?' : 'Kann ich Pakete kombinieren?',
          antwort: ihr
            ? 'Ja. Sagt uns, was euch wichtig ist, und wir stellen es in der Detailplanung zusammen.'
            : 'Ja. Sag uns, was dir wichtig ist, und wir stellen es in der Detailplanung zusammen.',
        },
        {
          frage: ihr ? 'Was, wenn wir nach der Planung nicht beauftragen?' : 'Was, wenn ich nach der Planung nicht beauftrage?',
          antwort: ihr
            ? 'Dann kostet euch die Planung 599 €, und ihr behaltet Pläne und Visualisierung.'
            : 'Dann kostet dich die Planung 599 €, und du behältst Pläne und Visualisierung.',
        },
        {
          frage: 'Wann könnt ihr anfangen?',
          antwort: 'Den Ausführungszeitraum legen wir mit dem Festpreis fest.',
        },
        {
          frage: ihr ? 'Können wir das noch mit jemandem anschauen?' : 'Kann ich das mit meinem Partner oder meiner Partnerin anschauen?',
          antwort: ihr ? 'Ja. Schickt einfach diesen Link weiter.' : 'Ja. Schick einfach diesen Link weiter.',
          teilen: true,
        },
      ],
      teilen: 'Link teilen',
      kopiert: 'Link kopiert',
    },

    abschluss: {
      titel: (datum) => `${ihr ? 'Euer' : 'Dein'} Preisrahmen gilt bis ${datum}.`,
      text: (ansprechpartner) => ihr
        ? `Fragen dazu? Ruft ${ansprechpartner} direkt an. Oder lasst euch euren Festpreis planen.`
        : `Fragen dazu? Ruf ${ansprechpartner} direkt an. Oder lass dir deinen Festpreis planen.`,
    },

    abgelaufen: {
      titel: (name) => `Hallo ${name}, ${ihr ? 'euer' : 'dein'} Preisrahmen ist abgelaufen.`,
      text: ihr
        ? 'Preise für Material und Arbeit ändern sich. Deshalb zeigen wir die Spanne nach Ablauf nicht mehr an. Meldet euch, dann aktualisieren wir sie für euch, oder startet direkt mit der Detailplanung.'
        : 'Preise für Material und Arbeit ändern sich. Deshalb zeigen wir die Spanne nach Ablauf nicht mehr an. Melde dich, dann aktualisieren wir sie für dich, oder starte direkt mit der Detailplanung.',
      knopf: 'Neu anfragen',
    },
  }
}
