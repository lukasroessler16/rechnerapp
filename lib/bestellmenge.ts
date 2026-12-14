/**
 * Bestellmengen für Baustahl.
 *
 * WARUM EIN EIGENES MODUL
 * Eine Bestellmenge ist keine Anzeige, sondern eine Anweisung: Danach wird
 * Stahl geordert. Sie darf deshalb NIE unter dem liegen, was gerechnet wurde
 * – auch nicht um ein Kilogramm durch Rundung.
 *
 * Bis 14.12.2026 stand auf der Stückliste `(gesamt × 1,05)` mit null
 * Nachkommastellen, kaufmännisch gerundet. Bei 399,5 kg ergibt das
 * 419,475 kg und angezeigt wurden 419 kg – also WENIGER als die 5 %
 * Reserve, die daneben versprochen wurde. Wer danach bestellt, steht mit
 * einem halben Kilo zu wenig auf der Baustelle. Deshalb wird hier
 * aufgerundet, und zwar an genau einer Stelle für alle Dokumente.
 */

/**
 * Reserve auf die rechnerische Stahlmenge [-].
 *
 * Deckt Verschnitt beim Ablängen, Biegetoleranzen und den Stab, der beim
 * Einbau verloren geht. 5 % ist der gängige, zurückhaltende Ansatz –
 * dieselbe Größenordnung wie beim Beton (siehe lib/beton.ts).
 */
export const STAHL_RESERVE = 0.05;

/**
 * Empfohlene Bestellmenge Baustahl [kg], auf ganze Kilogramm AUFGERUNDET.
 *
 * @param kg rechnerisch ermittelte Stahlmasse
 */
export function stahlBestellmenge(kg: number): number {
  return Math.ceil(kg * (1 + STAHL_RESERVE));
}

/** Beschriftung für die Dokumente, z. B. „inkl. 5 % Reserve, aufgerundet" */
export const RESERVE_TEXT = `inkl. ${Math.round(STAHL_RESERVE * 100)} % Reserve, aufgerundet`;
