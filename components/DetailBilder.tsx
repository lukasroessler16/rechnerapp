/**
 * Kleine technische Referenzbilder (SVG) für die Bauteil- und Detailauswahl.
 * Bewusst schematisch: Beton grau, Bewehrung orange.
 *
 * WELCHES TEIL IST DAS GEPLANTE?
 * Dasselbe Bild wird von mehreren Bauteilen benutzt: Der Deckenanschluss
 * gehört bei der Wand zur Wand, beim Fundament zum Fundament. Welche Form im
 * Bild das geplante Bauteil ist, hängt deshalb am Bauteil und nicht am Bild.
 *
 * Jede Form sagt darum selbst, welche Bauteilarten sie darstellen kann
 * (`arten`), und `Detailbild` bekommt mit, welches Bauteil geplant wird:
 *   – passende Formen werden hervorgehoben (kräftige Kante, blau getönt),
 *   – alle anderen als Bestand gezeichnet (blass, gestrichelte Kante).
 *
 * Enthält ein Bild nichts vom geplanten Bauteil, bleibt es neutral grau.
 * Lieber kein Hinweis als ein falscher: Ein hervorgehobenes Teil, das nicht
 * das geplante ist, wäre schlimmer als gar keine Kennzeichnung.
 */

const beton = "#c8cdd4";
const stahl = "#e8590c";
const kante = "#1c2430";

/** geplantes Bauteil: getönt, kräftige Kante */
const GEPLANT_FUELLUNG = "#b7d3ee";
/** Bestand: blass, gestrichelte Kante */
const BESTAND_FUELLUNG = "#e6e9ec";
const BESTAND_KANTE = "#98a1ab";

/**
 * Bauteilart, die eine Form im Bild darstellen kann.
 *
 * Eine Form darf mehrere nennen: Der waagrechte Streifen im Bild
 * „Anschluss Bodenplatte" ist bei der Bodenplatte die Platte und beim
 * Streifenfundament das Fundament – dieselbe Form, zwei Bauteile.
 */
export type Teilart = "wand" | "platte" | "fundament" | "stuetze" | "traeger";

/** Welche Arten das jeweilige Bauteil im Bild verkörpert */
export const BAUTEIL_ARTEN: Record<string, Teilart[]> = {
  wand: ["wand"],
  deckenplatte: ["platte"],
  bodenplatte: ["platte"],
  stuetze: ["stuetze"],
  traeger: ["traeger"],
  streifenfundament: ["fundament"],
  einzelfundament: ["fundament"],
  // Winkelstützmauer: Sohlplatte und Wandscheibe werden beide geplant
  stuetzmauer: ["wand", "fundament"],
};

interface BildProps {
  /** Arten des geplanten Bauteils; leer = neutrale Darstellung */
  geplant?: Teilart[];
}

/** Zeichenstil einer Form – hervorgehoben, Bestand oder neutral */
function stil(arten: Teilart[], geplant: Teilart[]) {
  if (geplant.length === 0)
    return { fill: beton, stroke: kante, strokeWidth: 1 };
  if (arten.some((a) => geplant.includes(a)))
    return { fill: GEPLANT_FUELLUNG, stroke: kante, strokeWidth: 1.7 };
  return {
    fill: BESTAND_FUELLUNG,
    stroke: BESTAND_KANTE,
    strokeWidth: 0.9,
    strokeDasharray: "3 2",
  };
}

/**
 * Betonfläche als Rechteck. `arten` nennt die Bauteile, die diese Form
 * darstellt; eine leere Liste heißt „immer Bestand" (z. B. die Wand, die
 * über der Decke weiterläuft – geplant ist nur die Wand darunter).
 */
function Flaeche({
  arten,
  geplant = [],
  ...rest
}: BildProps & { arten: Teilart[] } & React.SVGProps<SVGRectElement>) {
  return <rect {...rest} {...stil(arten, geplant)} />;
}

