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
 *
 * GLEICHE PROPORTIONEN
 * Innerhalb einer Auswahlreihe ist die geplante Wand in JEDEM Bild dasselbe
 * Rechteck an derselben Stelle (Konstanten unten). Nur was daran anschließt,
 * ändert sich. Beim Vergleich von sechs kleinen Bildern nebeneinander soll
 * das Auge den Unterschied sehen, nicht eine andere Wanddicke.
 */

const beton = "#c8cdd4";
const stahl = "#e8590c";
const kante = "#1c2430";

/** geplantes Bauteil: getönt, kräftige Kante */
const GEPLANT_FUELLUNG = "#b7d3ee";
/** Bestand: blass, gestrichelte Kante */
const BESTAND_FUELLUNG = "#dde2e8";
const BESTAND_KANTE = "#98a1ab";

/* ---------- Einheitliche Geometrie (Zeichenfläche 80 × 60) ---------- */

/** Wanddicke – im Schnitt wie in der Draufsicht dieselbe */
const WD = 20;
/** linke Kante der Wand im Schnitt (Mitte der Zeichenfläche) */
const WX = 30;
/** Deckendicke */
const DD = 11;

/* Reihe „Anschluss oben": Wand unten, Decke darüber */
const O_WY = 24; // Oberkante der geplanten Wand
const O_WH = 33; // Höhe der geplanten Wand
const O_DY = O_WY - DD; // Oberkante der Decke

/* Reihe „Anschluss unten": Wand oben, Gründung darunter */
const U_WY = 3;
const U_WH = 38;
const U_GY = U_WY + U_WH; // Oberkante der Gründung
const U_GH = 13;

/* Reihe „Anschluss links/rechts": Draufsicht, Wand waagrecht */
const S_WY = 20; // Oberkante des Wandstreifens
const S_WX = 30; // Beginn der geplanten Wand (das Anschlussende liegt links)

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

