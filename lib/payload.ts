/**
 * Serialisierung des Projekt-Zustands für die Stripe-Checkout-Metadata.
 *
 * Ansatz: Die App ist bewusst zustandslos (keine Datenbank). Die gesamte
 * Projektgeometrie wird beim Checkout komprimiert (deflate → base64url)
 * und in den Metadata-Feldern der Stripe-Session gespeichert (Chunks à
 * 450 Zeichen, max. 40 Chunks ≈ 18 kB – für Geometriedaten mehr als genug).
 *
 * Nach der Zahlung liest der Server die Daten aus der bezahlten Session
 * zurück – so können die Dokumente nicht mit anderen Daten "getauscht"
 * werden. Das Firmenlogo (potenziell groß) wird NICHT über Stripe geführt,
 * sondern clientseitig gehalten und beim Dokumentabruf mitgesendet.
 *
 * Die Prüfung der Maße und Detailauswahlen erfolgt anhand der Felddefinition
 * des jeweiligen Bauteilmoduls – ein neues Bauteil ist damit automatisch
 * serverseitig abgesichert, ohne dass hier etwas geändert werden muss.
 */

import { deflateSync, inflateSync } from "zlib";
import { MATTEN_STOSS_STANDARD, istMattenstoss } from "./normdaten";
import { bereinigeWahlen } from "./stahlwahl";
import { Projekt } from "./types";
import { Bauvorhaben, MAX_ABSCHNITTE, begrenzeAbschnitte, vereinheitliche } from "./abschnitte";
import { alleMassfelder, bauteilModul, istBauteil, STANDARD_BAUTEIL } from "./bauteile";
import { istRegelwerk, regelwerkVon, STANDARD_REGELWERK } from "./regelwerk";
import { MIGRATIONEN, PAYLOAD_VERSION, codeStand } from "./version";

const CHUNK = 450;
const MAX_CHUNKS = 40;

/**
 * Bauvorhaben → Metadata-Objekt
 * { v: Format, b: Code-Stand, n: Anzahl Chunks, p0..pn: Chunks }
 *
 * Gespeichert wird immer eine Liste von Abschnitten, auch bei nur einem –
 * das spart beim Lesen die Fallunterscheidung. Mehrere Abschnitte einer Wand
 * ähneln einander stark, weshalb die Komprimierung sie fast gratis mitnimmt:
 * acht Abschnitte brauchen kaum mehr Platz als einer.
 */
export function projektZuMetadata(bauvorhaben: Bauvorhaben): Record<string, string> {
  // Logo niemals in die Metadata aufnehmen (Größenlimit!)
  const schlank = bauvorhaben.map((p) => ({
    ...p,
    firmendaten: { ...p.firmendaten, logoDataUrl: undefined },
  }));
  const b64 = deflateSync(Buffer.from(JSON.stringify(schlank), "utf8")).toString(
    "base64url"
  );
  const meta: Record<string, string> = {};
  const chunks = Math.ceil(b64.length / CHUNK);
  if (chunks > MAX_CHUNKS)
    throw new Error("Projektdaten zu umfangreich für den Checkout.");
  // Format und Code-Stand zuerst: Sie entscheiden, wie der Rest zu lesen ist.
  meta["v"] = String(PAYLOAD_VERSION);
  meta["b"] = codeStand();
  meta["n"] = String(chunks);
  for (let i = 0; i < chunks; i++)
    meta[`p${i}`] = b64.slice(i * CHUNK, (i + 1) * CHUNK);
  return meta;
}

/** Was in einer Zahlungssession über Format und Code-Stand vermerkt ist */
export interface PayloadHerkunft {
  /** Formatversion der Projektdaten */
  version: number;
  /** Code-Stand zum Zeitpunkt der Zahlung, "unbekannt" bei alten Sessions */
  codeStand: string;
}