/** Betonfläche als Pfad (abgewinkelte Teile, Köcher) */
function Form({
  arten,
  geplant = [],
  ...rest
}: BildProps & { arten: Teilart[] } & React.SVGProps<SVGPathElement>) {
  return <path {...rest} {...stil(arten, geplant)} />;
}

/** Rahmen-Hilfskomponente für alle Detailbilder */
function Bild({ children, titel }: { children: React.ReactNode; titel: string }) {
  return (
    <svg viewBox="0 0 80 60" role="img" aria-label={titel}>
      <rect x="0" y="0" width="80" height="60" fill="#fff" />
      {children}
    </svg>
  );
}

/* ---------- Bauteilwahl: Icons (immer neutral) ---------- */

export function IconWand() {
  return (
    <svg viewBox="0 0 90 70" width="90" height="70" aria-label="Wand">
      <rect x="25" y="8" width="40" height="54" fill={beton} stroke={kante} />
      <line x1="33" y1="10" x2="33" y2="60" stroke={stahl} strokeWidth="2" />
      <line x1="57" y1="10" x2="57" y2="60" stroke={stahl} strokeWidth="2" />
      {[18, 30, 42, 54].map((y) => (
        <line key={y} x1="27" y1={y} x2="63" y2={y} stroke={stahl} strokeWidth="1.4" />
      ))}
    </svg>
  );
}

export function IconDeckenplatte() {
  return (
    <svg viewBox="0 0 90 70" width="90" height="70" aria-label="Decke/Boden">
      <rect x="8" y="26" width="74" height="18" fill={beton} stroke={kante} />
      <line x1="10" y1="40" x2="80" y2="40" stroke={stahl} strokeWidth="2" />
      <line x1="10" y1="30" x2="80" y2="30" stroke={stahl} strokeWidth="1.4" />
      {[20, 35, 50, 65].map((x) => (
        <circle key={x} cx={x} cy="35" r="1.6" fill={stahl} />
      ))}
    </svg>
  );
}

export function IconBodenplatte() {
  return (
    <svg viewBox="0 0 90 70" width="90" height="70" aria-label="Bodenplatte">
      <rect x="8" y="24" width="74" height="18" fill={beton} stroke={kante} />
      <line x1="10" y1="38" x2="80" y2="38" stroke={stahl} strokeWidth="2" />
      <line x1="10" y1="28" x2="80" y2="28" stroke={stahl} strokeWidth="1.4" />
      {[18, 33, 48, 63].map((x) => (
        <circle key={x} cx={x} cy="33" r="1.6" fill={stahl} />
      ))}
      <line x1="8" y1="44" x2="82" y2="44" stroke={kante} strokeWidth="1" />
      {[12, 22, 32, 42, 52, 62, 72].map((x) => (
        <line key={x} x1={x} y1="52" x2={x + 7} y2="44" stroke={kante} strokeWidth="0.8" />
      ))}
    </svg>
  );
}

export function IconStuetze() {
  return (
    <svg viewBox="0 0 90 70" width="90" height="70" aria-label="Stütze">
      <rect x="34" y="6" width="22" height="58" fill={beton} stroke={kante} />
      <line x1="39" y1="9" x2="39" y2="61" stroke={stahl} strokeWidth="2" />
      <line x1="51" y1="9" x2="51" y2="61" stroke={stahl} strokeWidth="2" />
      {[13, 22, 31, 40, 49, 58].map((y) => (
        <line key={y} x1="39" y1={y} x2="51" y2={y} stroke={stahl} strokeWidth="1.4" />
      ))}
    </svg>
  );
}

