/**
 * Freigabereife prüfen. Aufruf: npm run freigabe
 *
 * WARUM EIGENER LAUF
 * Dieser Test gehört bewusst NICHT zu `npm test`. Er schlägt so lange fehl,
 * bis die Unternehmensdaten eingetragen sind – würde er bei jedem Lauf rot
 * leuchten, hörte man irgendwann weg. Er ist das letzte Tor vor dem
 * kommerziellen Start und steht in RELEASE_CHECKLIST.md.
 *
 * Geprüft wird nur, was sich maschinell prüfen lässt. Ob ein Rechtstext
 * inhaltlich trägt, kann dieses Programm nicht wissen; dass noch ein
 * Platzhalter darin steht, sehr wohl.
 */
import { readFileSync, readdirSync } from "fs";
import { join } from "path";

const maengel: string[] = [];
const hinweise: string[] = [];

/* ---- 1) Platzhalter in den Rechtstexten ---------------------------- */

/**
 * Die Komponente <Platzhalter> markiert Stellen, an denen noch Angaben des
 * Betreibers fehlen. Solange eine davon im Produktivstand steht, fehlen
 * Pflichtangaben nach § 5 ECG und Art. 13 DSGVO – und zwar sichtbar für
 * jeden Besucher.
 */
const RECHTSSEITEN = ["impressum", "datenschutz", "rechtliches"];
for (const seite of RECHTSSEITEN) {
  let text: string;
  try {
    text = readFileSync(join("app", seite, "page.tsx"), "utf8");
  } catch {
    maengel.push(`Die Seite /${seite} fehlt.`);
    continue;
  }
  // Blockkommentare vorher entfernen: Die Dateien erklären in ihrem Kopf,
  // was <Platzhalter> bedeutet – das ist kein offener Punkt.
  const ohneKommentar = text.replace(/\/\*[\s\S]*?\*\//g, "");
  const treffer = [...ohneKommentar.matchAll(/<Platzhalter>([\s\S]*?)<\/Platzhalter>/g)];
  if (treffer.length)
    maengel.push(
      `/${seite}: ${treffer.length} Platzhalter – z. B. „${treffer[0][1]
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 60)}“`
    );
  if (text.includes("BetreiberHinweis"))
    hinweise.push(`/${seite} zeigt noch den Betreiber-Warnhinweis.`);
}

/* ---- 2) Pflichtdokumente ------------------------------------------- */

const seiten = readdirSync("app", { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);
for (const noetig of ["impressum", "datenschutz", "rechtliches"])
  if (!seiten.includes(noetig)) maengel.push(`Es gibt keine Seite /${noetig}.`);

/* ---- 3) Umgebungsvariablen ----------------------------------------- */

/**
 * Ohne diese Werte läuft der Betrieb nicht so, wie die Rechtstexte und die
 * Kaufbestätigung es versprechen. Geprüft wird nur, ob sie gesetzt SIND –
 * ihr Inhalt wird nicht ausgegeben.
 */
const PFLICHT: Record<string, string> = {
  STRIPE_SECRET_KEY: "Ohne Stripe-Schlüssel ist kein Verkauf möglich.",
  STRIPE_WEBHOOK_SECRET: "Ohne Webhook-Geheimnis sind Zahlungen nicht verifizierbar.",
  NEXT_PUBLIC_BASIS_URL: "Ohne Basis-URL zeigen Links aus der E-Mail ins Leere.",
  RESEND_API_KEY: "Ohne Resend-Schlüssel geht der dauerhafte Zugangslink nicht raus.",
  NEXT_PUBLIC_KONTAKT_MAIL: "Ohne Kontaktadresse fehlt eine Pflichtangabe im Impressum.",
};
for (const [name, warum] of Object.entries(PFLICHT))
  if (!process.env[name]) maengel.push(`${name} ist nicht gesetzt. ${warum}`);

/* ---- Ergebnis ------------------------------------------------------ */

console.log("\n=== Freigabereife ===\n");
if (hinweise.length) {
  console.log("Hinweise:");
  for (const h of hinweise) console.log("  ·", h);
  console.log();
}
if (maengel.length === 0) {
  console.log("Keine maschinell prüfbaren Hindernisse.\n");
  console.log("Das ersetzt die fachliche und die juristische Freigabe nicht –");
  console.log("siehe RELEASE_CHECKLIST.md.\n");
  process.exit(0);
}
console.log(`${maengel.length} Hindernis(se) vor dem kommerziellen Start:\n`);
for (const m of maengel) console.log("  ✗", m);
console.log("\nSiehe RELEASE_CHECKLIST.md.\n");
process.exit(1);
