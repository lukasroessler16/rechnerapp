/**
 * Versionierung der bezahlten Projektdaten.
 *
 * WARUM DAS WICHTIG IST
 * Die App ist zustandslos: Der Link, den ein Kunde nach der Zahlung bekommt,
 * enthält keine fertigen PDFs, sondern nur die Stripe-Session. Die Dokumente
 * werden bei JEDEM Aufruf neu gerechnet – mit dem Code, der gerade läuft.
 *
 * Solange sich an den Rechenregeln nichts ändert, ist das elegant. Sobald
 * sich etwas ändert (ein Standardwert, ein Feldname, eine Norminterpretation),
 * bekäme ein Kunde beim erneuten Aufruf seines Links andere Mengen als beim
 * Kauf – bei Unterlagen, nach denen Baustahl bestellt wird, ist das nicht
 * hinnehmbar. Dokumentiert werden deshalb zwei Dinge in der Zahlungssession:
 *
 *   v     Format der Projektdaten. Wird beim Einlesen geprüft. Ändert sich
 *         die Struktur, steigt die Zahl, und alte Sessions laufen durch eine
 *         Migration (siehe MIGRATIONEN) statt still falsch gelesen zu werden.
 *
 *   b     Code-Stand zum Zeitpunkt der Zahlung (Git-Commit). Damit lässt sich
 *         später zweifelsfrei feststellen, welcher Programmstand ein Dokument
 *         erzeugt hat. Der Wert wird auch auf die PDFs gedruckt.
 *
 * REGEL FÜR SPÄTERE ÄNDERUNGEN
 * Ändert sich etwas an der Bedeutung der gespeicherten Felder, wird
 * PAYLOAD_VERSION erhöht und eine Migration ergänzt. Ändert sich etwas an den
 * Rechenregeln, gehört das im Changelog (siehe README) mit dem Commit
 * festgehalten, damit ein altes Dokument nachvollziehbar bleibt.
 */

/**
 * Aktuelles Format der in der Zahlungssession gespeicherten Projektdaten.
 *
 * 1 – ein einzelnes Projekt als Objekt
 * 2 – eine Liste von Abschnitten (auch bei nur einem)
 */
export const PAYLOAD_VERSION = 2;

/**
 * Migrationen von älteren Formaten auf das aktuelle.
 * Schlüssel = Ausgangsversion. Jede Funktion hebt die Daten um genau eine
 * Version an; metadataZuBauvorhaben() wendet sie der Reihe nach an.
 */
export const MIGRATIONEN: Record<number, (daten: unknown) => unknown> = {
  /**
   * 1 → 2: Früher stand ein einzelnes Projekt in der Session, heute eine
   * Liste von Abschnitten. Eine alte Zahlung ist genau ein Abschnitt – der
   * Link aus einer Mail von damals muss weiter funktionieren.
   */
  1: (daten) => (Array.isArray(daten) ? daten : [daten]),
};

/**
 * Stand der RECHENREGELN – nicht des Codes.
 *
 * Der Git-Commit (siehe codeStand) ändert sich bei jeder Änderung, auch bei
 * einer rein gestalterischen. Für die Frage „bekomme ich heute dieselben
 * Mengen wie am Kauftag?" ist er damit zu laut. Diese Zahl steigt nur, wenn
 * sich an einem Ergebnis etwas ändert – und dann steht im CHANGELOG, was.
 *
 * 1 – bis 12.11.2026
 * 2 – ab 13.11.2026: Die Anschlusseisen zwischen Gründung und aufgehender
 *     Wand gehören dem Bauteil darunter. Die Wand rechnet sie nicht mehr
 *     mit (Musterwand 464,8 → 399,5 kg), das Streifenfundament dafür schon.
 *     Grund: Wer Gründung und Wand zusammen plante, bestellte sie doppelt.
 *
 * Diese Zahl steht auf jedem Dokument und auf dem Bildschirm. Wer zwei
 * Ergebnisse vergleicht, sieht damit sofort, ob sie überhaupt vergleichbar
 * sind. Genau das hat im Dezember 2026 gefehlt, als eine zwischengespeicherte
 * Beispielseite (Stand 1) neben einem frischen Musterdokument (Stand 2) stand
 * und die Differenz wie ein Rechenfehler aussah.
 */
export const BERECHNUNGS_VERSION = 2;

/**
 * Code-Stand, mit dem gerade gerechnet wird.
 * Auf Vercel liefert VERCEL_GIT_COMMIT_SHA den Commit automatisch; lokal
 * kann APP_VERSION gesetzt werden. Ohne beides: "dev".
 */
export function codeStand(): string {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  if (sha) return sha.slice(0, 7);
  return process.env.APP_VERSION || "dev";
}

/**
 * Kurzer Stempel für den Fuß der Dokumente: Code-Stand und – falls vorhanden –
 * die Zahlungsreferenz. Damit ist ein ausgedrucktes Blatt eindeutig einer
 * Berechnung zuzuordnen, ohne personenbezogene Daten aufzudrucken.
 */
export function dokumentStempel(opts: {
  codeStand: string;
  sessionId?: string;
  /** Rechenstand, unter dem das Dokument entstanden ist */
  berechnung?: number;
}): string {
  const ref = opts.sessionId ? ` · Ref. ${opts.sessionId.slice(-12)}` : "";
  const b = opts.berechnung ?? BERECHNUNGS_VERSION;
  return `Berechnung v${b} · Dok.-Stand ${opts.codeStand}${ref}`;
}

/**
 * Stempel für die kostenlosen Musterdokumente.
 *
 * Auch sie brauchen einen: Ein Muster ohne Rechenstand lässt sich mit nichts
 * vergleichen – und genau an einem solchen Vergleich ist im Dezember 2026
 * eine Stunde Fehlersuche hängengeblieben.
 */
export function musterStempel(): string {
  return `Musterdokument · Berechnung v${BERECHNUNGS_VERSION} · Stand ${codeStand()}`;
}
