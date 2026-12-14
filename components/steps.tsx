"use client";

/**
 * Eingabeschritte des Wizards.
 *
 * Die Schritte 1–4 sind vollständig registergesteuert: Welche Maßfelder und
 * welche Detailauswahlen es gibt, sagt das Bauteilmodul (lib/bauteile/).
 * Ein neues Bauteil erscheint dadurch automatisch in der Bauteilwahl und
 * bringt seine eigenen Eingabefelder mit – hier ist dafür nichts zu ändern.
 */

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Oeffnung, Parameter, Projekt } from "@/lib/types";
import {
  KATEGORIEN,
  bauteilModul,
  bauteileDerKategorie,
  standardDetails,
  standardMasse,
} from "@/lib/bauteile";
import { Detailoption, Massfeld, feldFaktor } from "@/lib/bauteile/typen";
import { gemeinsameMasse, gesperrteDetails } from "@/lib/abschnitte";
import { BETONKLASSEN } from "@/lib/normdaten";
import { REGELWERKE, cnomAusExposition, regelwerkVon } from "@/lib/regelwerk";
import { berechneBewehrung, oeffnungsDetails } from "@/lib/bewehrung";
import { Pruefmeldung, fehlerZu, oeffnungsMarke, pruefeProjekt } from "@/lib/validierung";
import { Detailbild } from "./DetailBilder";
import { Erklaerung } from "./Erklaerung";

export type Setzer = (fn: (p: Projekt) => Projekt) => void;
interface StepProps {
  projekt: Projekt;
  set: Setzer;
  /** Nummer in der (bauteilabhängigen) Schrittfolge, 1-basiert */
  nr: number;
  /**
   * Stellung des bearbeiteten Abschnitts im Bauvorhaben, sofern die Wand
   * geteilt ist. Fehlt sie, gibt es nur einen Abschnitt und die Schritte
   * verhalten sich unverändert.
   */
  lage?: { nr: number; von: number };
}

/* ------------------------------------------------------------------ */
/* Wiederverwendbare Felder                                            */
/* ------------------------------------------------------------------ */

function ZahlFeld({
  label,
  einheit,
  wert,
  min,
  max,
  schritt = 0.01,
  onChange,
  hinweis,
  fehler,
  erklaerung,
  gesperrt,
}: {
  label: string;
  einheit: string;
  wert: number;
  min: number;
  max: number;
  schritt?: number;
  onChange: (v: number) => void;
  hinweis?: string;
  /**
   * Begründung, warum der Wert festliegt. Gesetzt heißt: Feld sichtbar, aber
   * nicht änderbar – der Kunde soll sehen, womit gerechnet wird.
   */
  gesperrt?: string;
  /** Meldung aus der Plausibilitätsprüfung */
  fehler?: string;
  /** Schlüssel eines Erklärungstextes, falls der Begriff erklärt werden soll */
  erklaerung?: string;
}) {
  /**
   * Eigener Textzustand: Nur so lässt sich das Feld mit der Rücktaste ganz
   * leeren. Würde direkt der Zahlenwert angezeigt, schriebe React beim
   * ersten ungültigen Zwischenstand sofort den alten Wert zurück.
   */
  /*
   * Beschriftung und Feld werden über eine Kennung verbunden. Ohne das
   * liest ein Screenreader nur „Eingabefeld, 2,75" vor – welches Maß das
   * ist, bleibt offen. axe stuft das als kritisch ein, zu Recht: Es
   * betrifft jedes Zahlenfeld im ganzen Programm.
   */
  const kennung = useId();
  const [text, setText] = useState(() => String(wert));
  const letzterWert = useRef(wert);

  // Änderungen von außen übernehmen (Vorbelegung, Typwechsel, Zurücksetzen)
  useEffect(() => {
    if (wert !== letzterWert.current) {
      letzterWert.current = wert;
      setText(String(wert));
    }
  }, [wert]);

  const aendern = (roh: string) => {
    setText(roh);
    const v = parseFloat(roh.replace(",", "."));
    if (isFinite(v)) {
      letzterWert.current = v;
      onChange(v);
    }
  };

  // Leeres Feld beim Verlassen auf den letzten gültigen Wert zurücksetzen
  const verlassen = () => {
    if (!isFinite(parseFloat(text.replace(",", ".")))) setText(String(wert));
  };

  const leer = text.trim() === "";
  const meldung = gesperrt ? undefined : leer ? "Bitte einen Wert eintragen." : fehler;

  return (
    <div className="feld">
      <label htmlFor={kennung}>
        {label} <span className="einheit">[{einheit}]</span>
        {erklaerung && <Erklaerung thema={erklaerung} />}
      </label>
      <input
        id={kennung}
        type="number"
        inputMode="decimal"
        className={meldung ? "ungueltig" : undefined}
        value={text}
        min={min}
        max={max}
        step={schritt}
        disabled={!!gesperrt}
        title={gesperrt}
        onChange={(e) => aendern(e.target.value)}
        onBlur={verlassen}
      />
      {meldung ? (
        <div className="feldfehler">{meldung}</div>
      ) : gesperrt ?? hinweis ? (
        <div className="hinweis">{gesperrt ?? hinweis}</div>
      ) : null}
    </div>
  );
}