export function IconTraeger() {
  return (
    <svg viewBox="0 0 90 70" width="90" height="70" aria-label="Träger">
      <rect x="8" y="22" width="74" height="26" fill={beton} stroke={kante} />
      <line x1="12" y1="44" x2="78" y2="44" stroke={stahl} strokeWidth="2.2" />
      <line x1="12" y1="26" x2="78" y2="26" stroke={stahl} strokeWidth="1.6" />
      {[16, 27, 38, 49, 60, 71].map((x) => (
        <line key={x} x1={x} y1="25" x2={x} y2="45" stroke={stahl} strokeWidth="1.4" />
      ))}
      <rect x="4" y="48" width="10" height="10" fill={beton} stroke={kante} />
      <rect x="76" y="48" width="10" height="10" fill={beton} stroke={kante} />
    </svg>
  );
}

export function IconStreifenfundament() {
  return (
    <svg viewBox="0 0 90 70" width="90" height="70" aria-label="Streifenfundament">
      <rect x="10" y="34" width="70" height="20" fill={beton} stroke={kante} />
      <rect x="36" y="8" width="18" height="26" fill={beton} stroke={kante} strokeDasharray="3 2" />
      <path d="M 18 46 V 39 H 72 V 46" fill="none" stroke={stahl} strokeWidth="2.2" />
      {[24, 38, 52, 66].map((x) => (
        <circle key={x} cx={x} cy="39" r="1.8" fill={stahl} />
      ))}
      <line x1="10" y1="56" x2="80" y2="56" stroke={kante} strokeWidth="1" />
      {[12, 22, 32, 42, 52, 62, 72].map((x) => (
        <line key={x} x1={x} y1="64" x2={x + 7} y2="56" stroke={kante} strokeWidth="0.8" />
      ))}
    </svg>
  );
}

export function IconEinzelfundament() {
  return (
    <svg viewBox="0 0 90 70" width="90" height="70" aria-label="Einzelfundament">
      <rect x="18" y="32" width="54" height="22" fill={beton} stroke={kante} />
      <rect x="38" y="8" width="14" height="24" fill={beton} stroke={kante} strokeDasharray="3 2" />
      <path d="M 24 46 V 38 H 66 V 46" fill="none" stroke={stahl} strokeWidth="2.2" />
      {[28, 37, 46, 55, 63].map((x) => (
        <circle key={x} cx={x} cy="42" r="1.7" fill={stahl} />
      ))}
      <line x1="18" y1="56" x2="72" y2="56" stroke={kante} strokeWidth="1" />
      {[20, 30, 40, 50, 60].map((x) => (
        <line key={x} x1={x} y1="64" x2={x + 7} y2="56" stroke={kante} strokeWidth="0.8" />
      ))}
    </svg>
  );
}

export function IconStuetzmauer() {
  return (
    <svg viewBox="0 0 90 70" width="90" height="70" aria-label="Stützmauer">
      <rect x="14" y="48" width="52" height="10" fill={beton} stroke={kante} />
      <rect x="30" y="10" width="12" height="38" fill={beton} stroke={kante} />
      <path d="M 42 12 V 52 H 62" fill="none" stroke={stahl} strokeWidth="2.2" />
      <line x1="18" y1="55" x2="62" y2="55" stroke={stahl} strokeWidth="1.6" />
      {[46, 52, 58, 64].map((x) => (
        <line key={x} x1={x} y1="10" x2={x + 8} y2="18" stroke={kante} strokeWidth="0.8" />
      ))}
      <line x1="42" y1="10" x2="74" y2="10" stroke={kante} strokeDasharray="3 2" />
      <line x1="14" y1="60" x2="66" y2="60" stroke={kante} strokeWidth="1" />
    </svg>
  );
}

/* ---------- Anschlussdetails: Schnitte ---------- */