/** Liest Format und Code-Stand, ohne die Projektdaten auszupacken */
export function metadataHerkunft(meta: Record<string, string>): PayloadHerkunft {
  return {
    // Sessions aus der Zeit vor der Versionierung zählen als Version 1.
    version: parseInt(meta["v"] ?? "1", 10) || 1,
    codeStand: meta["b"] || "unbekannt",
  };
}

/** Metadata-Objekt → Bauvorhaben (wirft bei ungültigen Daten) */
export function metadataZuBauvorhaben(meta: Record<string, string>): Bauvorhaben {
  const n = parseInt(meta["n"] ?? "0", 10);
  if (!n) throw new Error("Keine Projektdaten in der Zahlungssession.");

  const { version } = metadataHerkunft(meta);
  if (version > PAYLOAD_VERSION)
    throw new Error(
      "Diese Zahlung stammt aus einer neueren Programmversion und kann hier " +
        "nicht gelesen werden. Bitte wenden Sie sich an den Betreiber."
    );

  let b64 = "";
  for (let i = 0; i < n; i++) b64 += meta[`p${i}`] ?? "";
  const json = inflateSync(Buffer.from(b64, "base64url")).toString("utf8");

  // Ältere Formate der Reihe nach anheben, statt sie still falsch zu lesen.
  let daten: unknown = JSON.parse(json);
  for (let v = version; v < PAYLOAD_VERSION; v++) {
    const migration = MIGRATIONEN[v];
    if (!migration)
      throw new Error(
        `Für Projektdaten der Version ${v} fehlt die Migration auf Version ${PAYLOAD_VERSION}.`
      );
    daten = migration(daten);
  }

  return validiereBauvorhaben(daten);
}

/**
 * Prüft und begrenzt ein ganzes Bauvorhaben.
 *
 * Die Zahl der Abschnitte bestimmt den Preis, deshalb wird sie hier und nicht
 * nur in der Oberfläche begrenzt. Gemeinsame Angaben werden vereinheitlicht,
 * damit keine Mischung aus zwei Regelwerken oder zwei Schriftköpfen entsteht.
 */
export function validiereBauvorhaben(roh: unknown): Bauvorhaben {
  const liste = Array.isArray(roh) ? roh : [roh];
  if (liste.length === 0) throw new Error("Keine Abschnitte im Bauvorhaben.");
  if (liste.length > MAX_ABSCHNITTE)
    throw new Error(`Höchstens ${MAX_ABSCHNITTE} Abschnitte je Bauvorhaben.`);
  return begrenzeAbschnitte(vereinheitliche(liste.map(validiereProjekt)));
}