/** Ein Maßfeld des Bauteils – rechnet zwischen Speicher- (m) und Anzeigeeinheit um */
function MassFeld({
  feld,
  projekt,
  set,
  fehler,
  /** Maß gilt für alle Abschnitte – wird am Feld angeschrieben */
  fuerAlle,
}: {
  feld: Massfeld;
  projekt: Projekt;
  set: Setzer;
  fehler?: string;
  fuerAlle?: boolean;
}) {
  const faktor = feldFaktor(feld);
  const roh = projekt.masse[feld.schluessel] ?? feld.standard;
  // Rundung vermeidet Anzeigefehler wie 24,999999 cm
  const anzeige = Math.round(roh * faktor * 1000) / 1000;
  const hinweis = fuerAlle
    ? [feld.hinweis, "gilt für alle Abschnitte"].filter(Boolean).join(" · ")
    : feld.hinweis;
  return (
    <ZahlFeld
      label={feld.label}
      einheit={feld.einheit}
      wert={anzeige}
      min={feld.min * faktor}
      max={feld.max * faktor}
      schritt={feld.schritt ?? (faktor === 100 ? 1 : 0.01)}
      hinweis={hinweis}
      fehler={fehler}
      onChange={(v) =>
        set((p) => ({ ...p, masse: { ...p.masse, [feld.schluessel]: v / faktor } }))
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/* Schritt 1: Bauteilwahl                                              */
/* ------------------------------------------------------------------ */

export function Step1Bauteil({ projekt, set, nr }: StepProps) {
  const modul = bauteilModul(projekt.bauteil);

  /**
   * Gewählte Kategorie. Vorbelegt mit der des aktuellen Bauteils, damit nach
   * einem Schritt zurück dort steht, was man vorher gewählt hat – und nicht
   * eine leere Auswahl, in der man sein Bauteil erst wiederfinden muss.
   */
  const [kategorie, setKategorie] = useState(modul.kategorie);

  /**
   * Beim Wechsel werden Maße und Details auf die Standardwerte des neuen
   * Bauteils gesetzt – die Feldschlüssel unterscheiden sich je Bauteil
   * (eine Stütze hat kein "laenge"), alte Werte wären also sinnlos.
   */
  const waehle = (id: string) =>
    set((p) => {
      if (p.bauteil === id) return p;
      const neu = bauteilModul(id);
      return {
        ...p,
        bauteil: id,
        masse: standardMasse(neu),
        details: standardDetails(neu),
        oeffnungen: neu.hatOeffnungen ? p.oeffnungen : [],
      };
    });

  const auswahl = bauteileDerKategorie(kategorie);
  const aktuelle = KATEGORIEN.find((k) => k.id === kategorie);

  return (
    <>
      <h2 className="schritt-titel">{nr} · Bauteil wählen</h2>
      <p className="schritt-hilfe">
        Zuerst die Art des Bauteils, dann das Bauteil selbst. Je Berechnung ein
        Bauteil – mehrere lassen sich nacheinander rechnen und addieren.
      </p>

      {/* Erste Stufe: Kategorie */}
      <div className="kategorien" role="tablist" aria-label="Art des Bauteils">
        {KATEGORIEN.map((k) => {
          const aktiv = k.id === kategorie;
          const enthaeltGewaehltes = modul.kategorie === k.id;
          return (
            <button
              key={k.id}
              type="button"
              role="tab"
              aria-selected={aktiv}
              className={`kategorie${aktiv ? " aktiv" : ""}`}
              onClick={() => setKategorie(k.id)}
            >
              <span className="kat-name">
                {k.name}
                {/* Punkt zeigt, in welcher Gruppe das gewählte Bauteil liegt */}
                {enthaeltGewaehltes && <span className="kat-punkt" aria-hidden="true" />}
              </span>
              <span className="kat-text">{k.beschreibung}</span>
            </button>
          );
        })}
      </div>

      {/* Zweite Stufe: Bauteil innerhalb der Kategorie */}
      <p className="kategorie-hilfe">
        {aktuelle?.name}
        {modul.kategorie !== kategorie && (
          <>
            {" · "}
            <span className="kategorie-merker">
              gewählt ist derzeit {modul.name} unter{" "}
              {KATEGORIEN.find((k) => k.id === modul.kategorie)?.name}
            </span>
          </>
        )}
      </p>
      <div className="karten">
        {auswahl.map((b) => (
          <div
            key={b.id}
            className={`karte ${projekt.bauteil === b.id ? "gewaehlt" : ""}`}
            onClick={() => waehle(b.id)}
          >
            <Detailbild bildId={b.bildId} />
            <div className="karte-titel">{b.name}</div>
            <div className="karte-text">{b.beschreibung}</div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Schritt 2: Grundmaße                                                */
/* ------------------------------------------------------------------ */

export function Step2Masse({ projekt, set, nr, lage }: StepProps) {
  const modul = bauteilModul(projekt.bauteil);
  const meldungen = useMemo(() => pruefeProjekt(projekt), [projekt]);
  // Maße, die der ganzen Wand gehören und nicht dem einzelnen Abschnitt
  const gemeinsam = lage ? gemeinsameMasse(projekt.bauteil) : [];
  const gemeinsameNamen = modul.masse
    .filter((f) => gemeinsam.includes(f.schluessel))
    .map((f) => f.label);
  return (
    <>
      <h2 className="schritt-titel">
        {nr} · Grundmaße
        {lage && (
          <span className="titel-zusatz">
            Abschnitt {lage.nr} von {lage.von}
          </span>
        )}
      </h2>
      <p className="schritt-hilfe">
        {/*
          Nicht „die Skizze rechts": Am Handy steht sie unter dem Formular,
          und ein Hinweis, der auf eine leere Stelle zeigt, verunsichert.
        */}
        Maße für {modul.name}. Die Skizze aktualisiert sich live mit.
      </p>
      {/*
        Der Hinweis steht ÜBER den Feldern, nicht darunter: Er soll gelesen
        werden, bevor jemand in Abschnitt 3 eine andere Dicke einträgt und
        sich wundert, dass sie überall steht.
      */}
      {gemeinsameNamen.length > 0 && (
        <div className="hinweisbox">
          {gemeinsameNamen.join(" und ")} gelten für alle {lage!.von} Abschnitte –
          eine Änderung hier gilt für die ganze Wand. Unterschiedlich sind nur die
          Länge und die Öffnungen.
        </div>
      )}
      {/* Bei vier Maßfeldern wirkt ein 2×2-Raster ruhiger als 3 + 1 */}
      <div className={modul.masse.length === 4 ? "reihe" : "reihe3"}>
        {modul.masse.map((f) => (
          <MassFeld
            key={f.schluessel}
            feld={f}
            projekt={projekt}
            set={set}
            fehler={fehlerZu(meldungen, f.schluessel)}
            fuerAlle={gemeinsam.includes(f.schluessel)}
          />
        ))}
      </div>
      {meldungen
        .filter((m) => m.schwere === "warnung" && !m.feld.startsWith("oef:"))
        .map((m, i) => (
          <div className="warnbox" key={i}>
            {m.text}
          </div>
        ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Schritt 3: Öffnungen                                                */
/* ------------------------------------------------------------------ */

/** Übliche lichte Türhöhe [m] – Startwert, frei änderbar */
const TUER_HOEHE = 2.0;

export function Step3Oeffnungen({ projekt, set, nr }: StepProps) {
  const modul = bauteilModul(projekt.bauteil);
  const typen = modul.oeffnungsTypen ?? ["aussparung"];
  const vorschlaege = oeffnungsDetails(projekt);
  const meldungen: Pruefmeldung[] = useMemo(() => pruefeProjekt(projekt), [projekt]);

  const neu = () =>
    set((p) => {
      const fenster = typen.includes("fenster");
      const art = fenster ? "fenster" : typen[0];
      const tuer = art === "tuer";
      return {
        ...p,
        oeffnungen: [
          ...p.oeffnungen,
          {
            id: String(Date.now()),
            typ: art,
            x: 1,
            y: tuer ? 0 : fenster ? 0.9 : 1,
            breite: fenster ? 1.2 : tuer ? 1.0 : 0.6,
            hoehe: fenster ? 1.4 : tuer ? TUER_HOEHE : 0.6,
          } as Oeffnung,
        ],
      };
    });

  const aendere = (id: string, teil: Partial<Oeffnung>) =>
    set((p) => ({
      ...p,
      oeffnungen: p.oeffnungen.map((o) => (o.id === id ? { ...o, ...teil } : o)),
    }));

  const loesche = (id: string) =>
    set((p) => ({ ...p, oeffnungen: p.oeffnungen.filter((o) => o.id !== id) }));

  return (
    <>
      <h2 className="schritt-titel">{nr} · Öffnungen</h2>
      <p className="schritt-hilfe">
        Position jeweils als Abstand der linken unteren Öffnungsecke vom linken bzw.
        unteren Bauteilrand. Erforderliche Verstärkungen (Sturz, Schrägstäbe …) werden
        automatisch vorgeschlagen und in der Berechnung berücksichtigt.
      </p>
      {projekt.oeffnungen.map((o, i) => {
        const v = vorschlaege.find((x) => x.oeffnungId === o.id);
        return (
          <div className="oeffnung-block" key={o.id}>
            <div className="oeffnung-kopfzeile">
              <strong>
                {oeffnungsMarke(o, i)} ·{" "}
                {o.typ === "fenster" ? "Fenster" : o.typ === "tuer" ? "Tür" : "Aussparung"}
              </strong>
              <button className="knopf klein" onClick={() => loesche(o.id)}>
                entfernen
              </button>
            </div>
            {typen.length > 1 && (
              <div className="feld">
                <label>Typ</label>
                <select
                  aria-label="Typ der Öffnung"
                  value={o.typ}
                  onChange={(e) => {
                    const typ = e.target.value as Oeffnung["typ"];
                    /*
                     * Tür: auf die Bauteilunterkante setzen und auf die
                     * übliche Türhöhe. Beides ist änderbar bzw. gesperrt wie
                     * es sich gehört – aber eine Tür, die mit der Höhe eines
                     * Fensters startet, hat noch nie jemand gewollt.
                     */
                    aendere(
                      o.id,
                      typ === "tuer" ? { typ, y: 0, hoehe: TUER_HOEHE } : { typ }
                    );
                  }}
                >
                  {typen.includes("fenster") && <option value="fenster">Fenster</option>}
                  {typen.includes("tuer") && <option value="tuer">Tür</option>}
                  {typen.includes("aussparung") && (
                    <option value="aussparung">Aussparung</option>
                  )}
                </select>
              </div>
            )}
            <div className="reihe">
              <ZahlFeld label="Position x" einheit="m" wert={o.x} min={0} max={100}
                onChange={(v2) => aendere(o.id, { x: v2 })}
                fehler={fehlerZu(meldungen, `oef:${o.id}:x`)} />
              <ZahlFeld label="Position y" einheit="m" wert={o.typ === "tuer" ? 0 : o.y} min={0} max={100}
                onChange={(v2) => aendere(o.id, { y: v2 })}
                gesperrt={
                  o.typ === "tuer"
                    ? "Eine Tür steht auf der Bauteilunterkante."
                    : undefined
                }
                fehler={fehlerZu(meldungen, `oef:${o.id}:y`)} />
            </div>
            <div className="reihe">
              <ZahlFeld label="Breite" einheit="m" wert={o.breite} min={0.1} max={20}
                onChange={(v2) => aendere(o.id, { breite: v2 })}
                fehler={fehlerZu(meldungen, `oef:${o.id}:breite`)} />
              <ZahlFeld label="Höhe" einheit="m" wert={o.hoehe} min={0.1} max={20}
                onChange={(v2) => aendere(o.id, { hoehe: v2 })}
                fehler={fehlerZu(meldungen, `oef:${o.id}:hoehe`)} />
            </div>

            {/* Meldungen, die die Öffnung als Ganzes betreffen
                (Überschneidungen, zu schmale Restpfeiler) */}
            {meldungen
              .filter((m) => m.feld === `oef:${o.id}`)
              .map((m, k) => (
                <div
                  key={k}
                  className={m.schwere === "fehler" ? "feldfehler block" : "warnbox"}
                >
                  {m.text}
                </div>
              ))}
            {v && (
              <div className="detail-vorschlag">
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div style={{ width: 64 }}>
                    <Detailbild bildId="sturz" />
                  </div>
                  <div>
                    <strong>Automatisch berücksichtigte Details:</strong>
                    <ul>
                      {v.details.map((d, j) => (
                        <li key={j}>{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
      <button className="knopf" onClick={neu}>
        + Öffnung hinzufügen
      </button>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Schritt 4: Anschluss-/Detailauswahl                                 */
/* ------------------------------------------------------------------ */

function DetailWahl({
  label,
  wert,
  optionen,
  onChange,
  bauteil,
  /**
   * Begründung, warum hier nichts zu wählen ist. Gesetzt bei den Rändern,
   * an denen ein Nachbarabschnitt anschließt: Dort gibt es eine Arbeitsfuge
   * und sonst nichts. Das Detail bleibt sichtbar (der Kunde soll sehen, was
   * dort geplant wird), aber nicht anklickbar.
   */
  gesperrt,
}: {
  label: string;
  wert: string;
  optionen: Detailoption[];
  onChange: (v: string) => void;
  /** geplantes Bauteil – im Bild farblich hervorgehoben */
  bauteil: string;
  gesperrt?: string;
}) {
  const aktiv = optionen.find((o) => o.wert === wert) ?? optionen[0];
  /*
   * Veraltete Optionen stehen nur noch zur Wahl, solange sie gewählt SIND:
   * Ein alter bezahlter Link soll unverändert dasselbe ergeben, aber niemand
   * soll die überholte Auswahl neu treffen.
   */
  const waehlbar = optionen.filter((o) => !o.veraltet || o.wert === aktiv.wert);

  return (
    <div className={`detail-wahl${gesperrt ? " gesperrt" : ""}`}>
      {/*
       * Kopfzeile statt Beschriftung unter jedem Bild: Bei sechs Varianten
       * nebeneinander ist für zwei Zeilen Text unter einer Kachel kein Platz,
       * und reservierter Leerraum unter den übrigen fünf macht die Seite
       * unruhig. Der Titel der gewählten Variante steht deshalb oben neben
       * dem Namen des Anschlusses – sichtbar wird er weiterhin erst durch
       * das Anklicken.
       */}
      <div className="wahl-kopf">
        <span className="wahl-label">{label}</span>
        <span className="wahl-gewaehlt">{aktiv.titel}</span>
      </div>
      <div
        className="bilder"
        role="radiogroup"
        aria-label={label}
        aria-disabled={gesperrt ? true : undefined}
      >
        {(gesperrt ? [aktiv] : waehlbar).map((o) => {
          const gewaehlt = o.wert === aktiv.wert;
          return (
            <button
              key={o.wert}
              type="button"
              role="radio"
              aria-checked={gewaehlt}
              aria-label={o.titel}
              /*
               * Der Titel steht nur beim gewählten Bild. Damit die anderen
               * trotzdem lesbar sind, trägt jedes Bild ihn als Tooltip – und
               * als aria-label, damit die Auswahl auch vorgelesen werden kann.
               */
              title={o.titel}
              className={`bild-knopf${gewaehlt ? " gewaehlt" : ""}`}
              disabled={!!gesperrt}
              onClick={() => onChange(o.wert)}
            >
              <Detailbild bildId={o.bildId} bauteil={bauteil} />
            </button>
          );
        })}
      </div>
      {gesperrt && <div className="hinweis gesperrt-grund">{gesperrt}</div>}
    </div>
  );
}

export function Step4Anschluesse({ projekt, set, nr, lage }: StepProps) {
  const modul = bauteilModul(projekt.bauteil);
  const meldungen = useMemo(() => pruefeProjekt(projekt), [projekt]);
  /*
   * An den Rändern, wo der nächste oder vorige Abschnitt anschließt, gibt es
   * nichts zu wählen: Dort wird weiterbetoniert. Die Felder bleiben trotzdem
   * stehen – wer den Plan später liest, soll auf dem Bildschirm dasselbe
   * gesehen haben, was auf dem Blatt steht.
   */
  const fest = lage ? gesperrteDetails(projekt.bauteil, lage.nr - 1, lage.von) : {};
  const grund = (schluessel: string): string | undefined => {
    if (!(schluessel in fest) || !lage) return undefined;
    const regel = modul.abschnitt?.fuge;
    const nachbar = regel && schluessel === regel.vorher ? lage.nr - 1 : lage.nr + 1;
    return `Hier schließt Abschnitt ${nachbar} an – die Wand läuft weiter (Arbeitsfuge).`;
  };

  return (
    <>
      <h2 className="schritt-titel">
        {nr} · {modul.detailTitel}
        {lage && (
          <span className="titel-zusatz">
            Abschnitt {lage.nr} von {lage.von}
          </span>
        )}
      </h2>
      <p className="schritt-hilfe">{modul.detailHilfe}</p>
      {modul.details.map((f) => (
        <DetailWahl
          key={f.schluessel}
          label={f.label}
          wert={fest[f.schluessel] ?? projekt.details[f.schluessel] ?? f.standard}
          optionen={f.optionen}
          bauteil={projekt.bauteil}
          gesperrt={grund(f.schluessel)}
          onChange={(v) =>
            set((p) => ({ ...p, details: { ...p.details, [f.schluessel]: v } }))
          }
        />
      ))}

      {/* Zusatzkennwerte, z. B. Bodenkennwerte einer Stützmauer */}
      {modul.zusatz && (
        <section className="gruppe" style={{ marginTop: 16 }}>
          <h3 className="gruppe-titel">{modul.zusatz.titel}</h3>
          {modul.zusatz.hilfe && <p className="schritt-hilfe">{modul.zusatz.hilfe}</p>}
          <div className="reihe3">
            {modul.zusatz.felder.map((f) => (
              <MassFeld
                key={f.schluessel}
                feld={f}
                projekt={projekt}
                set={set}
                fehler={fehlerZu(meldungen, f.schluessel)}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Schritt 5: Bautechnische Parameter                                  */
/* ------------------------------------------------------------------ */

export function Step5Parameter({ projekt, set, nr }: StepProps) {
  const par = projekt.parameter;
  const modul = bauteilModul(projekt.bauteil);
  /** Bauteile ohne Flächenbewehrung brauchen weder Matte, Lagen noch Raster */
  const mitMatten = modul.flaechenbewehrt;

  /** Kurzschreibweise: einzelne Parameter ändern */
  const setPar = (teil: Partial<Parameter>) =>
    set((p) => ({ ...p, parameter: { ...p.parameter, ...teil } }));

  /** Live-Rückmeldung: was ergibt sich aus der aktuellen Auswahl? */
  const kennwerte = useMemo(() => berechneBewehrung(projekt).kennwerte, [projekt]);

  /** Nationaler Anhang: bestimmt Stahlsorten, Deckung und Mindestbewehrung */
  const regelwerk = regelwerkVon(par.regelwerk);

  /** Normprüfung: erfüllt die Betonklasse die Expositionsklasse? */
  const expo = regelwerk.expositionsklassen.find((x) => x.name === par.expositionsklasse);
  const iGewaehlt = BETONKLASSEN.findIndex((b) => b.name === par.betonklasse);
  const iMindest = BETONKLASSEN.findIndex((b) => b.name === expo?.minBeton);
  const betonZuNiedrig = iMindest >= 0 && iGewaehlt >= 0 && iGewaehlt < iMindest;

  const vorschlagDeckung = cnomAusExposition(regelwerk, par.expositionsklasse);
  const deckungAbweichend = par.betondeckung !== vorschlagDeckung;

  /**
   * Regelwerkswechsel: Stahlsorte und Expositionsklasse müssen im neuen Anhang
   * überhaupt existieren, und die Betondeckung folgt dessen Werten – sonst
   * würde stillschweigend mit einer Mischung aus zwei Normen gerechnet.
   */
  const wechsleRegelwerk = (id: string) => {
    const neu = regelwerkVon(id);
    const sorte =
      neu.stahlsorten.find((s) => s.name.slice(-1) === par.stahlguete.slice(-1)) ??
      neu.stahlsorten[0];
    const klasse = neu.expositionsklassen.some((x) => x.name === par.expositionsklasse)
      ? par.expositionsklasse
      : neu.expositionsklassen[0].name;
    setPar({
      regelwerk: neu.id,
      stahlguete: sorte.name,
      expositionsklasse: klasse,
      betondeckung: cnomAusExposition(neu, klasse),
    });
  };

  return (
    <>
      <h2 className="schritt-titel">{nr} · Bautechnische Parameter</h2>
      <p className="schritt-hilfe">
        Vorgaben nach {regelwerk.normKurz}. Alle Felder sind sinnvoll vorbelegt –
        Sie müssen nur ändern, was von Ihrem Projekt abweicht. Das Fragezeichen
        neben einem Feld erklärt den Begriff.
      </p>

      {/* ---------------- Gruppe 0: Regelwerk ---------------- */}
      <section className="gruppe">
        <h3 className="gruppe-titel">Regelwerk</h3>
        <div className="feld">
          <label>
            Nationaler Anhang zum Eurocode 2
            <Erklaerung thema="regelwerk" />
          </label>
          <div className="regelwerk-wahl">
            {REGELWERKE.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`regelwerk-knopf${r.id === regelwerk.id ? " aktiv" : ""}`}
                aria-pressed={r.id === regelwerk.id}
                onClick={() => wechsleRegelwerk(r.id)}
              >
                <span className="rw-land">{r.land}</span>
                <span className="rw-norm">{r.normKurz}</span>
              </button>
            ))}
          </div>
          <div className="hinweis">
            Bestimmt Betonstahl ({regelwerk.stahlsorten.map((s) => s.name).join(" / ")},{" "}
            {regelwerk.betonstahlNorm}), Betondeckung und Mindestbewehrung. Ein Wechsel
            ändert die Ergebnisse.
          </div>
        </div>
      </section>

      {/* ---------------- Gruppe 1: Beton ---------------- */}
      <section className="gruppe">
        <h3 className="gruppe-titel">Beton</h3>

        <div className="feld">
          <label>
            Expositionsklasse (Umgebungsbedingungen)
            <Erklaerung thema="expositionsklasse" />
          </label>
          <select
            aria-label="Expositionsklasse (Umgebungsbedingungen)"
            value={par.expositionsklasse}
            onChange={(e) => {
              const wahl = e.target.value;
              // Betondeckung automatisch mitführen, solange sie dem Vorschlag folgt
              setPar({
                expositionsklasse: wahl,
                betondeckung: deckungAbweichend
                  ? par.betondeckung
                  : cnomAusExposition(regelwerk, wahl),
              });
            }}
          >
            {regelwerk.expositionsklassen.map((x) => (
              <option key={x.name} value={x.name}>
                {x.name} – {x.beschreibung}
              </option>
            ))}
          </select>
          <div className="hinweis">
            Bestimmt Mindestbetondeckung und die empfohlene Betonklasse.
          </div>
        </div>

        <div className="reihe">
          <div className="feld">
            <label>
              Betonklasse
              <Erklaerung thema="betonklasse" />
            </label>
            <select
              aria-label="Betonklasse"
              value={par.betonklasse}
              onChange={(e) => setPar({ betonklasse: e.target.value })}
            >
              {BETONKLASSEN.map((b) => (
                <option key={b.name} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
            <div className="hinweis">
              empfohlen für {par.expositionsklasse}: mindestens {expo?.minBeton}
            </div>
          </div>

          <ZahlFeld
            label="Betondeckung c_nom"
            einheit="mm"
            erklaerung="betondeckung"
            wert={par.betondeckung}
            min={10}
            max={80}
            schritt={5}
            onChange={(v) => setPar({ betondeckung: v })}
            hinweis={
              deckungAbweichend
                ? `abweichend – Normvorschlag: ${vorschlagDeckung} mm`
                : `Normvorschlag für ${par.expositionsklasse}`
            }
          />
        </div>

        {betonZuNiedrig && (
          <div className="warnbox" style={{ marginTop: 4 }}>
            {par.betonklasse} liegt unter der für {par.expositionsklasse} empfohlenen
            Mindestklasse {expo?.minBeton}. Bitte Betonklasse anheben oder mit der
            Tragwerksplanung abstimmen.
          </div>
        )}
      </section>

      {/* ---------------- Gruppe 2: Betonstahl (immer) ---------------- */}
      <section className="gruppe">
        <h3 className="gruppe-titel">Betonstahl</h3>
        <div className="feld">
          <label>
            Stahlsorte
            <Erklaerung thema="betonstahl" />
          </label>
          <select
            aria-label="Stahlsorte"
            value={par.stahlguete}
            onChange={(e) => setPar({ stahlguete: e.target.value })}
          >
            {regelwerk.stahlsorten.map((s) => (
              <option key={s.name} value={s.name}>
                {s.titel}
              </option>
            ))}
          </select>
          <div className="hinweis">
            nach {regelwerk.betonstahlNorm} · f_yk ={" "}
            {regelwerk.stahlsorten.find((s) => s.name === par.stahlguete)?.fyk ??
              regelwerk.stahlsorten[0].fyk}{" "}
            N/mm²
          </div>
        </div>
      </section>

      {/*
        Was zur Bewehrung gehört, steht im Schritt „Bewehrung": Matte oder
        Stab, Durchmesser, Abstand und Übergreifungsstoß – je Stelle. Auch
        die Bewehrungslagen stehen dort, weil sie für alle Stellen zugleich
        gelten. Hier bleibt nur, was den Beton und den Stahl als Werkstoff
        betrifft.
      */}
      {!mitMatten && (
        <section className="gruppe">
          <h3 className="gruppe-titel">Stabbewehrung</h3>
          <div className="hinweis" style={{ marginBottom: 14 }}>
            {modul.name}: Durchmesser, Anzahl und Bügelabstände ergeben sich aus
            Querschnitt, Betondeckung und Bauteillänge – sie werden nach EC2
            automatisch vorgeschlagen und sind im Schritt „Bewehrung“ je Stelle
            änderbar. Mattenangaben entfallen hier, weil dieses Bauteil nicht
            flächig mit Matten bewehrt wird.
          </div>
        </section>
      )}

      {/* ---------------- Live-Ergebnis dieser Auswahl ---------------- */}
      <h3 className="gruppe-titel" style={{ marginBottom: 8 }}>
        Ergebnis dieser Auswahl
      </h3>
      <div className="kennwert-gitter">
        <div className="kennwert">
          <div className="kw-wert">
            {kennwerte.asMinHaupt.toLocaleString("de-AT")} {kennwerte.hauptEinheit}
          </div>
          <div className="kw-name">{kennwerte.hauptLabel}</div>
        </div>
        <div className="kennwert">
          <div className="kw-wert">{kennwerte.gewaehlteMatte}</div>
          <div className="kw-name">
            {kennwerte.wahlLabel} · vorhanden:{" "}
            {kennwerte.asVorhanden.toLocaleString("de-AT")} {kennwerte.hauptEinheit}
          </div>
        </div>
        <div className="kennwert">
          <div className="kw-wert">{kennwerte.cnom} mm</div>
          <div className="kw-name">Betondeckung c_nom</div>
        </div>
      </div>
      {kennwerte.asVorhanden < kennwerte.asMinHaupt && (
        <div className="warnbox">
          Die gewählte Bewehrung deckt die Mindestbewehrung nicht ab. Bitte eine
          stärkere Matte wählen oder auf „automatisch“ stellen.
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Schritt 6: Firmendaten & Logo                                       */
/* ------------------------------------------------------------------ */

export function Step6Firmendaten({ projekt, set, nr }: StepProps) {
  const fd = projekt.firmendaten;
  const text = (feld: keyof typeof fd) => (e: React.ChangeEvent<HTMLInputElement>) =>
    set((p) => ({ ...p, firmendaten: { ...p.firmendaten, [feld]: e.target.value } }));

  const logoLaden = (e: React.ChangeEvent<HTMLInputElement>) => {
    const datei = e.target.files?.[0];
    if (!datei) return;
    if (datei.size > 500_000) {
      alert("Logo bitte kleiner als 500 kB (PNG oder JPG).");
      return;
    }
    const leser = new FileReader();
    leser.onload = () =>
      set((p) => ({
        ...p,
        firmendaten: { ...p.firmendaten, logoDataUrl: String(leser.result) },
      }));
    leser.readAsDataURL(datei);
  };

  return (
    <>
      <h2 className="schritt-titel">{nr} · Projekt- &amp; Firmendaten</h2>
      <p className="schritt-hilfe">
        Diese Angaben erscheinen im Schriftkopf aller Dokumente. Das Logo bleibt auf
        Ihrem Gerät und wird nur für die PDF-Erstellung übertragen.
      </p>
      <div className="reihe">
        <div className="feld">
          <label>Firma</label>
          <input value={fd.firma} onChange={text("firma")} placeholder="Muster Bau GmbH" />
        </div>
        <div className="feld">
          <label>Planersteller:in</label>
          <input value={fd.planersteller} onChange={text("planersteller")} placeholder="M. Muster" />
        </div>
      </div>
      <div className="feld">
        <label>Bauvorhaben</label>
        <input value={fd.bauvorhaben} onChange={text("bauvorhaben")} placeholder="EFH Familie Muster" />
      </div>
      <div className="reihe">
        <div className="feld">
          <label>Adresse</label>
          <input value={fd.adresse} onChange={text("adresse")} placeholder="Mustergasse 1, 1010 Wien" />
        </div>
        <div className="feld">
          <label>Datum</label>
          <input aria-label="Datum" type="date" value={fd.datum} onChange={text("datum")} />
        </div>
      </div>
      <div className="feld">
        <label>Firmenlogo (PNG/JPG, max. 500 kB)</label>
        <input
          aria-label="Firmenlogo (PNG/JPG, max. 500 kB)"
          type="file"
          accept="image/png,image/jpeg"
          onChange={logoLaden}
        />
        {fd.logoDataUrl && (
          <div style={{ marginTop: 8 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fd.logoDataUrl} alt="Logo-Vorschau" className="logo-vorschau" />
            <div>
              <button
                className="knopf klein"
                onClick={() =>
                  set((p) => ({ ...p, firmendaten: { ...p.firmendaten, logoDataUrl: undefined } }))
                }
              >
                Logo entfernen
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