/** Wand auf Bodenplatte: L-förmige Anschlusseisen */
export function DetailBodenplatte({ geplant }: BildProps) {
  return (
    <Bild titel="Anschluss Bodenplatte">
      <Flaeche arten={["platte", "fundament"]} geplant={geplant} x="6" y="42" width="68" height="14" />
      <Flaeche arten={["wand", "stuetze"]} geplant={geplant} x="30" y="6" width="16" height="36" />
      <path d="M 36 10 V 46 H 62" fill="none" stroke={stahl} strokeWidth="2.4" />
      <path d="M 40 10 V 50 H 62" fill="none" stroke={stahl} strokeWidth="2.4" opacity="0.55" />
    </Bild>
  );
}

/** Wand auf Streifenfundament */
export function DetailStreifenfundament({ geplant }: BildProps) {
  return (
    <Bild titel="Anschluss Streifenfundament">
      <Flaeche arten={["fundament", "platte"]} geplant={geplant} x="16" y="42" width="46" height="14" />
      <Flaeche arten={["wand", "stuetze"]} geplant={geplant} x="30" y="6" width="16" height="36" />
      <path d="M 36 10 V 50 H 56" fill="none" stroke={stahl} strokeWidth="2.4" />
      <path d="M 40 10 V 50 H 22" fill="none" stroke={stahl} strokeWidth="2.4" opacity="0.55" />
    </Bild>
  );
}

/** Wand steht auf Decke */
export function DetailDeckeUnter({ geplant }: BildProps) {
  return (
    <Bild titel="Anschluss Decke unten">
      <Flaeche arten={["platte"]} geplant={geplant} x="4" y="44" width="72" height="12" />
      <Flaeche arten={["wand", "stuetze"]} geplant={geplant} x="30" y="6" width="16" height="38" />
      <path d="M 36 12 V 52 H 18" fill="none" stroke={stahl} strokeWidth="2.4" />
      <path d="M 40 12 V 52 H 58" fill="none" stroke={stahl} strokeWidth="2.4" opacity="0.55" />
    </Bild>
  );
}

/** Deckenanschluss oben – die Wand endet unter der Decke */
export function DetailDeckeUeber({ geplant }: BildProps) {
  return (
    <Bild titel="Anschluss Decke oben">
      <Flaeche arten={["platte", "traeger"]} geplant={geplant} x="4" y="6" width="72" height="12" />
      <Flaeche arten={["wand", "stuetze"]} geplant={geplant} x="30" y="18" width="16" height="38" />
      <path d="M 36 52 V 10 H 18" fill="none" stroke={stahl} strokeWidth="2.4" />
      <path d="M 40 52 V 10 H 58" fill="none" stroke={stahl} strokeWidth="2.4" opacity="0.55" />
    </Bild>
  );
}

/**
 * Wand – Decke – Wand: Die geplante Wand läuft über die Decke hinaus weiter.
 *
 * `seiten` sagt, wohin die Decke geht: beidseits, nur links oder nur rechts.
 * Die Wand darüber ist Bestand (sie wird nicht mitgeplant) und trägt deshalb
 * bewusst keine Arten.
 */
function DeckeDurch({ geplant, seiten }: BildProps & { seiten: "beide" | "links" | "rechts" }) {
  const links = seiten !== "rechts";
  const rechts = seiten !== "links";
  return (
    <Bild titel={`Wand läuft weiter, Decke ${seiten === "beide" ? "beidseits" : seiten}`}>
      {/* Decke, je nach Seite */}
      {links && (
        <Flaeche arten={["platte"]} geplant={geplant} x="2" y="24" width="30" height="11" />
      )}
      {rechts && (
        <Flaeche arten={["platte"]} geplant={geplant} x="48" y="24" width="30" height="11" />
      )}
      {/* Wand darüber: Bestand, läuft weiter */}
      <Flaeche arten={[]} geplant={geplant} x="32" y="2" width="16" height="22" />
      {/* geplante Wand darunter */}
      <Flaeche arten={["wand"]} geplant={geplant} x="32" y="35" width="16" height="23" />
      {/* Stoßeisen durch die Decke */}
      <line x1="36" y1="52" x2="36" y2="8" stroke={stahl} strokeWidth="2.4" />
      <line x1="44" y1="52" x2="44" y2="8" stroke={stahl} strokeWidth="2.4" opacity="0.55" />
      {/* Anschlusseisen für die Decke, nur wo sie weitergeht */}
      {links && <path d="M 34 44 V 30 H 14" fill="none" stroke={stahl} strokeWidth="2" />}
      {rechts && <path d="M 46 44 V 30 H 66" fill="none" stroke={stahl} strokeWidth="2" />}
    </Bild>
  );
}

