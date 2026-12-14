/**
 * Stückliste-PDF (A4 hoch): exakte Aufschlüsselung aller Baustahlteile
 * mit Positionsnummer, Mini-Skizze, Abmessungen, Stückzahl und Gewicht –
 * inklusive Summenblock und Bestellhinweisen.
 */

import { RESERVE_TEXT, stahlBestellmenge } from "../bestellmenge";
import { PDFDocument } from "pdf-lib";
import { nachGruppen } from "../gruppen";
import { zeichneAbschnitte } from "./abschnittsgrafik";
import { Projekt, Ergebnis } from "../types";
import { bauteilModul } from "../bauteile";
import { regelwerkVon } from "../regelwerk";
import {
  Zeichner,
  Fonts,
  ladeFonts,
  listenKopf,
  mm,
  de,
  formSkizze,
  spaltenText,
  GRAU,
  HELLGRAU,
} from "./helpers";

const ZEILE_H = 15;
const START_Y = 250;
const ENDE_Y = 30;

export async function erzeugeStueckliste(
  projekt: Projekt,
  ergebnis: Ergebnis,
  /** Herkunftsvermerk (Code-Stand, Zahlungsreferenz) für den Blattfuß */
  /** Pflicht: Ohne Stempel liesse sich ein Blatt keiner Berechnung zuordnen */
  stempel: string,
  /** Längen aller Abschnitte und Index des hier gezeigten (bei geteilter Wand) */
  abschnitte?: { laengen: number[]; aktiv: number },
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("Stückliste – Bewehrungsrechner");
  const fonts: Fonts = await ladeFonts(doc);

  let seiteNr = 0;
  let z!: Zeichner;
  let y = 0;

  const spalten = [
    { x: 15, b: 11, t: "Pos." },
    { x: 26, b: 29, t: "Bezeichnung" },
    { x: 55, b: 32, t: "Skizze" },
    { x: 87, b: 27, t: "Abmessung [m]" },
    { x: 114, b: 12, t: "Stk." },
    { x: 126, b: 17, t: "kg/Stk." },
    { x: 143, b: 17, t: "kg ges." },
    { x: 160, b: 35, t: "Verwendung" },
  ];

  const kopfzeile = () => {
    z.rechteck(15, y - 2, 180, 7, { fuellung: HELLGRAU });
    for (const s of spalten) z.text(s.t, s.x + 1, y, 7, { fett: true });
    y -= ZEILE_H * 0.6;
  };

  /**
   * @param mitKopfzeile  false für eine Seite, auf der keine Positionszeilen
   *   mehr folgen (Summenblock): Eine Spaltenüberschrift ohne Zeilen darunter
   *   sieht nach einem Fehler aus.
   */
  const geteilt = !!abschnitte && abschnitte.laengen.length > 1;

  const neueSeite = async (mitKopfzeile = true) => {
    seiteNr++;
    const seite = doc.addPage([mm(210), mm(297)]);
    z = new Zeichner(seite, fonts);
    await listenKopf(
      doc,
      z,
      geteilt
        ? `STÜCKLISTE BAUSTAHL · ABSCHNITT ${abschnitte!.aktiv + 1} VON ${abschnitte!.laengen.length}`
        : "STÜCKLISTE BAUSTAHL",
      projekt.firmendaten,
      seiteNr,
    );
    z.text(
      `${bauteilModul(projekt.bauteil).masseText(projekt)} · ${projekt.parameter.stahlguete} · ${projekt.parameter.betonklasse} · ${regelwerkVon(projekt.parameter.regelwerk).normKurz}`,
      15,
      258,
      8,
      { farbe: GRAU },
    );
    y = START_Y;
    // Auf der ersten Seite die Abschnittsgrafik; sie beantwortet beim
    // Abhaken auf der Baustelle, welcher Abschnitt gerade in der Hand ist.
    if (geteilt && seiteNr === 1) {
      y -= zeichneAbschnitte(z, {
        laengen: abschnitte!.laengen,
        aktiv: abschnitte!.aktiv,
        x: 15,
        y: y - 8,
        breite: 180,
      });
      y -= 4;
    }
    if (mitKopfzeile) kopfzeile();
  };

  await neueSeite();

  /*
   * Die Positionen stehen nach Gruppen gegliedert: Flächenbewehrung,
   * Anschluss oben, Öffnung F1 und so weiter, jeweils mit Zwischensumme.
   * Auf der Baustelle wird in Anschlüssen gedacht, nicht in Positionsnummern –
   * und beim Abhaken sieht man so sofort, ob eine Gruppe vollständig geliefert
   * wurde. Die Positionsnummern laufen trotzdem durch, damit der Baustahl-
   * händler eindeutige Nummern bekommt.
   */
  for (const gruppe of nachGruppen(ergebnis.positionen)) {
    // Eine Überschrift darf nicht allein am Seitenfuß stehen; es muss
    // mindestens eine Positionszeile darunter passen.
    if (y < ENDE_Y + ZEILE_H + 10) await neueSeite();
    // Nummer vor der Überschrift: Die Positionen darunter heißen "2.1",
    // "2.2" – die Gruppennummer ist der gemeinsame Teil davon.
    z.text(`${gruppe.nummer} · ${gruppe.name.toUpperCase()}`, 15, y - 4, 8, {
      fett: true,
    });
    z.text(`${de(gruppe.gewicht, 1)} kg · ${gruppe.anteil} %`, 195, y - 4, 8, {
      ausrichtung: "rechts",
      farbe: GRAU,
    });
    y -= 8;
    z.linie(15, y + 1, 195, y + 1, 0.4, GRAU);

    for (const p of gruppe.positionen) {
      if (y < ENDE_Y + ZEILE_H) await neueSeite();
      const bez =
        p.art === "matte"
          ? `Matte ${p.bezeichnung}`
          : `Stab ${p.bezeichnung} ${p.form === "gerade" || p.form === "schraegstab" ? "" : "gebogen"}`;
      const abm =
        p.art === "matte"
          ? `${de(p.laenge)} × ${de(p.breite ?? 0)}`
          : p.segmente && p.segmente.length > 1
            ? p.segmente.map((s) => de(s)).join(" / ")
            : `L = ${de(p.laenge)}`;
      z.text(p.nr, spalten[0].x + 1, y - 5.5, 8, { fett: true });
      // Die Textspalten werden auf ihre Breite gebracht: Ein Rechteckbügel
      // liefert fünf Schenkelmaße, die sonst in die Stückzahl hineinliefen.
      spaltenText(z, bez, spalten[1].x + 1, y - 5.5, spalten[1].b - 2, 7.5);
      formSkizze(
        z,
        p,
        spalten[2].x + 1,
        y - ZEILE_H + 3,
        spalten[2].b - 4,
        ZEILE_H - 5,
      );
      spaltenText(z, abm, spalten[3].x + 1, y - 5.5, spalten[3].b - 2, 7.5);
      z.text(String(p.stueck), spalten[4].x + 1, y - 5.5, 8);
      z.text(de(p.gewichtJeStueck), spalten[5].x + 1, y - 5.5, 8);
      z.text(de(p.gewichtGesamt, 1), spalten[6].x + 1, y - 5.5, 8, {
        fett: true,
      });
      // Kurzform (1–3 Wörter) – der vollständige Text steht in der Biegeliste
      spaltenText(z, p.kurz, spalten[7].x + 1, y - 5.5, spalten[7].b - 1, 7, {
        farbe: GRAU,
      });
      z.linie(15, y - ZEILE_H + 1, 195, y - ZEILE_H + 1, 0.2, GRAU);
      y -= ZEILE_H;
    }
    // Luft zwischen zwei Gruppen
    y -= 3;
  }

  /* ---------- Summenblock: Stahl und Beton ---------- */
  // Beide Blöcke gehören zusammen – sie sagen, was zu bestellen ist. Der
  // Platz für beide wird deshalb VOR dem ersten geprüft, damit nicht der
  // Beton allein auf eine neue Seite rutscht.
  if (y < ENDE_Y + 72) await neueSeite(false);
  y -= 4;
  z.linie(15, y, 195, y, 0.6);
  y -= 7;
  z.rechteck(15, y - 14, 180, 20, { fuellung: HELLGRAU });
  z.text(`Lagermatten: ${de(ergebnis.mattenGewicht, 1)} kg`, 18, y, 9);
  z.text(`Stabstahl: ${de(ergebnis.stabstahlGewicht, 1)} kg`, 78, y, 9);
  z.text(`GESAMT: ${de(ergebnis.gesamtgewicht, 1)} kg`, 138, y, 10, {
    fett: true,
  });
  y -= 6;
  z.text(
    `empfohlene Bestellmenge ${RESERVE_TEXT}: ` +
      `${de(stahlBestellmenge(ergebnis.gesamtgewicht), 0)} kg`,
    18,
    y,
    8,
    { farbe: GRAU },
  );

  /* ---------- Betonmenge ---------- */
  // Steht bewusst direkt unter dem Stahl: Beides wird in einem Zug bestellt.
  y -= 14;
  z.rechteck(15, y - 14, 180, 20, { fuellung: HELLGRAU });
  z.text(`Beton netto: ${de(ergebnis.beton.volumen)} m³`, 18, y, 9);
  z.text(`Eigengewicht: ${de(ergebnis.beton.gewicht)} t`, 78, y, 9);
  z.text(`BESTELLMENGE: ${de(ergebnis.beton.bestellmenge)} m³`, 138, y, 10, {
    fett: true,
  });
  y -= 6;
  z.text(
    `${projekt.parameter.betonklasse} · Bewehrungsgrad ${ergebnis.beton.bewehrungsgrad} kg/m³ · ` +
      `Bestellmenge inkl. 5 % Zuschlag, aufgerundet`,
    18,
    y,
    8,
    { farbe: GRAU },
  );
  y -= 6;
  z.text(
    "Betonmenge ist das Bauteilvolumen netto (Öffnungen abgezogen). Nicht enthalten: Sauberkeitsschicht, " +
      "Überprofil der Schalung, Reste in Pumpe und Leitung.",
    18,
    y,
    6.5,
    { farbe: GRAU },
  );

  y -= 10;
  z.text(
    "Gewichte gerundet. Mengenermittlung ohne statische Bemessung - vor Bestellung durch Tragwerksplaner:in freigeben.",
    15,
    y,
    6.5,
    { farbe: GRAU },
  );
  if (stempel) z.text(stempel, 15, y - 4, 5.5, { farbe: GRAU });

  return doc.save();
}
