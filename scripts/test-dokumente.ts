/**
 * Inhaltsprüfung der erzeugten Dokumente.
 * Aufruf: npx tsx scripts/test-dokumente.ts
 *
 * WARUM ES DIESEN TEST BRAUCHT
 * Bisher wurde geprüft, dass die Dokumente ENTSTEHEN (test-pdf) und dass sich
 * darin keine Beschriftung überdeckt (test-layout). Was niemand prüfte: ob
 * die Zahlen auf dem Blatt dieselben sind wie im Berechnungsergebnis.
 *
 * Genau durch diese Lücke ist im Dezember 2026 ein Vorfall gerutscht, bei
 * dem eine Seite 464,8 kg zeigte und ein Dokument 399,5 kg. Die Ursache war
 * am Ende harmlos (zwei Programmstände), aber auffallen hätte es müssen.
 *
 * WIE GEPRÜFT WIRD
 * Die PDF-Erzeuger schreiben beim Zeichnen jede Beschriftung in eine
 * Mitschrift (lib/pdf/helpers.ts). Dieser Test liest sie aus und vergleicht
 * sie mit dem, was berechneBewehrung() geliefert hat.
 *
 * Was das NICHT leistet: Es prüft, was gezeichnet WURDE, nicht die fertige
 * PDF-Datei. Ein Fehler beim Einbetten der Schrift fiele hier nicht auf –
 * dafür sorgt test-pdf, das die Dateien wirklich schreibt, und test-layout,
 * das Texte außerhalb des Blattes findet.
 */
import { berechneBewehrung } from "../lib/bewehrung";
import { bauteilModul, BAUTEILE, standardDetails, standardMasse } from "../lib/bauteile";
import { erzeugeBauplan } from "../lib/pdf/bauplan";
import { erzeugeBiegeliste } from "../lib/pdf/biegeliste";
import { erzeugeStueckliste } from "../lib/pdf/stueckliste";
import { erzeugeGesamtliste } from "../lib/pdf/gesamtliste";
import { de, endeMitschrift, starteMitschrift } from "../lib/pdf/helpers";
import { stahlBestellmenge } from "../lib/bestellmenge";
import { BERECHNUNGS_VERSION } from "../lib/version";
import { MATTEN_STOSS_STANDARD } from "../lib/normdaten";
import { Projekt } from "../lib/types";

const STEMPEL = `Prüflauf · Berechnung v${BERECHNUNGS_VERSION}`;

const firmendaten = {
  firma: "Rößler Bau GmbH",
  planersteller: "L. Rößler",
  bauvorhaben: "Prüfvorhaben Dokumente",
  adresse: "1010 Wien",
  datum: "2026-12-14",
};
const parameter = {
  regelwerk: "at",
  betonklasse: "C25/30",
  expositionsklasse: "XC2",
  betondeckung: 30,
  stahlguete: "B550B" as const,
  lagen: 2 as const,
  matte: "auto",
  stababstand: 250,
  mattenstoss: MATTEN_STOSS_STANDARD,
};

function projektVon(id: string, zusatz: Partial<Projekt> = {}): Projekt {
  return {
    bauteil: id,
    masse: standardMasse(bauteilModul(id)),
    oeffnungen: [],
    details: standardDetails(bauteilModul(id)),
    parameter,
    firmendaten,
    ...zusatz,
  } as Projekt;
}

/** Ein Dokument zeichnen und alle Beschriftungen einsammeln */
async function texte(bauen: () => Promise<Uint8Array>): Promise<string[]> {
  const kaesten = starteMitschrift();
  await bauen();
  const alle = kaesten.map((k) => k.text);
  endeMitschrift();
  return alle;
}

let geprueft = 0;
const fehler: string[] = [];

/** Kommt diese Zeichenfolge in irgendeiner Beschriftung vor? */
const enthaelt = (alle: string[], was: string) => alle.some((t) => t.includes(was));

function fordere(bedingung: boolean, meldung: string) {
  if (!bedingung) fehler.push(meldung);
}

/* ------------------------------------------------------------------ */
/* Je Bauteil: Stückliste, Biegeliste, Bauplan                         */
/* ------------------------------------------------------------------ */

