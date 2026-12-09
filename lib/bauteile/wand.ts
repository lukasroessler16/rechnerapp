/**
 * Bauteil: Stahlbetonwand (Ansicht).
 *
 * Bewehrung:
 *  – Flächenbewehrung aus Lagermatten, Mindestbewehrung nach EC2 9.6:
 *      vertikal   As,vmin = 0,002 · Ac
 *      horizontal As,hmin = max(0,25 · As,vmin ; 0,001 · Ac)
 *  – konstruktive Anschlüsse an den vier Rändern je nach gewähltem Detail
 *  – Öffnungsverstärkungen: Sturz-, Brüstungs- und Laibungszulagen sowie
 *    Schrägstäbe an den einspringenden Ecken (Rissbreitenbegrenzung)
 */

import { Kennwerte, Pruefmeldung, Projekt } from "../types";
import { uebergreifung } from "../normdaten";
import { Ansicht, Bauteilmodul, Kontext } from "./typen";
import {
  anschlusseisen,
  flaechenAnsicht,
  flaechenbewehrung,
  oeffnungsMarke,
  randeinfassung,
  stossEisen,
  stueckImRaster,
  STELLE,
  abstandKurz,
  zahl,
} from "./helfer";

/** Klartext der Detailauswahlen – für Plan und Skizze */
const NAMEN: Record<string, string> = {
  bodenplatte: "Anschluss Bodenplatte",
  streifenfundament: "Anschluss Streifenfundament",
  decke_unter: "Anschluss Decke unten",
  decke_beid_ende: "Decke beidseits, Wand endet",
  decke_beid_weiter: "Decke beidseits, Wand läuft weiter",
  decke_links_ende: "Decke nur links, Wand endet",
  decke_links_weiter: "Decke nur links, Wand läuft weiter",
  decke_rechts_ende: "Decke nur rechts, Wand endet",
  decke_rechts_weiter: "Decke nur rechts, Wand läuft weiter",
  decke_ueber: "Anschluss Decke oben (Wand endet)",
  decke_durch: "Decke beidseits, Wand läuft weiter",
  decke_links: "Decke nur links, Wand läuft weiter",
  decke_rechts: "Decke nur rechts, Wand läuft weiter",
  wand_weiter: "Wand läuft weiter (Arbeitsfuge)",
  ecke: "Eckausbildung",
  ecke_vorne: "Ecke nach vorne",
  ecke_hinten: "Ecke nach hinten",
  abzweig_vorne: "Wand läuft weiter, Abzweig nach vorne",
  abzweig_hinten: "Wand läuft weiter, Abzweig nach hinten",
  wandstoss: "Wandstoß",
  stoss_vorne: "T-Stoß nach vorne",
  stoss_hinten: "T-Stoß nach hinten",
  kreuz: "Kreuzstoß",
  frei: "freier Rand (Steckbügel)",
};

/** Bezeichnung des unteren Anschlusses in den Hinweisen */
const UNTEN_TEXT: Record<string, string> = {
  bodenplatte: "Bodenplatte",
  streifenfundament: "Streifenfundament",
  decke_unter: "Decke unten",
};

/** Richtungszusatz für Verwendungstexte auf Plan und Liste */
const RICHTUNG: Record<string, string> = {
  ecke_vorne: " nach vorne",
  ecke_hinten: " nach hinten",
  stoss_vorne: " nach vorne",
  stoss_hinten: " nach hinten",
  abzweig_vorne: " nach vorne",
  abzweig_hinten: " nach hinten",
};

/**
 * Anschluss oben.
 *
 * Zwei Fragen in einer Liste: Wohin läuft die Decke (beidseits, nur links,
 * nur rechts), und endet die Wand unter der Decke oder läuft sie darüber
 * weiter? Für die Stahlmenge zählt beides, aber unterschiedlich:
 *
 * – Endet die Wand, biegen ihre senkrechten Stäbe in die Decke ab. Wie viele
 *   das sind, hängt nicht davon ab, wohin die Decke läuft – die Richtung
 *   steht nur im Bild und im Plan.
 * – Läuft die Wand weiter, müssen die Stäbe mit voller Übergreifung durch
 *   die Decke gestoßen werden, und zusätzlich braucht es Anschlusseisen für
 *   die Decke – je Seite, auf der sie weitergeht. Dort ändert die Richtung
 *   also die Menge.
 *
 * Die Werte „decke_ueber", „decke_durch", „decke_links" und „decke_rechts"
 * sind die Vorgänger dieser Auswahl. Sie werden nicht mehr angeboten,
 * bleiben aber gültig und rechnen unverändert – ein bezahlter Link von
 * damals muss dieselben Dokumente ergeben.
 */