/** Bewehrungslinie */
function Stab({ d, schwach }: { d: string; schwach?: boolean }) {
  return (
    <path
      d={d}
      fill="none"
      stroke={stahl}
      strokeWidth="2.4"
      opacity={schwach ? 0.55 : 1}
    />
  );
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

/* ================================================================== */
/* Schnitt: Anschluss unten – die Wand steht auf etwas                 */
/* ================================================================== */

/** Wandstumpf der Reihe „unten" – in jedem Bild dasselbe Rechteck */
function WandUnten({ geplant }: BildProps) {
  return (
    <Flaeche arten={["wand", "stuetze"]} geplant={geplant} x={WX} y={U_WY} width={WD} height={U_WH} />
  );
}

/** Wand auf Bodenplatte: L-förmige Anschlusseisen */
export function DetailBodenplatte({ geplant }: BildProps) {
  return (
    <Bild titel="Anschluss Bodenplatte">
      <Flaeche arten={["platte", "fundament"]} geplant={geplant} x="4" y={U_GY} width="72" height={U_GH} />
      <WandUnten geplant={geplant} />
      <Stab d="M 35 8 V 48 H 12" />
      <Stab d="M 45 8 V 48 H 68" schwach />
    </Bild>
  );
}

/** Wand auf Streifenfundament */
export function DetailStreifenfundament({ geplant }: BildProps) {
  return (
    <Bild titel="Anschluss Streifenfundament">
      <Flaeche arten={["fundament", "platte"]} geplant={geplant} x="16" y={U_GY} width="48" height={U_GH} />
      <WandUnten geplant={geplant} />
      <Stab d="M 35 8 V 48 H 22" />
      <Stab d="M 45 8 V 48 H 58" schwach />
    </Bild>
  );
}

/** Wand steht auf einer Decke */
export function DetailDeckeUnter({ geplant }: BildProps) {
  return (
    <Bild titel="Anschluss Decke unten">
      <Flaeche arten={["platte"]} geplant={geplant} x="2" y={U_GY} width="76" height={U_GH} />
      <WandUnten geplant={geplant} />
      <Stab d="M 35 8 V 48 H 12" />
      <Stab d="M 45 8 V 48 H 68" schwach />
    </Bild>
  );
}

/** Freier unterer Rand: Steckbügel fassen die Bewehrung ein */
export function DetailRandUnten({ geplant }: BildProps) {
  return (
    <Bild titel="Freier unterer Rand">
      <WandUnten geplant={geplant} />
      <Stab d="M 34 22 V 37 H 46 V 22" />
      <Stab d="M 34 8 V 30" schwach />
      <Stab d="M 46 8 V 30" schwach />
    </Bild>
  );
}

/* ================================================================== */
/* Schnitt: Anschluss oben – was über der Wand liegt                   */
/* ================================================================== */

/** Wandstumpf der Reihe „oben" – in jedem Bild dasselbe Rechteck */
function WandOben({ geplant }: BildProps) {
  return (
    <Flaeche arten={["wand", "stuetze"]} geplant={geplant} x={WX} y={O_WY} width={WD} height={O_WH} />
  );
}

/**
 * Decke über der Wand.
 *
 * `seiten` sagt, wohin die Decke läuft. Sie wird dabei IMMER durch die Wand
 * durchgezogen – eine Decke, die an der Wandkante aufhört, gibt es nicht;
 * sie liegt auf der Wand auf bzw. bindet in sie ein.
 *
 * `weiter` heißt: Die Wand läuft über die Decke hinaus weiter (die Wand
 * darüber ist Bestand und wird nicht mitgeplant). Dann werden die
 * senkrechten Stäbe als Stoß durch die Decke geführt; sonst biegen sie in
 * die Decke ab.
 */
function DeckeOben({
  geplant,
  seiten,
  weiter,
}: BildProps & { seiten: "beide" | "links" | "rechts"; weiter?: boolean }) {
  const links = seiten !== "rechts";
  const rechts = seiten !== "links";
  const dx = links ? 2 : WX;
  const dBreite = (rechts ? 78 : WX + WD) - dx;
  const titel =
    `Decke ${seiten === "beide" ? "beidseits" : "nur " + seiten}` +
    (weiter ? ", Wand läuft weiter" : ", Wand endet");
  return (
    <Bild titel={titel}>
      {/* Decke zuerst: Die Wandstücke stoßen darauf bzw. darunter an. */}
      <Flaeche arten={["platte"]} geplant={geplant} x={dx} y={O_DY} width={dBreite} height={DD} />
      {weiter && (
        <Flaeche arten={[]} geplant={geplant} x={WX} y="2" width={WD} height={O_DY - 2} />
      )}
      <WandOben geplant={geplant} />
      {weiter ? (
        <>
          {/* Stoßeisen durch die Decke */}
          <Stab d="M 35 52 V 5" />
          <Stab d="M 45 52 V 5" schwach />
          {/* Anschlusseisen für die Decke, nur wo sie weitergeht */}
          {links && <Stab d="M 33 44 V 19 H 14" schwach />}
          {rechts && <Stab d="M 47 44 V 19 H 66" schwach />}
        </>
      ) : (
        <>
          <Stab d={`M 35 52 V 19 H ${links ? 12 : 56}`} />
          <Stab d={`M 45 52 V 19 H ${rechts ? 68 : 24}`} schwach />
        </>
      )}
    </Bild>
  );
}

/** Wand läuft weiter – Arbeitsfuge, ohne Decke */
export function DetailWandWeiterOben({ geplant }: BildProps) {
  return (
    <Bild titel="Wand läuft weiter (Arbeitsfuge)">
      <Flaeche arten={[]} geplant={geplant} x={WX} y="2" width={WD} height={O_WY - 2} />
      <WandOben geplant={geplant} />
      <line x1={WX - 4} y1={O_WY} x2={WX + WD + 4} y2={O_WY} stroke={kante} strokeDasharray="3 2" />
      <Stab d="M 35 52 V 12" />
      <Stab d="M 45 44 V 5" schwach />
    </Bild>
  );
}

/** Freier oberer Rand (Attika): Steckbügel */
export function DetailRandOben({ geplant }: BildProps) {
  return (
    <Bild titel="Freier oberer Rand">
      <WandOben geplant={geplant} />
      <Stab d="M 34 42 V 28 H 46 V 42" />
      <Stab d="M 34 36 V 54" schwach />
      <Stab d="M 46 36 V 54" schwach />
    </Bild>
  );
}

/* ================================================================== */
/* Draufsicht: Anschluss links und rechts                              */
/* ================================================================== */

/**
 * Die seitlichen Anschlüsse zeigen die Wand in der DRAUFSICHT: Nur so lässt
 * sich zeigen, wohin eine Ecke abdreht. Das Anschlussende liegt links;
 * für die rechte Wandseite wird dasselbe Bild gespiegelt (`rechts`) –
 * zwei Zeichnungen, die auseinanderlaufen können, wären ein Fehler, der
 * niemandem auffällt.
 *
 * „vorne" ist in der Draufsicht unten (zur Ansichtsseite hin), „hinten"
 * oben. Beim Spiegeln bleibt das so: Gespiegelt wird nur links/rechts.
 */
interface SeiteProps extends BildProps {
  rechts?: boolean;
}

function Draufsicht({
  children,
  titel,
  rechts,
}: {
  children: React.ReactNode;
  titel: string;
  rechts?: boolean;
}) {
  return (
    <Bild titel={titel}>
      <g transform={rechts ? "translate(80,0) scale(-1,1)" : undefined}>{children}</g>
    </Bild>
  );
}

/** Die geplante Wand – in jedem Bild der Reihe dasselbe Rechteck */
function WandSeite({ geplant }: BildProps) {
  return (
    <Flaeche arten={["wand"]} geplant={geplant} x={S_WX} y={S_WY} width={78 - S_WX} height={WD} />
  );
}

/** Gerade Bewehrung längs der Wand, über das Anschlussende hinaus */
function StaebeLaengs({ bis }: { bis: number }) {
  return (
    <>
      <Stab d={`M 50 25 H ${bis}`} />
      <Stab d={`M 50 35 H ${bis}`} schwach />
    </>
  );
}

export function SeiteFrei({ geplant, rechts }: SeiteProps) {
  return (
    <Draufsicht titel="Freies Wandende" rechts={rechts}>
      <WandSeite geplant={geplant} />
      <Stab d="M 46 25 H 35 V 35 H 46" />
      <Stab d="M 40 25 H 62" schwach />
      <Stab d="M 40 35 H 62" schwach />
    </Draufsicht>
  );
}

export function SeiteWeiter({ geplant, rechts }: SeiteProps) {
  return (
    <Draufsicht titel="Wand läuft weiter" rechts={rechts}>
      <Flaeche arten={[]} geplant={geplant} x="2" y={S_WY} width={S_WX - 2} height={WD} />
      <WandSeite geplant={geplant} />
      <line x1={S_WX} y1={S_WY - 4} x2={S_WX} y2={S_WY + WD + 4} stroke={kante} strokeDasharray="3 2" />
      <StaebeLaengs bis={12} />
    </Draufsicht>
  );
}

/**
 * Ecke: Die Wand dreht ab, die Eckeisen werden abgewinkelt geführt.
 *
 * Der abdrehende Schenkel schließt bündig an die Wand an – die Außenkanten
 * laufen durch. Genau daran ist die Ecke vom T-Stoß zu unterscheiden, bei
 * dem die Querwand über die Wand hinaus weiterläuft.
 */
function SeiteEcke({ geplant, rechts, nach }: SeiteProps & { nach: "vorne" | "hinten" }) {
  const hinten = nach === "hinten";
  return (
    <Draufsicht titel={`Ecke nach ${nach}`} rechts={rechts}>
      <Flaeche
        arten={[]}
        geplant={geplant}
        x={S_WX - WD}
        y={hinten ? 2 : S_WY}
        width={WD}
        height={S_WY + WD - 2}
      />
      <WandSeite geplant={geplant} />
      <Stab d={`M 56 25 H 20 V ${hinten ? 6 : 54}`} />
      <Stab d={`M 56 35 H 26 V ${hinten ? 6 : 54}`} schwach />
    </Draufsicht>
  );
}

/** Wand läuft weiter und eine Wand zweigt ab */
function SeiteAbzweig({ geplant, rechts, nach }: SeiteProps & { nach: "vorne" | "hinten" }) {
  const hinten = nach === "hinten";
  const sy = hinten ? 2 : S_WY + WD;
  return (
    <Draufsicht titel={`Wand läuft weiter, Abzweig nach ${nach}`} rechts={rechts}>
      <Flaeche arten={[]} geplant={geplant} x="2" y={S_WY} width={S_WX - 2} height={WD} />
      <Flaeche arten={[]} geplant={geplant} x="8" y={sy} width={WD} height={S_WY - 2} />
      <WandSeite geplant={geplant} />
      <line x1={S_WX} y1={S_WY - 4} x2={S_WX} y2={S_WY + WD + 4} stroke={kante} strokeDasharray="3 2" />
      <StaebeLaengs bis={12} />
      <Stab d={`M 18 28 V ${hinten ? 8 : 52}`} schwach />
    </Draufsicht>
  );
}

/** T-Stoß: Die Wand stößt an eine bestehende Wand, die quer weiterläuft */
function SeiteStoss({ geplant, rechts, nach }: SeiteProps & { nach: "vorne" | "hinten" }) {
  const hinten = nach === "hinten";
  return (
    <Draufsicht titel={`T-Stoß nach ${nach}`} rechts={rechts}>
      <Flaeche
        arten={[]}
        geplant={geplant}
        x={S_WX - WD}
        y={hinten ? 2 : 10}
        width={WD}
        height="48"
      />
      <WandSeite geplant={geplant} />
      <StaebeLaengs bis={14} />
    </Draufsicht>
  );
}

/** Kreuzstoß: Die Querwand läuft nach vorne und hinten durch */
export function SeiteKreuz({ geplant, rechts }: SeiteProps) {
  return (
    <Draufsicht titel="Kreuzstoß" rechts={rechts}>
      <Flaeche arten={[]} geplant={geplant} x="2" y={S_WY} width="8" height={WD} />
      <Flaeche arten={[]} geplant={geplant} x={S_WX - WD} y="2" width={WD} height="56" />
      <WandSeite geplant={geplant} />
      <StaebeLaengs bis={14} />
    </Draufsicht>
  );
}

export const SeiteEckeVorne = (p: SeiteProps) => <SeiteEcke {...p} nach="vorne" />;
export const SeiteEckeHinten = (p: SeiteProps) => <SeiteEcke {...p} nach="hinten" />;
export const SeiteAbzweigVorne = (p: SeiteProps) => <SeiteAbzweig {...p} nach="vorne" />;
export const SeiteAbzweigHinten = (p: SeiteProps) => <SeiteAbzweig {...p} nach="hinten" />;
export const SeiteStossVorne = (p: SeiteProps) => <SeiteStoss {...p} nach="vorne" />;
export const SeiteStossHinten = (p: SeiteProps) => <SeiteStoss {...p} nach="hinten" />;

/* ================================================================== */
/* Bilder anderer Bauteile                                             */
/* ================================================================== */

/** Deckenanschluss oben, allgemein (Stütze, Träger, Gründung) */
export function DetailDeckeUeber({ geplant }: BildProps) {
  return (
    <Bild titel="Anschluss Decke oben">
      <Flaeche arten={["platte", "traeger"]} geplant={geplant} x="2" y="6" width="76" height={DD} />
      <Flaeche arten={["wand", "stuetze"]} geplant={geplant} x={WX} y="17" width={WD} height="39" />
      <Stab d="M 35 52 V 11 H 12" />
      <Stab d="M 45 52 V 11 H 68" schwach />
    </Bild>
  );
}

/** Bauteil läuft weiter (Arbeitsfuge), allgemeiner Schnitt */
export function DetailWandWeiter({ geplant }: BildProps) {
  return (
    <Bild titel="Bauteil läuft weiter">
      <Flaeche
        arten={["wand", "stuetze", "traeger"]}
        geplant={geplant}
        x={WX}
        y="4"
        width={WD}
        height="52"
      />
      <line x1={WX - 4} y1="30" x2={WX + WD + 4} y2="30" stroke={kante} strokeDasharray="3 2" />
      <Stab d="M 35 8 V 40" />
      <Stab d="M 45 20 V 52" schwach />
    </Bild>
  );
}

/** Freier Rand mit Steckbügeln, allgemeiner Schnitt */
export function DetailFreierRand({ geplant }: BildProps) {
  return (
    <Bild titel="Freier Rand mit Steckbügeln">
      <Flaeche
        arten={["wand", "stuetze", "traeger", "platte", "fundament"]}
        geplant={geplant}
        x={WX}
        y="4"
        width={WD}
        height="52"
      />
      <Stab d="M 34 34 V 11 H 46 V 34" />
      <Stab d="M 34 22 V 52" schwach />
      <Stab d="M 46 22 V 52" schwach />
    </Bild>
  );
}

/** Eckausbildung, allgemein (Träger-Rahmenknoten, alte Wandauswahl) */
export function DetailEcke({ geplant }: BildProps) {
  return (
    <Bild titel="Eckausbildung">
      <Form
        arten={["wand", "traeger"]}
        geplant={geplant}
        d="M 12 4 H 32 V 38 H 76 V 56 H 12 Z"
      />
      <Stab d="M 18 8 V 50 H 70" />
      <Stab d="M 26 8 V 44 H 70" schwach />
    </Bild>
  );
}

/** Wandstoß (T-Anschluss), allgemein */
export function DetailWandstoss({ geplant }: BildProps) {
  return (
    <Bild titel="Wandstoß (T-Anschluss)">
      <Flaeche
        arten={["wand", "traeger", "platte", "fundament"]}
        geplant={geplant}
        x="4"
        y="22"
        width="52"
        height={WD}
      />
      <Flaeche arten={["stuetze"]} geplant={geplant} x="56" y="4" width={WD} height="52" />
      <Stab d="M 30 28 H 68" />
      <Stab d="M 30 36 H 68" schwach />
    </Bild>
  );
}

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
      <Flaeche arten={["wand", "stuetze"]} geplant={geplant} x="44" y="34" width={WD} height="22" />
      <Stab d="M 8 30 H 60" />
      <Stab d="M 40 24 H 58 V 30" schwach />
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
      <Flaeche arten={["fundament", "platte"]} geplant={geplant} x="8" y={U_GY} width="64" height="16" />
      <Flaeche arten={[]} geplant={geplant} x={WX} y="8" width={WD} height={U_GY - 8} />
      <Stab d="M 35 12 V 50 H 58" />
      <Stab d="M 45 12 V 50 H 22" schwach />
      <line x1="8" y1="58" x2="72" y2="58" stroke={kante} strokeWidth="1" />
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
        d="M 8 30 H 28 V 52 H 52 V 30 H 72 V 56 H 8 Z"
      />
      <Flaeche arten={[]} geplant={geplant} x={WX} y="6" width={WD} height="46" />
      <Stab d="M 12 48 H 68" />
      <Stab d="M 12 36 H 26" schwach />
      <Stab d="M 54 36 H 68" schwach />
    </Bild>
  );
}

