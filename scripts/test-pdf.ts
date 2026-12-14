/**
 * Erzeugt für jedes Bauteil alle drei PDF-Dokumente zur Sichtprüfung,
 * dazu eine Wand in vier Abschnitten samt Gesamt-Stückliste.
 * Aufruf: npx tsx scripts/test-pdf.ts
 * Ergebnis: /tmp/pdf/<bauteil>-{Bauplan,Biegeliste,Stueckliste}.pdf
 */
import { mkdirSync, writeFileSync } from "fs";
import { MATTEN_STOSS_STANDARD } from "../lib/normdaten";
import { berechneBewehrung } from "../lib/bewehrung";
import { BERECHNUNGS_VERSION } from "../lib/version";
import { erzeugeBauplan } from "../lib/pdf/bauplan";
import { erzeugeBiegeliste } from "../lib/pdf/biegeliste";
import { erzeugeStueckliste } from "../lib/pdf/stueckliste";
import { erzeugeAlle, paketname } from "../lib/dokumente";
import { bauteilModul, standardDetails } from "../lib/bauteile";
import { Projekt } from "../lib/types";

const basis = {
  parameter: {
    regelwerk: "at",
    betonklasse: "C25/30",
    expositionsklasse: "XC2",
    betondeckung: 30,
    stahlguete: "B550B" as const,
    lagen: 2 as const,
    matte: "auto",
    stababstand: 250,
    mattenstoss: MATTEN_STOSS_STANDARD,
  },
  firmendaten: {
    firma: "Muster Bau GmbH",
    planersteller: "L. Rößler",
    bauvorhaben: "EFH Familie Muster",
    adresse: "Mustergasse 12, 1100 Wien",
    datum: "2026-08-16",
  },
};

const faelle: Projekt[] = [
  {
    ...basis,
    bauteil: "wand",
    masse: { laenge: 8.0, hoehe: 2.75, dicke: 0.25 },
    oeffnungen: [
      { id: "1", typ: "fenster", x: 1.5, y: 0.9, breite: 1.5, hoehe: 1.4 },
      { id: "2", typ: "tuer", x: 5.0, y: 0, breite: 1.0, hoehe: 2.1 },
    ],
    details: { unten: "bodenplatte", oben: "decke_ueber", links: "ecke", rechts: "frei" },
  },
  {
    ...basis,
    bauteil: "deckenplatte",
    masse: { laenge: 6.0, hoehe: 4.5, dicke: 0.2 },
    oeffnungen: [{ id: "1", typ: "aussparung", x: 2.0, y: 1.5, breite: 0.8, hoehe: 0.8 }],
    details: standardDetails(bauteilModul("deckenplatte")),
  },
  {
    ...basis,
    bauteil: "bodenplatte",
    masse: { laenge: 10.0, hoehe: 8.0, dicke: 0.25 },
    oeffnungen: [],
    details: standardDetails(bauteilModul("bodenplatte")),
  },
  {
    ...basis,
    bauteil: "traeger",
    masse: { laenge: 6.0, breite: 0.3, hoehe: 0.7 },
    oeffnungen: [],
    details: { system: "einfeld", auflager: "stuetze", lage: "unterzug" },
  },
  {
    ...basis,
    bauteil: "streifenfundament",
    masse: { laenge: 12.0, breite: 0.8, hoehe: 0.45, wanddicke: 0.3 },
    oeffnungen: [],
    details: {
      untergrund: "sauberkeitsschicht",
      bewehrung: "korb",
      wandanschluss: "stahlbeton",
    },
  },
  {
    ...basis,
    bauteil: "einzelfundament",
    masse: { laenge: 1.8, breite: 1.4, hoehe: 0.55, stuetzeX: 0.4, stuetzeY: 0.3 },
    oeffnungen: [],
    details: {
      untergrund: "sauberkeitsschicht",
      bewehrung: "unten_oben",
      stuetze: "ortbeton",
    },
  },
  {
    ...basis,
    bauteil: "stuetzmauer",
    masse: {
      laenge: 8.0,
      hoehe: 2.5,
      wanddicke: 0.3,
      fundamentBreite: 2.0,
      fundamentDicke: 0.45,
      zehe: 0.4,
      reibungswinkel: 32.5,
      wichte: 19,
      auflast: 5,
    },
    oeffnungen: [],
    details: { untergrund: "sauberkeitsschicht" },
  },
  {
    ...basis,
    bauteil: "stuetze",
    masse: { breite: 0.4, tiefe: 0.3, hoehe: 3.2 },
    oeffnungen: [],
    details: { fuss: "fundament", kopf: "decke_ueber" },
  },
];

/**
 * Eine Wand in vier Abschnitten – der Fall, den sonst keiner der Einzelfälle
 * abdeckt: Abschnittsgrafik auf Plan und Stückliste, fortlaufende Nummerierung
 * in den Kopfzeilen, Gesamt-Stückliste über alle vier.
 *
 * Die mittleren Abschnitte laufen beidseitig weiter ("wand_weiter"), der erste
 * und der letzte haben je ein freies Ende – genau so, wie der Wizard es beim
 * Anlegen eines Abschnitts setzt.
 */
const geteilteWand: Projekt[] = [7.5, 9.0, 6.0, 4.5].map((laenge, i, alle) => ({
  ...basis,
  bauteil: "wand",
  masse: { laenge, hoehe: 2.75, dicke: 0.25 },
  oeffnungen:
    i === 1
      ? [{ id: "1", typ: "fenster", x: 2.0, y: 0.9, breite: 1.5, hoehe: 1.4 }]
      : [],
  details: {
    unten: "bodenplatte",
    oben: "decke_ueber",
    links: i === 0 ? "ecke" : "wand_weiter",
    rechts: i === alle.length - 1 ? "frei" : "wand_weiter",
  },
}));

async function main() {
  mkdirSync("/tmp/pdf", { recursive: true });
  for (const projekt of faelle) {
    const ergebnis = berechneBewehrung(projekt);
    const p = `/tmp/pdf/${projekt.bauteil}`;
    const stempel = `Testlauf · Berechnung v${BERECHNUNGS_VERSION}`;
    writeFileSync(`${p}-Bauplan.pdf`, await erzeugeBauplan(projekt, ergebnis, stempel));
    writeFileSync(`${p}-Biegeliste.pdf`, await erzeugeBiegeliste(projekt, ergebnis, stempel));
    writeFileSync(`${p}-Stueckliste.pdf`, await erzeugeStueckliste(projekt, ergebnis, stempel));
    console.log(
      `${projekt.bauteil.padEnd(13)} → ${ergebnis.positionen.length} Positionen, ${ergebnis.gesamtgewicht} kg`
    );
  }

  /* ---------- Wand in vier Abschnitten ---------- */
  mkdirSync("/tmp/pdf/abschnitte", { recursive: true });
  const paket = await erzeugeAlle(geteilteWand, "Testlauf");
  for (const d of paket) writeFileSync(`/tmp/pdf/abschnitte/${d.name}`, d.daten);
  const stahl = geteilteWand.reduce((s, p) => s + berechneBewehrung(p).gesamtgewicht, 0);
  console.log(
    `\ngeteilte Wand  → ${paket.length} Blätter, ${geteilteWand.length} Abschnitte, ` +
      `${Math.round(stahl)} kg Stahl, Paket "${paketname(geteilteWand)}"`
  );
  for (const d of paket) console.log(`               · ${d.name}`);

  console.log("\nPDFs unter /tmp/pdf/");
}
main();