const OBEN_OPTIONEN = [
  { wert: "decke_beid_ende", titel: "Decke beidseits, Wand endet", bildId: "decke_beid_ende" },
  {
    wert: "decke_beid_weiter",
    titel: "Decke beidseits, Wand läuft weiter",
    bildId: "decke_beid_weiter",
  },
  { wert: "decke_links_ende", titel: "Decke nur links, Wand endet", bildId: "decke_links_ende" },
  {
    wert: "decke_links_weiter",
    titel: "Decke nur links, Wand läuft weiter",
    bildId: "decke_links_weiter",
  },
  { wert: "decke_rechts_ende", titel: "Decke nur rechts, Wand endet", bildId: "decke_rechts_ende" },
  {
    wert: "decke_rechts_weiter",
    titel: "Decke nur rechts, Wand läuft weiter",
    bildId: "decke_rechts_weiter",
  },
  { wert: "wand_weiter", titel: "Wand läuft weiter (Arbeitsfuge)", bildId: "wand_weiter_oben" },
  { wert: "frei", titel: "freier oberer Rand (Attika o. Ä.)", bildId: "rand_oben" },
  { wert: "decke_ueber", titel: "Deckenanschluss oben", bildId: "decke_beid_ende", veraltet: true },
  {
    wert: "decke_durch",
    titel: "Decke beidseits, Wand läuft weiter",
    bildId: "decke_beid_weiter",
    veraltet: true,
  },
  { wert: "decke_links", titel: "Decke nur links", bildId: "decke_links_weiter", veraltet: true },
  { wert: "decke_rechts", titel: "Decke nur rechts", bildId: "decke_rechts_weiter", veraltet: true },
];

/**
 * Anschluss an einem seitlichen Wandende.
 *
 * Die Bilder zeigen die Wand in der Draufsicht; „vorne" ist die Seite, von
 * der aus die Ansicht gezeichnet ist, „hinten" die abgewandte. Für die
 * Stahlmenge ist die Richtung gleichgültig – für den, der die Ecke schalt,
 * ist sie es nicht, und deshalb steht sie im Plan.
 *
 * Unterschieden wird danach, WIE die Wandbewehrung am Ende verankert ist:
 *   Ecke      – die Wand dreht ab, die Eisen werden abgewinkelt geführt.
 *   T-Stoß    – die Wand stößt an eine bestehende Querwand: gerade
 *               Stoßeisen mit voller Übergreifungslänge.
 *   Kreuzstoß – wie der T-Stoß, nur läuft die Querwand nach beiden Seiten
 *               durch. Für die geplante Wand ändert das nichts: Ihre Eisen
 *               enden so oder so im Knoten.
 *   Abzweig   – die geplante Wand läuft weiter, und eine Wand zweigt ab.
 *               Dann kommen zu den Stoßeisen die Anschlusseisen für die
 *               abzweigende Wand.
 *
 * Für die linke und die rechte Wandseite ist es dieselbe Auswahl, nur mit
 * gespiegelten Bildern (`l_…` / `r_…`).
 */
const seitenOptionen = (s: "l" | "r") => [
  { wert: "ecke_vorne", titel: "Ecke nach vorne", bildId: `${s}_ecke_vorne` },
  { wert: "ecke_hinten", titel: "Ecke nach hinten", bildId: `${s}_ecke_hinten` },
  { wert: "stoss_vorne", titel: "T-Stoß nach vorne", bildId: `${s}_stoss_vorne` },
  { wert: "stoss_hinten", titel: "T-Stoß nach hinten", bildId: `${s}_stoss_hinten` },
  { wert: "kreuz", titel: "Kreuzstoß (Querwand läuft durch)", bildId: `${s}_kreuz` },
  {
    wert: "abzweig_vorne",
    titel: "Wand läuft weiter, Abzweig nach vorne",
    bildId: `${s}_abzweig_vorne`,
  },
  {
    wert: "abzweig_hinten",
    titel: "Wand läuft weiter, Abzweig nach hinten",
    bildId: `${s}_abzweig_hinten`,
  },
  { wert: "wand_weiter", titel: "Wand läuft weiter (bestehende Wand)", bildId: `${s}_weiter` },
  { wert: "frei", titel: "freies Wandende", bildId: `${s}_frei` },
  { wert: "ecke", titel: "Eckausbildung", bildId: "ecke", veraltet: true },
  { wert: "wandstoss", titel: "Wandstoß (T-Anschluss)", bildId: "wandstoss", veraltet: true },
];