export const DetailDeckeDurch = (p: BildProps) => <DeckeDurch {...p} seiten="beide" />;
export const DetailDeckeLinks = (p: BildProps) => <DeckeDurch {...p} seiten="links" />;
export const DetailDeckeRechts = (p: BildProps) => <DeckeDurch {...p} seiten="rechts" />;

/** Bauteil läuft weiter (Arbeitsfuge mit Übergreifung) */
export function DetailWandWeiter({ geplant }: BildProps) {
  return (
    <Bild titel="Wand läuft weiter">
      <Flaeche arten={["wand", "stuetze", "traeger"]} geplant={geplant} x="30" y="4" width="16" height="52" />
      <line x1="26" y1="30" x2="50" y2="30" stroke={kante} strokeDasharray="3 2" />
      <line x1="36" y1="8" x2="36" y2="40" stroke={stahl} strokeWidth="2.4" />
      <line x1="40" y1="20" x2="40" y2="52" stroke={stahl} strokeWidth="2.4" opacity="0.55" />
    </Bild>
  );
}

/** freier Rand mit Steckbügel (U) */
export function DetailFreierRand({ geplant }: BildProps) {
  return (
    <Bild titel="Freier Rand mit Steckbügeln">
      <Flaeche
        arten={["wand", "stuetze", "traeger", "platte", "fundament"]}
        geplant={geplant}
        x="30"
        y="4"
        width="16"
        height="52"
      />
      <path d="M 34 34 V 10 H 42 V 34" fill="none" stroke={stahl} strokeWidth="2.4" />
      <line x1="34" y1="18" x2="34" y2="52" stroke={stahl} strokeWidth="1.6" opacity="0.5" />
      <line x1="42" y1="18" x2="42" y2="52" stroke={stahl} strokeWidth="1.6" opacity="0.5" />
    </Bild>
  );
}

/* ---------- Anschlussdetails: Draufsichten (Ecke, Stoß) ---------- */

/** Eckausbildung, allgemein (Altbestand ohne Richtungsangabe) */
export function DetailEcke({ geplant }: BildProps) {
  return (
    <Bild titel="Eckausbildung">
      <Form
        arten={["wand", "traeger"]}
        geplant={geplant}
        d="M 12 4 H 28 V 40 H 76 V 56 H 12 Z"
      />
      <path d="M 18 8 V 48 H 70" fill="none" stroke={stahl} strokeWidth="2.4" />
      <path d="M 24 8 V 44 H 70" fill="none" stroke={stahl} strokeWidth="2.4" opacity="0.55" />
    </Bild>
  );
}

/**
 * Ecke in Draufsicht: Die geplante Wand endet, die anschließende Wand dreht
 * nach vorne (zur Ansichtsseite) oder nach hinten ab. Die Stahlmenge ist in
 * beiden Richtungen gleich – der Plan soll aber zeigen, wohin die Ecke geht.
 */
function Ecke({ geplant, nach }: BildProps & { nach: "vorne" | "hinten" }) {
  const vorne = nach === "vorne";
  // y-Lage des abdrehenden Schenkels
  const sy = vorne ? 36 : 2;
  return (
    <Bild titel={`Ecke nach ${nach}`}>
      <Flaeche arten={["wand"]} geplant={geplant} x="2" y="24" width="46" height="12" />
      <Flaeche arten={[]} geplant={geplant} x="36" y={sy} width="12" height="22" />
      <path
        d={vorne ? "M 6 28 H 40 V 54" : "M 6 32 H 40 V 6"}
        fill="none"
        stroke={stahl}
        strokeWidth="2.4"
      />
      <path
        d={vorne ? "M 6 32 H 44 V 54" : "M 6 28 H 44 V 6"}
        fill="none"
        stroke={stahl}
        strokeWidth="2.4"
        opacity="0.55"
      />
    </Bild>
  );
}

