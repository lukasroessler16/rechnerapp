/**
 * Laufzeit der Berechnung und der Dokumentenerzeugung.
 * Aufruf: npx tsx scripts/test-tempo.ts
 *
 * WOZU EINE GRENZE
 * Die Dokumente entstehen in einer Serverless-Funktion mit harter
 * Laufzeitgrenze. Wird die Erzeugung langsam genug, bricht sie ab – und zwar
 * bei dem Kunden mit dem größten Projekt, also dem, der am meisten bezahlt
 * hat. Diese Prüfung hält fest, wie lange es heute dauert, und schlägt an,
 * bevor eine Änderung das vervielfacht.
 *
 * Die Grenzen sind bewusst großzügig (ein Vielfaches des gemessenen Werts):
 * Gemessen wird auf unterschiedlich schnellen Rechnern, und ein Test, der
 * bei jedem zweiten Lauf aus Zufall fehlschlägt, wird abgeschaltet.
 */
import { berechneBewehrung } from "../lib/bewehrung";
import { BAUTEILE, bauteilModul, standardDetails, standardMasse } from "../lib/bauteile";
import { erzeugeBauplan } from "../lib/pdf/bauplan";
import { erzeugeBiegeliste } from "../lib/pdf/biegeliste";
import { erzeugeStueckliste } from "../lib/pdf/stueckliste";
import { MATTEN_STOSS_STANDARD } from "../lib/normdaten";
import { Oeffnung, Projekt } from "../lib/types";

/**
 * Obergrenzen [ms].
 *
 * Gemessen am 14.12.2026 auf einem MacBook: Berechnung 0,1 ms je Bauteil
 * (0,2 ms für eine 20-m-Wand mit zwölf Öffnungen), Dokumente 18 bis 51 ms.
 * Die Grenzen liegen rund zwanzigfach darüber: genug Luft für einen
 * langsameren CI-Rechner, aber eng genug, dass eine Verzehnfachung auffällt.
 * Eine Grenze, die nie anschlägt, ist keine.
 */
const GRENZE_BERECHNUNG = 50;
const GRENZE_DOKUMENTE = 1000;

const firmendaten = {
  firma: "Rößler Bau GmbH",
  planersteller: "L. Rößler",
  bauvorhaben: "Tempomessung",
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

/** Der ungünstigste Fall: lange Wand mit vielen Öffnungen */
const vieleOeffnungen: Oeffnung[] = Array.from({ length: 12 }, (_, i) => ({
  id: `o${i}`,
  typ: i % 3 === 0 ? "tuer" : "fenster",
  x: 0.6 + i * 1.5,
  y: i % 3 === 0 ? 0 : 0.9,
  breite: 0.9,
  hoehe: i % 3 === 0 ? 2.0 : 1.2,
}));
const grosseWand = projektVon("wand", {
  masse: { laenge: 20, hoehe: 3.2, dicke: 0.3 },
  oeffnungen: vieleOeffnungen,
});

const messungen: string[] = [];
let schlimmstes = { was: "", ms: 0 };

/** Dauer in ms, Median aus mehreren Läufen – gegen Ausreißer */
function dauer(laeufe: number, fn: () => void): number {
  const zeiten: number[] = [];
  for (let i = 0; i < laeufe; i++) {
    const t0 = performance.now();
    fn();
    zeiten.push(performance.now() - t0);
  }
  zeiten.sort((a, b) => a - b);
  return zeiten[Math.floor(zeiten.length / 2)];
}

async function dauerAsync(fn: () => Promise<unknown>): Promise<number> {
  const t0 = performance.now();
  await fn();
  return performance.now() - t0;
}

async function main() {
  /* ---- Berechnung ---- */
  for (const b of BAUTEILE) {
    const p = projektVon(b.id);
    const ms = dauer(20, () => berechneBewehrung(p));
    messungen.push(`  Berechnung ${b.name.padEnd(20)} ${ms.toFixed(1).padStart(7)} ms`);
    if (ms > GRENZE_BERECHNUNG)
      throw new Error(`Berechnung ${b.name} dauert ${ms.toFixed(0)} ms (Grenze ${GRENZE_BERECHNUNG})`);
  }
  const msGross = dauer(10, () => berechneBewehrung(grosseWand));
  messungen.push(`  Berechnung ${"Wand 20 m, 12 Öffn.".padEnd(20)} ${msGross.toFixed(1).padStart(7)} ms`);
  if (msGross > GRENZE_BERECHNUNG)
    throw new Error(`Große Wand dauert ${msGross.toFixed(0)} ms (Grenze ${GRENZE_BERECHNUNG})`);

  /* ---- Dokumente ---- */
  const e = berechneBewehrung(grosseWand);
  const stempel = "Tempomessung";
  for (const [name, bauen] of [
    ["Bauplan", () => erzeugeBauplan(grosseWand, e, stempel)],
    ["Biegeliste", () => erzeugeBiegeliste(grosseWand, e, stempel)],
    ["Stückliste", () => erzeugeStueckliste(grosseWand, e, stempel)],
  ] as const) {
    const ms = await dauerAsync(bauen);
    messungen.push(`  ${name.padEnd(31)} ${ms.toFixed(1).padStart(7)} ms   (große Wand)`);
    if (ms > schlimmstes.ms) schlimmstes = { was: name, ms };
    if (ms > GRENZE_DOKUMENTE)
      throw new Error(`${name} dauert ${ms.toFixed(0)} ms (Grenze ${GRENZE_DOKUMENTE})`);
  }

  console.log("\n=== Laufzeiten ===\n");
  for (const z of messungen) console.log(z);
  console.log(
    `\nTEMPO OK – langsamster Schritt: ${schlimmstes.was} mit ` +
      `${schlimmstes.ms.toFixed(0)} ms (Grenze ${GRENZE_DOKUMENTE} ms).`
  );
}

main();
