/**
 * Prüfung des hochgeladenen Firmenlogos.
 *
 * WARUM SERVERSEITIG GEPRÜFT WIRD
 * Die Oberfläche begrenzt die Dateigröße und setzt `accept="image/png,
 * image/jpeg"`. Beides ist ein Hinweis an den Browser, keine Sperre: Wer
 * die Anfrage selbst zusammenbaut, schickt, was er will. Geprüft werden
 * muss deshalb hier – und zwar der INHALT, nicht die Angabe des Absenders.
 *
 * WOVOR DAS SCHÜTZT
 * 1. Falsch deklarierte Bilder. Bisher entschied `logoDataUrl.includes("png")`
 *    darüber, ob pdf-lib das Bild als PNG oder als JPEG einbettet. Enthielten
 *    die Base64-Daten eines JPEGs zufällig die drei Buchstaben „png", ging es
 *    in den falschen Zweig. Jetzt entscheiden die Dateikennung am Anfang der
 *    Daten und sonst nichts.
 * 2. Bildbomben. pdf-lib dekodiert ein PNG beim Einbetten in rohe Bildpunkte:
 *    4 Byte je Punkt. Ein 20 000 × 20 000 großes PNG ist als Datei wenige
 *    hundert Kilobyte groß und belegt dekodiert 1,6 GB – die Funktion stirbt
 *    am Speicher, und zwar für alle gleichzeitigen Anfragen. Deshalb wird die
 *    Bildgröße aus dem Dateikopf gelesen und begrenzt, bevor irgendetwas
 *    dekodiert wird.
 * 3. Alles, was gar kein Bild ist.
 */

/** Größte zulässige Datenmenge des Logos [Byte] */
export const LOGO_MAX_BYTES = 500_000;
/** Größte zulässige Kantenlänge [Bildpunkte] */
export const LOGO_MAX_KANTE = 4000;
/** Größte zulässige Gesamtfläche [Bildpunkte] */
export const LOGO_MAX_PUNKTE = 8_000_000;

export type Logoart = "png" | "jpeg";

export interface Logo {
  art: Logoart;
  /** die unveränderte data-URL, wie sie ins PDF geht */
  dataUrl: string;
  breite: number;
  hoehe: number;
}

/** Bildmaße eines PNG aus dem IHDR-Kopf */
function pngMasse(b: Buffer): { breite: number; hoehe: number } | null {
  // 8 Byte Signatur, 4 Byte Länge, 4 Byte "IHDR", dann Breite und Höhe
  if (b.length < 24) return null;
  if (b.toString("latin1", 12, 16) !== "IHDR") return null;
  return { breite: b.readUInt32BE(16), hoehe: b.readUInt32BE(20) };
}

/**
 * Bildmaße eines JPEG: Die Marker werden der Reihe nach übersprungen, bis
 * ein Start-of-Frame kommt – dort stehen Höhe und Breite.
 */
function jpegMasse(b: Buffer): { breite: number; hoehe: number } | null {
  let i = 2; // die ersten zwei Byte sind FF D8
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    // Füllbytes
    if (marker === 0xff) {
      i++;
      continue;
    }
    // Start of Frame – alle Spielarten außer den Marker-Sonderfällen
    const istSOF =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    const laenge = b.readUInt16BE(i + 2);
    if (istSOF) return { hoehe: b.readUInt16BE(i + 5), breite: b.readUInt16BE(i + 7) };
    if (laenge < 2) return null;
    i += 2 + laenge;
  }
  return null;
}

/**
 * Prüft eine data-URL und gibt das Logo zurück – oder null mit Begründung.
 *
 * Es wird NICHTS repariert und nichts erraten: Was nicht eindeutig als
 * zulässiges Bild erkennbar ist, fällt weg. Ein fehlendes Logo ist ein
 * Schönheitsfehler, ein durchgelassenes Zufallsbyte ein Betriebsrisiko.
 */
export function pruefeLogo(roh: unknown): { logo: Logo | null; grund?: string } {
  if (roh === undefined || roh === null || roh === "") return { logo: null };
  if (typeof roh !== "string") return { logo: null, grund: "Logo ist kein Text." };
  if (roh.length > LOGO_MAX_BYTES * 2)
    return { logo: null, grund: "Logo ist zu groß." };

  const kopf = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(roh);
  if (!kopf)
    return { logo: null, grund: "Nur PNG oder JPEG als data-URL in Base64." };

  const art = kopf[1] as Logoart;
  let bytes: Buffer;
  try {
    bytes = Buffer.from(kopf[2], "base64");
  } catch {
    return { logo: null, grund: "Base64 lässt sich nicht lesen." };
  }
  if (bytes.length === 0) return { logo: null, grund: "Logo ist leer." };
  if (bytes.length > LOGO_MAX_BYTES)
    return { logo: null, grund: `Logo über ${LOGO_MAX_BYTES / 1000} kB.` };

  // Dateikennung muss zur Angabe passen – die Angabe allein zählt nicht.
  const istPng =
    bytes.length > 8 &&
    bytes[0] === 0x89 &&
    bytes.toString("latin1", 1, 4) === "PNG" &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  const istJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (art === "png" && !istPng)
    return { logo: null, grund: "Als PNG angegeben, ist aber keines." };
  if (art === "jpeg" && !istJpeg)
    return { logo: null, grund: "Als JPEG angegeben, ist aber keines." };

  const masse = art === "png" ? pngMasse(bytes) : jpegMasse(bytes);
  if (!masse) return { logo: null, grund: "Bildmaße nicht lesbar." };
  if (masse.breite < 1 || masse.hoehe < 1)
    return { logo: null, grund: "Bild ohne Ausdehnung." };
  if (masse.breite > LOGO_MAX_KANTE || masse.hoehe > LOGO_MAX_KANTE)
    return {
      logo: null,
      grund: `Bild über ${LOGO_MAX_KANTE} Punkte Kantenlänge (${masse.breite} × ${masse.hoehe}).`,
    };
  if (masse.breite * masse.hoehe > LOGO_MAX_PUNKTE)
    return { logo: null, grund: "Bild hat zu viele Bildpunkte." };

  return { logo: { art, dataUrl: roh, breite: masse.breite, hoehe: masse.hoehe } };
}