/** Grund-Validierung + Begrenzung der Eingaben (Server-Seite) */
export function validiereProjekt(p: unknown): Projekt {
  const q = p as Projekt;
  const num = (v: unknown, min: number, max: number, name: string): number => {
    const x = Number(v);
    if (!isFinite(x) || x < min || x > max)
      throw new Error(`Ungültiger Wert für ${name}.`);
    return x;
  };

  /* ---------- Bauteil und dessen Felddefinition ---------- */
  if (!istBauteil(q.bauteil)) throw new Error("Ungültiger Bauteiltyp.");
  const modul = bauteilModul(q.bauteil ?? STANDARD_BAUTEIL);

  /* ---------- Grundmaße: nur bekannte Felder, jeweils im Bereich ---------- */
  const masse: Record<string, number> = {};
  for (const f of alleMassfelder(modul))
    masse[f.schluessel] = num(q.masse?.[f.schluessel], f.min, f.max, f.label);
  q.masse = masse;

  /* ---------- Detailauswahlen: nur zulässige Optionen ---------- */
  const details: Record<string, string> = {};
  for (const f of modul.details) {
    const wert = String(q.details?.[f.schluessel] ?? "");
    details[f.schluessel] = f.optionen.some((o) => o.wert === wert) ? wert : f.standard;
  }
  q.details = details;

  /* ---------- Öffnungen ---------- */
  if (!Array.isArray(q.oeffnungen)) q.oeffnungen = [];
  if (q.oeffnungen.length > 20) throw new Error("Ungültige Öffnungsliste (max. 20).");
  if (!modul.hatOeffnungen) {
    q.oeffnungen = [];
  } else {
    const erlaubt = modul.oeffnungsTypen ?? ["fenster", "tuer", "aussparung"];
    q.oeffnungen = q.oeffnungen.map((o, i) => ({
      id: String(o.id ?? i),
      typ: erlaubt.includes(o.typ) ? o.typ : erlaubt[0],
      x: num(o.x, 0, 100, `Öffnung ${i + 1}: x`),
      /*
       * Eine Tür steht auf der Bauteilunterkante – das ist keine Eingabe,
       * sondern eine Eigenschaft der Tür. Die Oberfläche sperrt das Feld;
       * hier wird derselbe Wert erzwungen, damit auch ein von Hand
       * zusammengebauter Link keine schwebende Tür erzeugt (die Brüstungs-
       * zulage darunter würde sonst Stahl ausweisen, der nie gebraucht wird).
       */
      y: o.typ === "tuer" ? 0 : num(o.y, 0, 100, `Öffnung ${i + 1}: y`),
      breite: num(o.breite, 0.1, 20, `Öffnung ${i + 1}: Breite`),
      hoehe: num(o.hoehe, 0.1, 20, `Öffnung ${i + 1}: Höhe`),
    }));
  }

  /* ---------- Bautechnische Parameter ---------- */
  // Das Regelwerk bestimmt die zulässigen Betonstahlsorten; eine Sorte, die
  // der Nationale Anhang nicht kennt, wird auf dessen Standardsorte gesetzt.
  const regelwerkId = istRegelwerk(q.parameter?.regelwerk)
    ? q.parameter.regelwerk
    : STANDARD_REGELWERK;
  const regelwerk = regelwerkVon(regelwerkId);
  const sorte = String(q.parameter?.stahlguete ?? "");
  q.parameter = {
    regelwerk: regelwerkId,
    betonklasse: String(q.parameter?.betonklasse ?? "C25/30"),
    expositionsklasse: String(q.parameter?.expositionsklasse ?? "XC2"),
    betondeckung: num(q.parameter?.betondeckung, 10, 80, "Betondeckung"),
    stahlguete: regelwerk.stahlsorten.some((x) => x.name === sorte)
      ? sorte
      : regelwerk.stahlsorten[0].name,
    lagen: q.parameter?.lagen === 1 ? 1 : 2,
    matte: String(q.parameter?.matte ?? "auto"),
    stababstand: num(q.parameter?.stababstand ?? 250, 100, 400, "Stababstand"),
    // Nur die angebotenen Stöße zulassen – ein frei gesetzter Wert könnte die
    // Mattenzahl beliebig nach unten rechnen.
    // Frei eintragbar, aber in Grenzen: Ein Stoß von 2 cm würde die
    // Mattenzahl beliebig kleinrechnen.
    mattenstoss: istMattenstoss(q.parameter?.mattenstoss)
      ? Math.round(Number(q.parameter.mattenstoss))
      : MATTEN_STOSS_STANDARD,
  };

  /* ---------- Stahlwahl je Bewehrungsstelle ---------- */
  // Nur Stellen, die es bei diesem Bauteil und diesen Details wirklich gibt,
  // und nur Werte, die auf eine Biegeliste dürfen.
  q.stahl = bereinigeWahlen(
    q.stahl,
    modul.stellen(q).map((s) => s.id)
  );
  if (Object.keys(q.stahl).length === 0) delete q.stahl;

  /* ---------- Firmendaten ---------- */
  const txt = (v: unknown, max = 120) => String(v ?? "").slice(0, max);
  q.firmendaten = {
    firma: txt(q.firmendaten?.firma),
    planersteller: txt(q.firmendaten?.planersteller),
    bauvorhaben: txt(q.firmendaten?.bauvorhaben),
    adresse: txt(q.firmendaten?.adresse),
    datum: txt(q.firmendaten?.datum, 20),
    logoDataUrl: q.firmendaten?.logoDataUrl,
  };

  return q;
}