export const DetailEckeVorne = (p: BildProps) => <Ecke {...p} nach="vorne" />;
export const DetailEckeHinten = (p: BildProps) => <Ecke {...p} nach="hinten" />;

/** Wandstoß (T-Anschluss), allgemein (Altbestand ohne Richtungsangabe) */
export function DetailWandstoss({ geplant }: BildProps) {
  return (
    <Bild titel="Wandstoß (T-Anschluss)">
      <Flaeche
        arten={["wand", "traeger", "platte", "fundament"]}
        geplant={geplant}
        x="4"
        y="24"
        width="52"
        height="14"
      />
      <Flaeche arten={["stuetze"]} geplant={geplant} x="56" y="4" width="16" height="52" />
      <line x1="30" y1="29" x2="66" y2="29" stroke={stahl} strokeWidth="2.4" />
      <line x1="30" y1="33" x2="66" y2="33" stroke={stahl} strokeWidth="2.4" opacity="0.55" />
    </Bild>
  );
}

/**
 * T-Stoß in Draufsicht: Die geplante Wand stößt an eine bestehende Wand, die
 * nach vorne oder nach hinten weiterläuft. Gerade Stoßeisen mit voller
 * Übergreifung – anders als bei der Ecke, wo abgewinkelt wird.
 */
function Wandstoss({ geplant, nach }: BildProps & { nach: "vorne" | "hinten" }) {
  const vorne = nach === "vorne";
  return (
    <Bild titel={`T-Stoß nach ${nach}`}>
      <Flaeche arten={["wand"]} geplant={geplant} x="2" y="24" width="46" height="12" />
      <Flaeche arten={[]} geplant={geplant} x="48" y={vorne ? 24 : 2} width="12" height="34" />
      <line x1="24" y1="28" x2="58" y2="28" stroke={stahl} strokeWidth="2.4" />
      <line x1="24" y1="32" x2="58" y2="32" stroke={stahl} strokeWidth="2.4" opacity="0.55" />
    </Bild>
  );
}

export const DetailStossVorne = (p: BildProps) => <Wandstoss {...p} nach="vorne" />;
export const DetailStossHinten = (p: BildProps) => <Wandstoss {...p} nach="hinten" />;

/* ---------- Auflager, Sturz ---------- */

/** Deckenrand auf Wand aufgelagert */
export function DetailAuflager({ geplant }: BildProps) {
  return (
    <Bild titel="Auflager auf Wand">
      <Flaeche
        arten={["platte", "traeger", "fundament"]}
        geplant={geplant}
        x="4"
        y="20"
        width="60"
        height="14"
      />
      <Flaeche arten={["wand", "stuetze"]} geplant={geplant} x="48" y="34" width="16" height="22" />
      <line x1="8" y1="30" x2="60" y2="30" stroke={stahl} strokeWidth="2.4" />
      <path d="M 40 24 H 58 V 30" fill="none" stroke={stahl} strokeWidth="2" opacity="0.6" />
    </Bild>
  );
}

/** Sturz über Öffnung (für die Vorschlagsliste im Öffnungsschritt) */
export function DetailSturz({ geplant }: BildProps) {
  return (
    <Bild titel="Sturzbewehrung">
      <Flaeche arten={["wand"]} geplant={geplant} x="6" y="4" width="68" height="52" />
      <rect x="24" y="22" width="32" height="34" fill="#fff" stroke={kante} />
      <line x1="12" y1="16" x2="68" y2="16" stroke={stahl} strokeWidth="2.6" />
      <line x1="18" y1="26" x2="30" y2="14" stroke={stahl} strokeWidth="2" />
      <line x1="62" y1="26" x2="50" y2="14" stroke={stahl} strokeWidth="2" />
    </Bild>
  );
}

