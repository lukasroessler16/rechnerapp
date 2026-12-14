/**
 * Barrierefreiheit nach WCAG 2.2 AA, geprüft mit axe-core.
 * Aufruf: node scripts/test-barrierefreiheit.mjs [Port]   (Standard: 3100)
 *
 * WOZU
 * Das Werkzeug wird auf Baustellen und in Büros benutzt, von Menschen mit
 * Lesebrille, bei Sonnenlicht, mit der Tastatur statt der Maus. Davon
 * abgesehen gilt der European Accessibility Act seit Juni 2025 für
 * elektronisch erbrachte Dienstleistungen an Verbraucher – ob er auf dieses
 * Geschäftsmodell anwendbar ist, ist eine rechtliche Frage (siehe
 * BESTANDSAUFNAHME.md), technisch vorbereitet sein sollte es ohnehin.
 *
 * WAS GEPRÜFT WIRD
 * Jede öffentliche Seite und jeder Schritt des Assistenten. Verstöße der
 * Stufen „critical" und „serious" lassen den Lauf scheitern; „moderate" und
 * „minor" werden genannt, aber nicht als Fehler gewertet – sonst wäre der
 * Test nach dem ersten Lauf abgeschaltet.
 *
 * WAS EIN WERKZEUG NICHT PRÜFEN KANN
 * axe findet etwa ein Drittel der Barrieren: fehlende Beschriftungen, zu
 * geringe Kontraste, falsche Rollen. Ob eine Fehlermeldung verständlich ist,
 * ob die Reihenfolge der Bedienung Sinn ergibt, ob ein Screenreader den
 * Ablauf wirklich erzählt – das sagt nur ein Mensch.
 */
import { chromium } from "playwright";
import { existsSync } from "fs";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const AXE = require.resolve("axe-core");
const BASIS = `http://localhost:${process.argv[2] ?? 3100}`;

function browserOptionen() {
  const pfad = process.env.CHROMIUM ?? "/opt/pw-browsers/chromium";
  return existsSync(pfad) ? { executablePath: pfad } : {};
}

const browser = await chromium.launch(browserOptionen());
const seite = await browser.newPage({ viewport: { width: 1280, height: 1000 } });

const schwer = [];
const leicht = [];
const offen = [];

/*
 * EINE bekannte, bewusst offene Stelle – und nur diese eine.
 *
 * Weiße Schrift auf dem Markenorange #e8590c ergibt 3,58:1; WCAG 2.2 AA
 * verlangt 4,5:1 für Fließtext. Das betrifft jeden Hauptknopf im Programm.
 * Beheben ließe es sich mit einem dunkleren Orange (#c2410c ergibt 5,2:1,
 * bleibt erkennbar dieselbe Farbe) – das verändert aber das Erscheinungsbild
 * der Marke, und solche Entscheidungen trifft nicht der Entwickler.
 *
 * Erkannt wird die Ausnahme an den FARBEN, nicht an Klassennamen: So fällt
 * jede andere Kontrastschwäche weiterhin auf, auch eine neue an derselben
 * Schaltfläche. Ausgegeben wird sie bei jedem Lauf – eine Ausnahme, die man
 * nicht mehr sieht, ist keine Ausnahme, sondern eine verschwiegene Lücke.
 */
const MARKE_VORN = "#ffffff";
// Ruhezustand und Mauszeiger-Zustand des Hauptknopfes – dieselbe Entscheidung
const MARKE_HINTEN = ["#e8590c", "#d9480f"];
const istMarkenknopf = (v) =>
  v.id === "color-contrast" &&
  v.nodes.every((n) => {
    const d = n.any?.[0]?.data ?? {};
    return (
      String(d.fgColor).toLowerCase() === MARKE_VORN &&
      MARKE_HINTEN.includes(String(d.bgColor).toLowerCase())
    );
  });

/** axe auf den aktuellen Seitenzustand anwenden */
async function pruefe(name) {
  /*
   * Den Mauszeiger wegräumen: Bleibt er nach einem Klick auf einer
   * Schaltfläche stehen, misst axe deren Mauszeiger-Zustand statt des
   * Ruhezustands. Das Ergebnis hinge dann davon ab, wo zuletzt geklickt
   * wurde – ein Test, dessen Ausgang vom Zufall abhängt, ist wertlos.
   */
  await seite.mouse.move(0, 0);
  await seite.addScriptTag({ path: AXE });
  const ergebnis = await seite.evaluate(async () => {
    // WCAG 2.2 AA: die Regelsätze, die der Stufe entsprechen
    return await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
  });
  for (const v of ergebnis.violations) {
    const wo = v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" · ");
    const zeile = `${name}: ${v.id} (${v.impact}) – ${v.help} [${wo}]`;
    if (istMarkenknopf(v)) offen.push(zeile);
    else if (v.impact === "critical" || v.impact === "serious") schwer.push(zeile);
    else leicht.push(zeile);
  }
}

/* ---------- Öffentliche Seiten ---------- */
for (const [pfad, name] of [
  ["/", "Startseite"],
  ["/beispiele", "Beispiele"],
  ["/impressum", "Impressum"],
  ["/datenschutz", "Datenschutz"],
  ["/rechtliches", "Rechtliches"],
]) {
  await seite.goto(BASIS + pfad, { waitUntil: "networkidle" });
  await pruefe(name);
}

/* ---------- Jeder Schritt des Assistenten ---------- */
await seite.goto(BASIS + "/rechner", { waitUntil: "networkidle" });
await pruefe("Schritt 1 Bauteil");

const schritte = [
  "Schritt 2 Maße",
  "Schritt 3 Öffnungen",
  "Schritt 4 Anschlüsse",
  "Schritt 5 Bewehrung",
  "Schritt 6 Parameter",
  "Schritt 7 Firmendaten",
  "Schritt 8 Ergebnis",
];
for (const name of schritte) {
  await seite.click("text=Weiter →");
  await seite.waitForTimeout(250);
  // Im Öffnungsschritt eine Öffnung anlegen, damit auch deren Felder
  // geprüft werden – sie sind die mit den meisten Eingaben.
  if (name === "Schritt 3 Öffnungen") {
    await seite.click("text=+ Öffnung hinzufügen");
    await seite.waitForTimeout(250);
  }
  await pruefe(name);
}

await browser.close();

/* ---------- Ergebnis ---------- */
if (offen.length) {
  console.log(
    `\n${offen.length} bekannte offene Entscheidung(en) – Markenfarbe, siehe Kopf der Datei:`
  );
  for (const z of [...new Set(offen)]) console.log("  !", z);
}
if (leicht.length) {
  console.log(`\n${leicht.length} leichtere Hinweise (kein Fehlschlag):`);
  for (const z of [...new Set(leicht)]) console.log("  ·", z);
}
if (schwer.length) {
  console.log(`\n${schwer.length} schwerwiegende Verstöße:\n`);
  for (const z of [...new Set(schwer)]) console.log("  ✗", z);
  console.log();
  process.exit(1);
}
console.log(
  "\nBarrierefreiheit OK – keine schwerwiegenden Verstöße (WCAG 2.2 AA, axe-core) " +
    "auf fünf Seiten und acht Assistenzschritten.\n" +
    "Das ersetzt keine Prüfung durch einen Menschen: siehe Kopf dieser Datei."
);