/** Ecke: die Wand dreht ab und wird abgewinkelt bewehrt */
const istEcke = (art: string) => art === "ecke" || art.startsWith("ecke_");
/** T- oder Kreuzstoß an eine querlaufende Wand: gerade Stoßeisen */
const istTStoss = (art: string) =>
  art === "wandstoss" || art === "kreuz" || art.startsWith("stoss_");
/** Die Wand läuft weiter, eine Wand zweigt ab */
const istAbzweig = (art: string) => art.startsWith("abzweig_");

/** Deckenanschluss oben, über dem die Wand weiterläuft – mit Richtung */
const DECKE_SEITEN: Record<string, ("links" | "rechts")[]> = {
  decke_beid_weiter: ["links", "rechts"],
  decke_links_weiter: ["links"],
  decke_rechts_weiter: ["rechts"],
  decke_durch: ["links", "rechts"],
  decke_links: ["links"],
  decke_rechts: ["rechts"],
};

/** Deckenanschluss oben, unter dem die Wand endet */
const DECKE_ENDE = new Set([
  "decke_beid_ende",
  "decke_links_ende",
  "decke_rechts_ende",
  "decke_ueber",
]);

export const wand: Bauteilmodul = {
  id: "wand",
  name: "Wand",
  beschreibung: "Stahlbetonwand mit Fenster-/Türöffnungen",
  kategorie: "waende",
  bildId: "icon_wand",
  hatOeffnungen: true,
  // Lange Wände werden in Betonierabschnitte geteilt – siehe lib/abschnitte.ts
  teilbar: true,
  abschnitt: {
    // Höhe und Dicke gehören der ganzen Wand, nicht dem einzelnen Abschnitt.
    gemeinsameMasse: ["hoehe", "dicke"],
    // An der Fuge zwischen zwei Abschnitten läuft die Wand weiter – das ist
    // keine Wahl, sondern das, was eine Teilung bedeutet.
    fuge: { vorher: "links", nachher: "rechts", wert: "wand_weiter" },
  },
  flaechenbewehrt: true,
  oeffnungsTypen: ["fenster", "tuer", "aussparung"],
  detailTitel: "Anschlussdetails",
  detailHilfe:
    "Wie schließt die Wand an angrenzende Bauteile an? Bild anklicken, das zutrifft. " +
    "Die geplante Wand ist in den Bildern blau hervorgehoben, angrenzende Bauteile " +
    "liegen blass dahinter; Bewehrung ist orange. „Vorne\u201c heißt zur Ansichtsseite hin, " +
    "„hinten\u201c von ihr weg.",
  planinhalt: "Bewehrungsplan Wand (Ansicht)",

  masse: [
    { schluessel: "laenge", label: "Länge", einheit: "m", min: 0.5, max: 100, standard: 5.0 },
    { schluessel: "hoehe", label: "Höhe", einheit: "m", min: 0.5, max: 100, standard: 2.75 },
    {
      schluessel: "dicke",
      label: "Dicke",
      einheit: "cm",
      min: 0.08,
      max: 1.0,
      schritt: 1,
      standard: 0.25,
      hinweis: "üblich: 20–30 cm",
    },
  ],

  details: [
    {
      schluessel: "unten",
      label: "Anschluss unten",
      standard: "bodenplatte",
      optionen: [
        { wert: "bodenplatte", titel: "Bodenplatte", bildId: "bodenplatte" },
        { wert: "streifenfundament", titel: "Streifenfundament", bildId: "streifenfundament" },
        { wert: "decke_unter", titel: "Decke (Wand steht auf Decke)", bildId: "decke_unter" },
        { wert: "frei", titel: "frei / ohne Anschluss", bildId: "rand_unten" },
      ],
    },
    {
      schluessel: "oben",
      label: "Anschluss oben",
      standard: "decke_beid_ende",
      optionen: OBEN_OPTIONEN,
    },
    {
      schluessel: "links",
      label: "Anschluss links",
      standard: "ecke_vorne",
      optionen: seitenOptionen("l"),
    },
    {
      schluessel: "rechts",
      label: "Anschluss rechts",
      standard: "ecke_vorne",
      optionen: seitenOptionen("r"),
    },
  ],

  masseText: (p) =>
    `Wand ${zahl(p.masse.laenge)} × ${zahl(p.masse.hoehe)} × ${zahl(p.masse.dicke)} m`,

  /** Wandscheibe abzüglich aller Fenster, Türen und Aussparungen */
  betonvolumen: (p) => {
    const brutto = p.masse.laenge * p.masse.hoehe * p.masse.dicke;
    const loecher = p.oeffnungen.reduce(
      (summe, o) => summe + o.breite * o.hoehe * p.masse.dicke,
      0
    );
    return Math.max(0, brutto - loecher);
  },

  zeichnung(projekt: Projekt): Ansicht[] {
    const a = flaechenAnsicht(projekt, {
      id: "ansicht",
      titel: "Wandansicht",
      fuss: `d = ${zahl(projekt.masse.dicke)} m`,
    });
    const d = projekt.details;
    a.randtexte = [
      { seite: "unten", text: NAMEN[d.unten] ?? "" },
      { seite: "oben", text: NAMEN[d.oben] ?? "" },
      { seite: "links", text: NAMEN[d.links] ?? "" },
      { seite: "rechts", text: NAMEN[d.rechts] ?? "" },
    ];
    return [a];
  },

  oeffnungsHinweise(projekt, i) {
    const o = projekt.oeffnungen[i];
    const details: string[] = [];
    const reichtBisOben = o.y + o.hoehe >= projekt.masse.hoehe - 0.01;
    if (!reichtBisOben) details.push("Sturzbewehrung (Zulage über Öffnung)");
    if (o.y > 0.01) details.push("Brüstungszulage (unter Öffnung)");
    details.push("Seitliche Randzulagen");
    details.push("Schrägstäbe an den Öffnungsecken (Rissbreitenbegrenzung)");
    if (o.breite > 2.0)
      details.push("⚠ Sturz > 2,0 m: gesonderte statische Bemessung erforderlich");
    return details;
  },

  /**
   * Die Stellen, an denen die Wand Bewehrung bekommt.
   *
   * Welche es sind, hängt vom gewählten Anschluss ab: Ein freier Rand bekommt
   * Steckbügel, ein Deckenanschluss Anschlusseisen, eine Arbeitsfuge
   * Stoßeisen. Jede Öffnung kommt als eigene Stelle dazu. Die Kennungen sind
   * dieselben, die bewehrung() unten über k.s.gruppe() setzt.
   */
  stellen(projekt: Projekt) {
    const d = projekt.details;
    const stellen = [
      STELLE.flaeche(
        projekt,
        "Flächenbewehrung",
        "Die Bewehrung der Wandfläche selbst – als Lagermatten oder als Stabstahl in beiden Richtungen."
      ),
    ];

    /*
     * Unten gibt es nur dann etwas zu wählen, wenn der untere Rand frei ist:
     * Die Anschlusseisen in Bodenplatte oder Fundament gehören dem Bauteil
     * darunter und werden dort gerechnet (siehe bewehrung()).
     */
    if (d.unten === "frei")
      stellen.push(
        STELLE.rand(
          "unten",
          "Anschluss unten",
          "Freier unterer Rand: Steckbügel fassen die Bewehrung ein."
        )
      );

    stellen.push(
      DECKE_ENDE.has(d.oben)
        ? STELLE.anschluss(projekt, "oben", "Anschluss oben", "Anschlusseisen in die aufgehende Decke, abgewinkelt, je Lage.")
        : DECKE_SEITEN[d.oben]
          ? STELLE.anschluss(
              projekt,
              "oben",
              "Anschluss oben",
              "Die Wand läuft über die Decke weiter: gerade Stoßeisen mit voller " +
                "Übergreifungslänge, dazu Anschlusseisen für die Decke auf der Seite, " +
                "auf der sie weitergeht."
            )
          : d.oben === "wand_weiter"
            ? STELLE.anschluss(projekt, "oben", "Anschluss oben", "Arbeitsfuge: gerade Stoßeisen mit voller Übergreifungslänge.")
            : STELLE.rand("oben", "Anschluss oben", "Freier oberer Rand (Attika): Steckbügel fassen die Bewehrung ein.")
    );

    for (const seite of ["links", "rechts"] as const) {
      const titel = seite === "links" ? "Anschluss links" : "Anschluss rechts";
      const art = d[seite];
      stellen.push(
        istEcke(art)
          ? STELLE.anschluss(projekt, seite, titel, "Eckausbildung: abgewinkelte Eckwinkel über die Wandhöhe, je Lage.")
          : istAbzweig(art)
            ? STELLE.anschluss(
                projekt,
                seite,
                titel,
                "Die Wand läuft weiter: gerade Stoßeisen mit voller Übergreifungslänge, " +
                  "dazu abgewinkelte Anschlusseisen für die abzweigende Wand."
              )
            : istTStoss(art) || art === "wand_weiter"
              ? STELLE.anschluss(projekt, seite, titel, "Gerade Stoßeisen mit voller Übergreifungslänge über die Wandhöhe.")
              : STELLE.rand(seite, titel, "Freies Wandende: Steckbügel fassen die Bewehrung ein.")
      );
    }

    projekt.oeffnungen.forEach((o, i) => {
      const marke = oeffnungsMarke(o, i);
      stellen.push(
        STELLE.oeffnung(
          `oef:${o.id}`,
          `Öffnung ${marke}`,
          "Zulagen über und unter der Öffnung, seitliche Zulagen und Schrägstäbe an den Ecken."
        )
      );
    });

    return stellen;
  },

  bewehrung(k: Kontext): Kennwerte {
    const { masse, oeffnungen, details } = k.projekt;
    const dickeCm = masse.dicke * 100;
    const ac = dickeCm * 100; // Ac je laufendem Meter [cm²/m]

    /* ---- 1) Mindestbewehrung EC2 9.6, Faktor je Nationalem Anhang ---- */
    // Österreich (Empfehlung des EC2): 0,002 · Ac · Deutschland: 0,0015 · Ac
    const asVminGesamt = k.regelwerk.wandVertikalFaktor * ac;
    const asHminGesamt = Math.max(0.25 * asVminGesamt, 0.001 * ac);
    const asMinHaupt = asVminGesamt / k.lagen;
    const asMinQuer = asHminGesamt / k.lagen;

    /* ---- 2) Flächenbewehrung ---- */
    k.s.gruppe("Flächenbewehrung", "flaeche");
    const flaecheBrutto = masse.laenge * masse.hoehe;
    const flaecheNetto = Math.max(
      0,
      flaecheBrutto - oeffnungen.reduce((a, o) => a + o.breite * o.hoehe, 0)
    );
    // Q-Matten tragen in beide Richtungen gleich → maßgebend ist das Maximum
    const asErf = Math.max(asMinHaupt, asMinQuer);
    const flaeche = flaechenbewehrung(k, {
      asErf,
      flaeche: flaecheNetto,
      laenge: masse.laenge,
      hoehe: masse.hoehe,
      verwendung: `Flächenbewehrung Wand, ${k.lagen}-lagig`,
      kurz: "Fläche Wand",
    });

    /* ---- 3) Anschlüsse an den Rändern ---- */
    k.s.gruppe("Anschluss unten", "unten");
    if (details.unten === "frei") {
      k.hinweise.push("⚠ Wand ohne unteren Anschluss – Lagesicherheit statisch klären.");
      randeinfassung(k, masse.laenge, "unten", masse.dicke);
    } else {
      /*
       * Die Anschlusseisen zwischen Gründung und Wand stehen in der Liste des
       * Bauteils DARUNTER, nicht hier. Auf der Baustelle werden sie mit der
       * Bodenplatte bzw. dem Fundament eingelegt, lange bevor die Wand
       * betoniert wird – und wer beide Listen kauft, soll sie nicht zweimal
       * bestellen. Dieselbe Regel gilt dort umgekehrt: Das Fundament rechnet
       * sie mit (siehe lib/bauteile/streifenfundament.ts).
       */
      k.hinweise.push(
        `Die Anschlusseisen zwischen ${UNTEN_TEXT[details.unten] ?? "Gründung"} und Wand ` +
          "sind Teil des Bauteils darunter und in dieser Liste bewusst nicht " +
          "enthalten, damit sie nicht doppelt bestellt werden. Sie müssen vor dem " +
          "Betonieren der Gründung eingelegt werden."
      );
    }

    k.s.gruppe("Anschluss oben", "oben");
    const deckeSeiten = DECKE_SEITEN[details.oben];
    if (DECKE_ENDE.has(details.oben)) {
      /*
       * Die Wand endet unter der Decke: Ihre senkrechten Stäbe biegen in die
       * Decke ab. Wie viele das sind, hängt nicht davon ab, wohin die Decke
       * läuft – die Richtung steht nur im Bild und im Plan.
       */
      anschlusseisen(k, masse.laenge, "Decke oben", "Anschluss oben");
    } else if (deckeSeiten) {
      /*
       * Wand – Decke – Wand: Die senkrechte Bewehrung muss durch die Decke
       * hindurch gestoßen werden, sonst endet die Wand statisch an der
       * Decke. Dazu kommen die Anschlusseisen für die Decke – aber nur auf
       * der Seite, auf der sie tatsächlich weitergeht.
       */
      stossEisen(k, masse.laenge, "Wand über der Decke", "Stoß oben");
      for (const s of deckeSeiten)
        anschlusseisen(k, masse.laenge, `Decke ${s}`, `Decke ${s}`);
      k.hinweise.push(
        "Die Wand läuft über die Decke weiter: Die senkrechten Stoßeisen müssen mit " +
          "voller Übergreifungslänge beidseits der Decke liegen. Die Anschlusseisen für " +
          "die Decke sind je Bewehrungslage im gewählten Raster gerechnet; die " +
          "Deckenbewehrung selbst gehört zum Bauteil Decke."
      );
    } else if (details.oben === "wand_weiter") {
      stossEisen(k, masse.laenge, "Wand oben", "Stoß oben");
    } else {
      randeinfassung(k, masse.laenge, "oben", masse.dicke);
    }

    /** Seiten, an denen die Wand über eine Arbeitsfuge weiterläuft */
    const seitlicheFugen: string[] = [];
    for (const seite of ["links", "rechts"] as const) {
      k.s.gruppe(seite === "links" ? "Anschluss links" : "Anschluss rechts", seite);
      const art = details[seite];
      if (istEcke(art)) {
        const w = k.stahl();
        k.s.stab(
          w.durchmesser,
          "winkel",
          [0.8, 0.8],
          stueckImRaster(masse.hoehe, w.abstand) * k.lagen,
          `Eckausbildung ${seite}${RICHTUNG[art] ?? ""} ` +
            `(Eckwinkel Ø${w.durchmesser}/${abstandKurz(w.abstand)})`,
          `Ecke ${seite}`
        );
      } else if (istTStoss(art)) {
        stossEisen(k, masse.hoehe, `Wandstoß ${seite}${RICHTUNG[art] ?? ""}`, `Stoß ${seite}`);
      } else if (istAbzweig(art)) {
        /*
         * Die geplante Wand läuft weiter, und eine Wand zweigt ab. Beides
         * braucht Stahl: der Stoß der eigenen Bewehrung über die Arbeitsfuge
         * und die Anschlusseisen, die später in die abzweigende Wand ragen.
         * Letztere stehen hier und nicht beim abzweigenden Bauteil – sie
         * werden eingelegt, bevor DIESE Wand betoniert wird.
         */
        stossEisen(
          k,
          masse.hoehe,
          `Anschluss an bestehende Wand ${seite}`,
          `Anschluss ${seite}`
        );
        anschlusseisen(
          k,
          masse.hoehe,
          `abzweigende Wand ${seite}${RICHTUNG[art] ?? ""}`,
          `Abzweig ${seite}`
        );
        seitlicheFugen.push(seite);
      } else if (art === "wand_weiter") {
        // Die Wand setzt sich jenseits einer Arbeitsfuge fort. Gerechnet wird
        // die konservative, auf der Baustelle übliche Lösung: Anschlusseisen
        // im gewählten Raster, die mit voller Übergreifungslänge beidseits
        // der Fuge liegen.
        stossEisen(
          k,
          masse.hoehe,
          `Anschluss an bestehende Wand ${seite}`,
          `Anschluss ${seite}`
        );
        seitlicheFugen.push(seite);
      } else {
        // "frei" – und alles Unbekannte, damit ein Rand nie unbewehrt bleibt
        randeinfassung(k, masse.hoehe, seite, masse.dicke);
      }
    }

    if (seitlicheFugen.length > 0) {
      k.hinweise.push(
        `Anschluss an bestehende Wand (${seitlicheFugen.join(" und ")}): Die Arbeitsfuge ist rau ` +
          "auszubilden und zu säubern; die Anschlusseisen müssen in beiden Wandabschnitten mit " +
          "voller Übergreifungslänge liegen. Ist der Nachbarabschnitt bereits betoniert und ragen " +
          "keine Eisen heraus, ist die Bewehrung nachträglich einzubohren – dafür ist ein System " +
          "mit bauaufsichtlicher Zulassung und der Nachweis der Verankerungstiefe erforderlich."
      );
    }

    /* ---- 4) Öffnungsverstärkungen ---- */
    oeffnungen.forEach((o, i) => {
      const nr = i + 1;
      const marke = oeffnungsMarke(o, i);
      k.s.gruppe(`Öffnung ${marke}`, `oef:${o.id}`);
      // Durchmesser je Öffnung wählbar; die Verankerungslänge folgt ihm,
      // sonst läge ein Ø16 mit der Verankerung eines Ø12 im Beton.
      const w = k.stahl();
      const ls = uebergreifung(w.durchmesser);
      const reichtBisOben = o.y + o.hoehe >= masse.hoehe - 0.01;
      const hatBruestung = o.y > 0.01;

      if (!reichtBisOben)
        k.s.stab(w.durchmesser, "gerade", [o.breite + 2 * ls], 2 * k.lagen,
          `Sturzzulage Öffnung ${nr} (${marke})`, `Sturz ${marke}`);
      if (hatBruestung)
        k.s.stab(w.durchmesser, "gerade", [o.breite + 2 * ls], 2 * k.lagen,
          `Brüstungszulage Öffnung ${nr} (${marke})`, `Brüstung ${marke}`);
      k.s.stab(w.durchmesser, "gerade", [o.hoehe + 2 * ls], 2 * k.lagen,
        `Seitliche Zulage Öffnung ${nr} (${marke})`, `Laibung ${marke}`);

      // Schrägstäbe nur an echten einspringenden Ecken
      const ecken = (reichtBisOben ? 0 : 2) + (hatBruestung ? 2 : 0);
      if (ecken > 0)
        k.s.stab(w.durchmesser, "schraegstab", [1.0], ecken * k.lagen,
          `Schrägstäbe Öffnung ${nr} (${marke})`, `Diagonal ${marke}`);

      if (o.breite > 2.0)
        k.hinweise.push(
          `⚠ Öffnung ${nr}: Sturzbreite ${zahl(o.breite)} m > 2,0 m – Sturz gesondert statisch bemessen (ggf. Fertigteil-/Balkensturz).`
        );
    });

    /* ---- 5) Bauteilbezogene Hinweise ---- */
    if (masse.dicke < 0.15 && k.lagen === 2)
      k.hinweise.push(
        "⚠ Wanddicke < 15 cm: zweilagige Bewehrung ist schwer einbaubar – einlagig mittig prüfen."
      );
    if (masse.dicke >= 0.2 && k.lagen === 1)
      k.hinweise.push("Hinweis: Ab d ≥ 20 cm ist beidseitige (zweilagige) Bewehrung üblich.");
    k.hinweise.push(k.regelwerk.wandHinweis);

    return {
      ac,
      asMinHaupt: Math.round(asMinHaupt * 100) / 100,
      asMinQuer: Math.round(asMinQuer * 100) / 100,
      gewaehlteMatte: flaeche.bezeichnung,
      asVorhanden: flaeche.asVorhanden,
      cnom: k.cnom,
      flaecheNetto: Math.round(flaecheNetto * 100) / 100,
      hauptLabel: "erforderlich (As,min je Lage)",
      hauptEinheit: "cm²/m",
      wahlLabel: flaeche.label,
      flaecheLabel: "Bewehrungsfläche netto",
    };
  },

  pruefe(): Pruefmeldung[] {
    return [];
  },
};