/** Fundament mit aufgehendem Mauerwerk: keine Anschlusseisen */
export function DetailFundamentMauerwerk({ geplant }: BildProps) {
  return (
    <Bild titel="Aufgehendes Mauerwerk">
      <Flaeche arten={["fundament", "platte"]} geplant={geplant} x="8" y={U_GY} width="64" height="16" />
      <Flaeche arten={[]} geplant={geplant} x={WX - 2} y="10" width={WD + 4} height={U_GY - 10} />
      {[14, 19, 24, 29, 34].map((y) => (
        <line key={y} x1={WX - 2} y1={y} x2={WX + WD + 2} y2={y} stroke={BESTAND_KANTE} strokeWidth="0.7" />
      ))}
      {/* Abdichtung zwischen Fundament und Mauerwerk */}
      <line x1={WX - 6} y1={U_GY} x2={WX + WD + 6} y2={U_GY} stroke={kante} strokeWidth="1.6" />
      <Stab d="M 12 48 H 68" />
      <line x1="8" y1="58" x2="72" y2="58" stroke={kante} strokeWidth="1" />
    </Bild>
  );
}

/* ---------- Zuordnung bildId → Vorschaubild ---------- */

interface Eintrag {
  bild: (p: BildProps) => React.ReactElement;
  arten: Teilart[];
}

