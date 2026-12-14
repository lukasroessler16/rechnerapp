# Datenverarbeitung

Technische Übersicht für die Datenschutzerklärung und die
Auftragsverarbeitungsverträge. **Kein Rechtstext** — der steht unter
`/datenschutz` und gehört juristisch geprüft.

---

## Welche Daten entstehen

| Daten | Woher | Wohin | Wie lange |
|---|---|---|---|
| Projektdaten (Maße, Details, Parameter) | Eingabe | `sessionStorage` im Browser | bis der Tab schließt |
| | | Stripe-Metadaten beim Kauf | nach Stripes Fristen |
| Firmendaten (Firma, Planersteller, Bauvorhaben, Adresse, Datum) | Eingabe | `localStorage`, Stripe-Metadaten, Aufdruck im PDF | bis der Nutzer sie löscht |
| Firmenlogo | Upload | **nur im Browser**, bei jedem Download erneut übertragen, nie gespeichert | — |
| E-Mail-Adresse | Stripe-Checkout | Stripe, Resend (Versand des Zugangslinks) | nach deren Fristen |
| Zahlungsdaten | **direkt bei Stripe** | erreichen diese Anwendung nie | — |
| Server-Protokolle | automatisch | Vercel | nach Vercels Fristen |
| Nutzungsstatistik | optional | nur wenn eingerichtet | — |

**Was es nicht gibt:** keine Benutzerkonten, keine Datenbank, keine
Profilbildung, keine Werbe-Cookies, keine fertigen Dokumente auf einem
Server.

---

## Browserspeicher

Zwei Schlüssel, beide ohne Cookie und ohne Übertragung an den Server, außer
wo unten genannt:

* `sessionStorage["bewehrung_projekt"]` — die Eingaben, damit ein Neuladen
  nichts vernichtet. Verschwindet mit dem Tab.
* `localStorage["bewehrung_firmendaten"]` — Firmendaten **einschließlich
  Logo**, damit sie beim nächsten Projekt schon dastehen. Bleibt, bis der
  Nutzer den Browserspeicher löscht.

Der zweite Punkt gehört in die Datenschutzerklärung: Auf einem geteilten
Rechner bleiben Firmendaten und Logo im Browser zurück. Eine sichtbare
Schaltfläche zum Löschen gibt es für das Logo (Vorschau → entfernen), für
die übrigen Firmendaten nicht.

---

## Empfänger

| Dienst | Wofür | Sitz | Vertrag nötig |
|---|---|---|---|
| **Stripe** | Zahlungsabwicklung, Speicher der Projektdaten in der Session | Irland / USA | ja |
| **Vercel** | Hosting, Protokolle | USA | ja |
| **Resend** | Versand des Zugangslinks | USA | ja |
| Statistikdienst | optional, cookiefrei (Plausible/Umami erwartet) | je nach Wahl | ja, falls genutzt |

Die drei ersten sind für den Betrieb zwingend. Alle drei haben ihren Sitz
bzw. ihre Muttergesellschaft in den USA — **Übermittlung in ein Drittland**,
die in der Datenschutzerklärung zu benennen und zu begründen ist.

---

## Nutzungsstatistik

Abgeschaltet, solange `NEXT_PUBLIC_STATISTIK_URL` und
`NEXT_PUBLIC_STATISTIK_DOMAIN` fehlen — dann wird kein Skript geladen und
kein Ereignis verschickt.

Erfasst würden: welcher Schritt erreicht wurde, welches Bauteil, welches
Regelwerk. **Nicht erfasst:** Maße, Firmendaten, Adressen, Beträge. Erwartet
wird ein cookiefreier Dienst ohne IP-Speicherung, der kein Einwilligungs-
banner braucht; ob das für den gewählten Dienst zutrifft, ist vor dem
Einschalten zu prüfen.

---

## Datensparsamkeit — was bewusst nicht erhoben wird

* Kein Name und keine Anschrift des Käufers über das hinaus, was Stripe für
  die Zahlung ohnehin erhebt.
* Das **Firmenlogo wird bewusst nicht** über Stripe geführt
  (`lib/payload.ts` entfernt es) — es ist potenziell groß und gehört dem
  Kunden.
* Keine Speicherung fertiger Dokumente, also auch keine Sammlung von
  Bauvorhaben.

Der letzte Punkt ist zugleich der offene Mangel P0-2/P0-3: Genau deshalb
fehlt das Logo bei einem Download auf einem anderen Gerät. Jede Lösung dafür
(SPEICHER_OPTIONEN.md) **erhöht** die Datenhaltung und zieht Fristen, einen
Vertrag und ein Löschkonzept nach sich. Das ist bei der Wahl mitzuentscheiden
und nicht erst danach.

---

## Löschen

| Daten | Wie sie verschwinden |
|---|---|
| Projekt im Browser | Tab schließen |
| Firmendaten und Logo | Browserspeicher löschen; Logo zusätzlich über „entfernen" |
| Projektdaten bei Stripe | mit der Session nach Stripes Fristen |
| E-Mail bei Resend | nach Resends Fristen |

Ein Auskunfts- oder Löschersuchen betrifft damit **die Dienstleister**, nicht
diese Anwendung — sie hält nichts vor.

---

## Offen

* Aufbewahrungsfristen von Stripe, Vercel und Resend sind in der
  Datenschutzerklärung konkret zu benennen (dort stehen noch Platzhalter).
* Auftragsverarbeitungsverträge mit allen drei Diensten müssen vorliegen.
* Ob ein Datenschutzbeauftragter zu bestellen ist, ist zu klären (bei dieser
  Größenordnung regelmäßig nein — zu bestätigen).
* Rechtsgrundlagen je Verarbeitung (Vertragserfüllung, berechtigtes
  Interesse) sind zuzuordnen.
* Bei Wahl einer Dokumentenablage: Frist, Löschkonzept und Vertrag ergänzen.