async function pruefeBauteil(id: string) {
  const projekt = projektVon(id);
  const e = berechneBewehrung(projekt);
  const name = bauteilModul(id).name;

  /* ---- Stückliste ---- */
  const stueck = await texte(() => erzeugeStueckliste(projekt, e, STEMPEL));
  geprueft++;

  fordere(enthaelt(stueck, STEMPEL), `${name} · Stückliste: Stempel fehlt`);
  fordere(
    enthaelt(stueck, firmendaten.firma),
    `${name} · Stückliste: Firmenname fehlt`
  );
  fordere(
    enthaelt(stueck, firmendaten.bauvorhaben),
    `${name} · Stückliste: Bauvorhaben fehlt`
  );

  /*
   * Das Gesamtgewicht wird in GENAU DER Zeile geprüft, in der es steht –
   * nicht irgendwo auf dem Blatt. Der erste Entwurf suchte die Zahl im
   * ganzen Dokument und übersah deshalb einen absichtlich eingebauten
   * Fehler bei fünf von acht Bauteilen: Hat ein Bauteil nur eine
   * Positionsgruppe, steht dieselbe Zahl auch in deren Zwischensumme, und
   * die Prüfung war zufrieden, obwohl die GESAMT-Zeile falsch war.
   */
  const gesamtZeile = stueck.find((x) => x.startsWith("GESAMT:"));
  fordere(gesamtZeile !== undefined, `${name} · Stückliste: keine GESAMT-Zeile`);
  fordere(
    !!gesamtZeile?.includes(de(e.gesamtgewicht, 1)),
    `${name} · Stückliste: GESAMT-Zeile zeigt „${gesamtZeile}", berechnet sind ` +
      `${de(e.gesamtgewicht, 1)} kg`
  );

  // Und die Bestellmenge muss die aufgerundete Menge mit Reserve sein.
  const bestellt = de(stahlBestellmenge(e.gesamtgewicht), 0);
  const bestellZeile = stueck.find((x) => x.includes("Bestellmenge"));
  fordere(bestellZeile !== undefined, `${name} · Stückliste: keine Bestellmenge`);
  fordere(
    !!bestellZeile?.includes(bestellt),
    `${name} · Stückliste: Bestellzeile zeigt „${bestellZeile}", nötig sind ${bestellt} kg`
  );

  // Jede Position muss mit ihrer gegliederten Nummer auftauchen – sonst
  // bestellt jemand nach einer Liste, in der eine Position fehlt.
  for (const p of e.positionen)
    fordere(
      enthaelt(stueck, p.nr),
      `${name} · Stückliste: Position ${p.nr} (${p.verwendung}) fehlt`
    );

  // Und jede Positionsgruppe mit ihrem Namen. Die Überschriften stehen in
  // Großbuchstaben, deshalb wird ohne Rücksicht auf Groß- und Kleinschreibung
  // verglichen – geprüft wird der Name, nicht die Schreibweise.
  const gross = stueck.map((x) => x.toUpperCase());
  for (const g of new Set(e.positionen.map((p) => p.gruppe)))
    fordere(
      enthaelt(gross, g.toUpperCase()),
      `${name} · Stückliste: Gruppe „${g}" fehlt`
    );

  /* ---- Biegeliste ---- */
  const biege = await texte(() => erzeugeBiegeliste(projekt, e, STEMPEL));
  geprueft++;
  fordere(enthaelt(biege, STEMPEL), `${name} · Biegeliste: Stempel fehlt`);
  // Auf der Biegeliste stehen die Stäbe; Matten werden nicht gebogen.
  for (const p of e.positionen.filter((x) => x.art === "stab"))
    fordere(
      enthaelt(biege, p.nr),
      `${name} · Biegeliste: Stabposition ${p.nr} (${p.verwendung}) fehlt`
    );

  /* ---- Bauplan ---- */
  const plan = await texte(() => erzeugeBauplan(projekt, e, STEMPEL));
  geprueft++;
  fordere(enthaelt(plan, STEMPEL), `${name} · Bauplan: Stempel fehlt`);
  fordere(enthaelt(plan, firmendaten.firma), `${name} · Bauplan: Firmenname fehlt`);
  fordere(
    enthaelt(plan, firmendaten.bauvorhaben),
    `${name} · Bauplan: Bauvorhaben fehlt`
  );
}

/* ------------------------------------------------------------------ */
/* Geteilte Wand: die Gesamtliste muss die Abschnitte zusammenzählen   */
/* ------------------------------------------------------------------ */

async function pruefeGesamtliste() {
  const abschnitte: Projekt[] = [8, 6, 5].map((laenge, i, alle) =>
    projektVon("wand", {
      masse: { laenge, hoehe: 2.75, dicke: 0.25 },
      details: {
        unten: "bodenplatte",
        oben: "decke_beid_ende",
        links: i === 0 ? "ecke_vorne" : "wand_weiter",
        rechts: i === alle.length - 1 ? "frei" : "wand_weiter",
      },
    })
  );
  const ergebnisse = abschnitte.map((p) => berechneBewehrung(p));
  const summe = ergebnisse.reduce((a, e) => a + e.gesamtgewicht, 0);

  const alle = await texte(() =>
    erzeugeGesamtliste(
      abschnitte.map((projekt, i) => ({ projekt, ergebnis: ergebnisse[i] })),
      STEMPEL
    )
  );
  geprueft++;

  fordere(enthaelt(alle, STEMPEL), "Gesamtliste: Stempel fehlt");
  // Die Summe auf dem Blatt muss die Summe der Abschnitte sein – gerundet
  // wie auf dem Blatt, nicht genauer.
  // "GESAMT-STÜCKLISTE" ist die Überschrift – gesucht ist die Summenzeile.
  const summeZeile = alle.find((x) => x.startsWith("BAUSTAHL GESAMT"));
  fordere(
    !!summeZeile?.includes(de(summe, 1)),
    `Gesamtliste: Summenzeile zeigt „${summeZeile}", erwartet ${de(summe, 1)} kg`
  );
  const bestellZeileG = alle.find((x) => x.includes("Bestellmenge"));
  fordere(
    !!bestellZeileG?.includes(de(stahlBestellmenge(summe), 0)),
    `Gesamtliste: Bestellzeile zeigt „${bestellZeileG}", nötig ${de(stahlBestellmenge(summe), 0)} kg`
  );
  for (let i = 0; i < abschnitte.length; i++)
    fordere(
      enthaelt(alle, de(ergebnisse[i].gesamtgewicht, 1)),
      `Gesamtliste: Abschnitt ${i + 1} mit ${de(ergebnisse[i].gesamtgewicht, 1)} kg fehlt`
    );
}

/* ------------------------------------------------------------------ */

async function main() {
  for (const b of BAUTEILE) await pruefeBauteil(b.id);
  await pruefeGesamtliste();

  if (fehler.length) {
    console.log(`\n${fehler.length} Abweichung(en) zwischen Berechnung und Dokument:\n`);
    for (const f of fehler) console.log("  ✗", f);
    console.log();
    process.exit(1);
  }
  console.log(
    `\n${geprueft} Dokumente geprüft: Gesamtgewicht, Bestellmenge, jede ` +
      `Positionsnummer, jede Gruppe, Firmendaten und Stempel stimmen mit der ` +
      `Berechnung überein.`
  );
}

main();