/**
 * Die seitlichen Anschlüsse gibt es zweimal: `l_…` mit dem Anschlussende
 * links und `r_…` gespiegelt. Beide entstehen aus derselben Zeichnung.
 */
const SEITEN: Record<string, (p: SeiteProps) => React.ReactElement> = {
  frei: SeiteFrei,
  weiter: SeiteWeiter,
  ecke_vorne: SeiteEckeVorne,
  ecke_hinten: SeiteEckeHinten,
  abzweig_vorne: SeiteAbzweigVorne,
  abzweig_hinten: SeiteAbzweigHinten,
  stoss_vorne: SeiteStossVorne,
  stoss_hinten: SeiteStossHinten,
  kreuz: SeiteKreuz,
};

const seitenBilder: Record<string, Eintrag> = {};
for (const [id, Bild] of Object.entries(SEITEN)) {
  seitenBilder[`l_${id}`] = { bild: (p) => <Bild {...p} />, arten: ["wand"] };
  seitenBilder[`r_${id}`] = { bild: (p) => <Bild {...p} rechts />, arten: ["wand"] };
}

/**
 * `arten` zählt auf, welche Bauteile das Bild überhaupt enthält. Daran
 * erkennt `Detailbild`, ob es das geplante Teil hervorheben kann – und
 * scripts/test-berechnung.ts prüft damit, dass jedes Bauteil in jedem seiner
 * Detailbilder auch vorkommt.
 */
