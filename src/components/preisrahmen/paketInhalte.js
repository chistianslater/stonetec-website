// Zentrale Inhalte der Preisrahmen-Seite: was jedes Paket gemeinsam hat und worin
// sich PUR, SIGNATURE und MASTERPIECE unterscheiden.
//
// VON STONETEC ZU BESTÄTIGEN: Die Abstufungen stammen aus der Besprechung vom
// 30.11.2026 (Tim/Laura) und den aktuellen Hero-Angeboten. Der genaue Leistungsumfang
// je Paket muss StoneTec fachlich festlegen, bevor die Seite an Kunden geht.

export const PAKETE = [
  {
    key: 'pur',
    name: 'PUR',
    claim: 'klar. präzise. basic.',
    text: 'Die präzise definierte Basis: ein fertiger Raum in voller StoneTec-Qualität, konzentriert auf das Wesentliche.',
  },
  {
    key: 'signature',
    name: 'SIGNATURE',
    claim: 'dein Raum, wie wir ihn besprochen haben.',
    text: 'Formate und Flächen so, wie wir sie im Gespräch geplant haben, mit allen Vorarbeiten aus einer Hand.',
  },
  {
    key: 'masterpiece',
    name: 'MASTERPIECE',
    claim: 'ohne Kompromisse.',
    text: 'Unsere höchste Ausbaustufe: große Formate, unsichtbare Kanten und Einzelstücke aus der eigenen Manufaktur.',
  },
]

/** Gilt für jedes Paket — das Grundversprechen. */
export const GEMEINSAM = [
  { titel: 'Fix und fertig', text: 'Du bekommst in jedem Paket einen fertigen Raum. Du musst nichts selbst machen.' },
  { titel: 'Ein Meister, ein Ansprechpartner', text: 'Von der Planung bis zur Abnahme spricht ein Fliesenlegermeister mit dir.' },
  { titel: 'Null Subunternehmer', text: 'Bei uns arbeiten nur eigene Hände, sieben Meister im Betrieb.' },
  { titel: 'Abdichtung nach DIN 18534', text: 'Systemgeprüfte Abdichtung, Verlege- und Fugenmaterialien, auch im kleinsten Paket.' },
  { titel: 'Festpreis ohne Nachträge', text: 'Nach der Detailplanung steht der Preis. Was vereinbart ist, kostet genau das.' },
  { titel: 'Sauber übergeben', text: 'Staub- und Oberflächenschutz während der Arbeit, zum Schluss Ebenheits- und Oberflächenkontrolle.' },
]

/**
 * Unterschiede je Paket. `info` erklärt den Begriff (Info-Knopf auf der Seite).
 * Werte je Paket: Kurztext oder null (= nicht enthalten).
 */
export const UNTERSCHIEDE = [
  {
    thema: 'fliesenformat',
    titel: 'Fliesenformat',
    info: 'Größere Fliesen bedeuten weniger Fugen und ein ruhigeres Bild. Ab etwa 120 × 260 cm tragen zwei bis drei Leute eine Platte, das kostet mehr Zeit.',
    werte: { pur: 'bis 60 × 60 cm', signature: 'Großformat, z. B. 60 × 120 cm', masterpiece: 'XXL, ab 120 × 260 cm' },
  },
  {
    thema: 'vorarbeiten',
    titel: 'Vorarbeiten',
    info: 'Untergrund, Duschestrich und kleiner Trockenbau. Bei PUR kannst du diese Arbeiten selbst übernehmen oder von anderen erledigen lassen und so Budget sparen.',
    werte: { pur: 'auf Wunsch als Eigenleistung', signature: 'inklusive', masterpiece: 'inklusive' },
  },
  {
    thema: 'wandflaechen',
    titel: 'Wandflächen',
    info: 'Ob die Wände halbhoch oder bis unter die Decke gefliest werden. Deckenhoch wirkt großzügiger und ist pflegeleichter, braucht aber mehr Fläche und Zeit.',
    werte: { pur: 'wo nötig, z. B. halbhoch', signature: 'wie besprochen', masterpiece: 'deckenhoch' },
  },
  {
    thema: 'kanten',
    titel: 'Kanten',
    info: 'An Ecken schließt entweder eine Abschlussschiene die Fliese ab, oder zwei Fliesen werden auf Gehrung geschnitten und verklebt. Die Gehrungskante ist fast unsichtbar, aber aufwendig.',
    werte: { pur: 'Abschlussschiene', signature: 'Schiene oder Gehrung', masterpiece: 'verklebte Gehrungskante' },
  },
  {
    thema: 'waschtisch',
    titel: 'Waschtisch',
    info: 'Ein Standard-Waschtisch ist solide und gut. In der eigenen Keramikmanufaktur fertigen wir Waschtische exakt nach Maß, passend zur Fliese.',
    werte: { pur: 'Standard', signature: 'Standard', masterpiece: 'Keramik-Waschtisch nach Maß' },
  },
]

export const FAQ = [
  {
    frage: 'Ist dieser Preisrahmen verbindlich?',
    antwort: 'Nein. Er beruht auf den Eckdaten aus unserem Gespräch und zeigt dir, wo dein Projekt ungefähr liegt. Verbindlich wird der Preis mit der Detailplanung: Dann bekommst du einen Festpreis.',
  },
  {
    frage: 'Was passiert in der Detailplanung?',
    antwort: 'Wir messen vor Ort auf, planen deinen Raum im Detail und visualisieren ihn in 3D. Daraus entsteht ein Festpreis-Angebot. Die Detailplanung kostet 599 € und wird bei Auftrag voll angerechnet.',
  },
  {
    frage: 'Kann ich Pakete kombinieren?',
    antwort: 'Ja. Du kannst zum Beispiel SIGNATURE nehmen und nur die Kanten aus MASTERPIECE ergänzen. Das klären wir in der Detailplanung.',
  },
  {
    frage: 'Was habe ich von der Planung, wenn ich am Ende nicht beauftrage?',
    antwort: 'Die fertige Planung gehört dir. Sie ist eine saubere Grundlage für alle weiteren Gewerke, auch wenn du dich anders entscheidest.',
  },
]