/* ---------- Gründung: was oben anschließt ---------- */

/** Fundament mit aufgehender Ortbetonstütze/-wand: Steckeisen */
export function DetailFundamentOrtbeton({ geplant }: BildProps) {
  return (
    <Bild titel="Aufgehendes Ortbetonbauteil">
      <Flaeche arten={["fundament", "platte"]} geplant={geplant} x="8" y="36" width="64" height="18" />
      <Flaeche arten={[]} geplant={geplant} x="32" y="8" width="16" height="28" />
      <path d="M 36 12 V 48 H 58" fill="none" stroke={stahl} strokeWidth="2.4" />
      <path d="M 44 12 V 48 H 22" fill="none" stroke={stahl} strokeWidth="2.4" opacity="0.55" />
      <line x1="8" y1="56" x2="72" y2="56" stroke={kante} strokeWidth="1" />
    </Bild>
  );
}

/** Fundament mit Köcher für eine Fertigteilstütze */
export function DetailFundamentKoecher({ geplant }: BildProps) {
  return (
    <Bild titel="Fertigteilstütze im Köcher">
      <Form
        arten={["fundament", "platte"]}
        geplant={geplant}
        d="M 8 30 H 30 V 50 H 50 V 30 H 72 V 54 H 8 Z"
      />
      <Flaeche arten={[]} geplant={geplant} x="32" y="6" width="16" height="44" />
      <line x1="12" y1="46" x2="68" y2="46" stroke={stahl} strokeWidth="2.2" />
      <line x1="12" y1="34" x2="28" y2="34" stroke={stahl} strokeWidth="1.8" />
      <line x1="52" y1="34" x2="68" y2="34" stroke={stahl} strokeWidth="1.8" />
      <line x1="8" y1="56" x2="72" y2="56" stroke={kante} strokeWidth="1" />
    </Bild>
  );
}

/** Fundament mit aufgehendem Mauerwerk: keine Anschlusseisen */
export function DetailFundamentMauerwerk({ geplant }: BildProps) {
  return (
    <Bild titel="Aufgehendes Mauerwerk">
      <Flaeche arten={["fundament", "platte"]} geplant={geplant} x="8" y="36" width="64" height="18" />
      <Flaeche arten={[]} geplant={geplant} x="30" y="8" width="20" height="26" />
      {[13, 17.5, 22, 26.5, 31].map((y) => (
        <line key={y} x1="30" y1={y} x2="50" y2={y} stroke={BESTAND_KANTE} strokeWidth="0.7" />
      ))}
      {/* Abdichtung zwischen Fundament und Mauerwerk */}
      <line x1="28" y1="35" x2="52" y2="35" stroke={kante} strokeWidth="1.4" />
      <line x1="12" y1="45" x2="68" y2="45" stroke={stahl} strokeWidth="2.2" />
      <line x1="8" y1="56" x2="72" y2="56" stroke={kante} strokeWidth="1" />
    </Bild>
  );
}

/* ---------- Zuordnung bildId → Vorschaubild ---------- */

/**
 * Die Bauteilmodule in lib/bauteile/ bleiben frei von React und verweisen
 * deshalb nur über eine `bildId` auf ihr Vorschaubild. Hier wird daraus das
 * konkrete SVG.
 *
 * `arten` zählt auf, welche Bauteile das Bild überhaupt enthält. Daran
 * erkennt `Detailbild`, ob es das geplante Teil hervorheben kann – und
 * scripts/test-berechnung.ts prüft damit, dass jedes Bauteil in jedem seiner
 * Detailbilder auch vorkommt.
 */