export const DETAILBILDER: Record<string, Eintrag> = {
  // Bauteil-Icons (neutral, kein geplantes Teil hervorzuheben)
  icon_wand: { bild: IconWand, arten: [] },
  icon_deckenplatte: { bild: IconDeckenplatte, arten: [] },
  icon_bodenplatte: { bild: IconBodenplatte, arten: [] },
  icon_stuetze: { bild: IconStuetze, arten: [] },
  icon_traeger: { bild: IconTraeger, arten: [] },
  icon_streifenfundament: { bild: IconStreifenfundament, arten: [] },
  icon_einzelfundament: { bild: IconEinzelfundament, arten: [] },
  icon_stuetzmauer: { bild: IconStuetzmauer, arten: [] },
  // Anschluss unten
  bodenplatte: { bild: DetailBodenplatte, arten: ["platte", "fundament", "wand", "stuetze"] },
  streifenfundament: {
    bild: DetailStreifenfundament,
    arten: ["fundament", "platte", "wand", "stuetze"],
  },
  decke_unter: { bild: DetailDeckeUnter, arten: ["platte", "wand", "stuetze"] },
  rand_unten: { bild: DetailRandUnten, arten: ["wand", "stuetze"] },
  // Anschluss oben
  decke_beid_ende: { bild: (p) => <DeckeOben {...p} seiten="beide" />, arten: ["platte", "wand"] },
  decke_beid_weiter: {
    bild: (p) => <DeckeOben {...p} seiten="beide" weiter />,
    arten: ["platte", "wand"],
  },
  decke_links_ende: { bild: (p) => <DeckeOben {...p} seiten="links" />, arten: ["platte", "wand"] },
  decke_links_weiter: {
    bild: (p) => <DeckeOben {...p} seiten="links" weiter />,
    arten: ["platte", "wand"],
  },
  decke_rechts_ende: {
    bild: (p) => <DeckeOben {...p} seiten="rechts" />,
    arten: ["platte", "wand"],
  },
  decke_rechts_weiter: {
    bild: (p) => <DeckeOben {...p} seiten="rechts" weiter />,
    arten: ["platte", "wand"],
  },
  wand_weiter_oben: { bild: DetailWandWeiterOben, arten: ["wand"] },
  rand_oben: { bild: DetailRandOben, arten: ["wand", "stuetze"] },
  // Anschluss links und rechts (Draufsicht, gespiegelt)
  ...seitenBilder,
  // Bilder anderer Bauteile
  decke_ueber: { bild: DetailDeckeUeber, arten: ["platte", "traeger", "wand", "stuetze"] },
  wand_weiter: { bild: DetailWandWeiter, arten: ["wand", "stuetze", "traeger"] },
  freier_rand: {
    bild: DetailFreierRand,
    arten: ["wand", "stuetze", "traeger", "platte", "fundament"],
  },
  ecke: { bild: DetailEcke, arten: ["wand", "traeger"] },
  wandstoss: {
    bild: DetailWandstoss,
    arten: ["wand", "traeger", "platte", "fundament", "stuetze"],
  },
  auflager: {
    bild: DetailAuflager,
    arten: ["platte", "traeger", "fundament", "wand", "stuetze"],
  },
  sturz: { bild: DetailSturz, arten: ["wand"] },
  fundament_ortbeton: { bild: DetailFundamentOrtbeton, arten: ["fundament", "platte"] },
  fundament_koecher: { bild: DetailFundamentKoecher, arten: ["fundament", "platte"] },
  fundament_mauerwerk: { bild: DetailFundamentMauerwerk, arten: ["fundament", "platte"] },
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