export const DETAILBILDER: Record<
  string,
  { bild: (p: BildProps) => React.ReactElement; arten: Teilart[] }
> = {
  // Bauteil-Icons (neutral, kein geplantes Teil hervorzuheben)
  icon_wand: { bild: IconWand, arten: [] },
  icon_deckenplatte: { bild: IconDeckenplatte, arten: [] },
  icon_bodenplatte: { bild: IconBodenplatte, arten: [] },
  icon_stuetze: { bild: IconStuetze, arten: [] },
  icon_traeger: { bild: IconTraeger, arten: [] },
  icon_streifenfundament: { bild: IconStreifenfundament, arten: [] },
  icon_einzelfundament: { bild: IconEinzelfundament, arten: [] },
  icon_stuetzmauer: { bild: IconStuetzmauer, arten: [] },
  // Anschlussdetails
  bodenplatte: {
    bild: DetailBodenplatte,
    arten: ["platte", "fundament", "wand", "stuetze"],
  },
  streifenfundament: {
    bild: DetailStreifenfundament,
    arten: ["fundament", "platte", "wand", "stuetze"],
  },
  decke_unter: { bild: DetailDeckeUnter, arten: ["platte", "wand", "stuetze"] },
  decke_ueber: {
    bild: DetailDeckeUeber,
    arten: ["platte", "traeger", "wand", "stuetze"],
  },
  decke_durch: { bild: DetailDeckeDurch, arten: ["platte", "wand"] },
  decke_links: { bild: DetailDeckeLinks, arten: ["platte", "wand"] },
  decke_rechts: { bild: DetailDeckeRechts, arten: ["platte", "wand"] },
  wand_weiter: { bild: DetailWandWeiter, arten: ["wand", "stuetze", "traeger"] },
  freier_rand: {
    bild: DetailFreierRand,
    arten: ["wand", "stuetze", "traeger", "platte", "fundament"],
  },
  ecke: { bild: DetailEcke, arten: ["wand", "traeger"] },
  ecke_vorne: { bild: DetailEckeVorne, arten: ["wand"] },
  ecke_hinten: { bild: DetailEckeHinten, arten: ["wand"] },
  wandstoss: {
    bild: DetailWandstoss,
    arten: ["wand", "traeger", "platte", "fundament", "stuetze"],
  },
  stoss_vorne: { bild: DetailStossVorne, arten: ["wand"] },
  stoss_hinten: { bild: DetailStossHinten, arten: ["wand"] },
  auflager: {
    bild: DetailAuflager,
    arten: ["platte", "traeger", "fundament", "wand", "stuetze"],
  },
  sturz: { bild: DetailSturz, arten: ["wand"] },
  fundament_ortbeton: {
    bild: DetailFundamentOrtbeton,
    arten: ["fundament", "platte"],
  },
  fundament_koecher: {
    bild: DetailFundamentKoecher,
    arten: ["fundament", "platte"],
  },
  fundament_mauerwerk: {
    bild: DetailFundamentMauerwerk,
    arten: ["fundament", "platte"],
  },
};

/**
 * Vorschaubild zu einer bildId.
 *
 * `bauteil` ist das Bauteil, das gerade geplant wird. Ist es angegeben und
 * kommt es im Bild vor, wird es hervorgehoben und der Rest als Bestand
 * gezeichnet; sonst bleibt das Bild neutral.
 */
export function Detailbild({ bildId, bauteil }: { bildId: string; bauteil?: string }) {
  const eintrag = DETAILBILDER[bildId] ?? {
    bild: DetailFreierRand,
    arten: [] as Teilart[],
  };
  const moeglich = bauteil ? BAUTEIL_ARTEN[bauteil] ?? [] : [];
  const geplant = moeglich.filter((a) => eintrag.arten.includes(a));
  const Bild = eintrag.bild;
  return <Bild geplant={geplant} />;
}
