# Bestandsaufnahme Rösch Bewehrungsrechner

Stand: 14. Dezember 2026 · Codestand: `ba0bb76` (= `origin/main`, alles gepusht)

Diese Aufnahme beantwortet Phase 1 des Masterprompts. Sie beschreibt, was
ist – nicht, was sein soll. Jede Aussage darin ist am Code geprüft; wo ich
etwas **nicht** prüfen konnte, steht das ausdrücklich dabei.

---

## 1. Die wichtigste Erkenntnis vorweg

**Die gemeldeten 464,8 kg gegen 399,5 kg sind kein Rechenfehler, sondern
zwei verschiedene Programmstände.**

Nachgerechnet mit dem aktuellen Code:

| Gruppe | Gewicht |
|---|---|
| Flächenbewehrung | 228,0 kg |
| Anschluss oben | 65,3 kg |
| Anschluss links | 23,8 kg |
| Anschluss rechts | 23,8 kg |
| Öffnung F1 | 35,6 kg |
| Öffnung T2 | 23,1 kg |
| **Summe** | **399,5 kg**, 11 Positionen |

399,5 + 65,3 = 464,8. Die fehlenden 65,3 kg sind **nicht** die obere,
sondern die **untere** Anschlussbewehrung – beide wiegen bei dieser Wand
zufällig gleich viel, daher der naheliegende, aber falsche Schluss.

Bis zum 13. November rechnete die Wand unten *und* oben je 65,3 kg
Anschlusseisen. Am 13. November wurde entschieden, dass die Anschlusseisen
zwischen Gründung und Wand dem **Bauteil darunter** gehören – vorher
rechnete die Wand sie mit *und* die Bodenplatte bei „aufgehende Wand
darüber", wer beides plante, bestellte sie doppelt. Seither:

* Die Wand rechnet unten nichts mehr und weist stattdessen einen Hinweis aus.
* Das Streifenfundament rechnet die Steckeisen jetzt mit.
* Die Wand-Regression fiel von 446,7 kg auf 381,4 kg (Testwand) bzw. von
  464,8 kg auf 399,5 kg (Musterprojekt).

**Beispielseite und Musterdokumente benutzen nachweislich dasselbe Objekt
und dieselbe Funktion** (`musterProjekt("wand") === MUSTERPROJEKT` ist
`true`, beide rufen `berechneBewehrung`). Sie können im selben Programmstand
gar nicht auseinanderlaufen.

**Daraus folgt:** Was auf rechnerapp.vercel.app zu sehen war, war eine Seite
aus einem älteren Stand neben einem PDF aus einem neueren. `/beispiele` ist
statisch vorgerendert, `/api/muster` erzeugt bei jedem Aufruf neu – eine
zwischengespeicherte alte Seite neben einem frischen PDF erklärt genau diese
Differenz.

**Das konnte ich nicht selbst prüfen:** Der Abruf der Live-Seite ist mir aus
dieser Sitzung verwehrt. Bitte `/beispiele` einmal mit erzwungenem Neuladen
öffnen (⌘⇧R). Steht dort dann 399,5 kg, war es der Cache und es ist nichts zu
reparieren. Steht weiter 464,8 kg, läuft die Veröffentlichung auf einem alten
Stand – dann ist das ein Deployment-Problem, kein Rechenproblem.

Die eigentliche Lehre aus dem Vorfall bleibt: **Den verglichenen Zahlen war
nicht anzusehen, aus welchem Stand sie kamen.** Seit dem 14.12. steht neben
jedem Gewicht auf dem Bildschirm und auf jedem Dokument – auch auf den
Musterdokumenten – die Berechnungsversion. Zwei Zahlen mit verschiedener
Version sind nicht vergleichbar, und das sieht man ihnen jetzt an.

---

## 2. Softwarearchitektur

Next.js 16.3.1 (App Router), React 19, TypeScript, Vercel. Sechs
Produktivabhängigkeiten: `next`, `react`, `react-dom`, `stripe`, `pdf-lib`,
`jszip`. Kein Datenbank-, Auth- oder State-Framework.

```
app/                 Seiten und API-Routen
  page.tsx           Startseite
  rechner/           der Assistent (8 Schritte)
  beispiele/         Musterbauteile und Musterdokumente
  erfolg/            Seite nach der Zahlung
  impressum/ datenschutz/ rechtliches/
  api/checkout       Stripe-Session anlegen
  api/dokumente      PDFs und ZIP erzeugen (hinter der Paywall)
  api/muster         kostenlose Musterdokumente
  api/stripe-webhook Zahlungsbestätigung

lib/
  bewehrung.ts       DER Berechnungskern – einziger Einstiegspunkt
  bauteile/          ein Modul je Bauteil (8 Stück) + Sammler + Helfer
  pdf/               Bauplan, Stückliste, Biegeliste, Gesamtliste
  payload.ts         Projekt <-> Stripe-Metadaten, Versionierung
  validierung.ts     Plausibilitätsprüfung (Oberfläche + Server)
  stahlwahl.ts       Durchmesser/Abstand je Bewehrungsstelle
  normdaten.ts       Matten, Metergewichte, Übergreifung, Biegerollen
  regelwerk.ts       AT/DE – Nationale Anhänge
  abschnitte.ts      Wände in Betonierabschnitten
  dokumente.ts       Dateiplan: welches Dokument wird wann erzeugt

components/          Wizard, Schritte, Live-Skizze, Vorschau, Detailbilder
scripts/             sechs Testprogramme (2 444 Zeilen)
```

**Tragende Ideen, die der Code konsequent durchhält:**

1. **Bauteil-Register.** Jedes Bauteil ist ein in sich geschlossenes Modul
   (`Bauteilmodul`). Der Kern enthält keine Verzweigung nach Bauteil. Ein
   neues Bauteil ist reines Hinzufügen.
2. **Eine Zeichnungsbeschreibung, zwei Ausgaben.** `zeichnung()` liefert
   abstrakte Elemente; `AnsichtSVG.tsx` zeichnet sie auf den Bildschirm,
   `lib/pdf/ansicht.ts` ins PDF. Beide können nicht auseinanderlaufen.
3. **Stelle = Positionsgruppe.** Was der Kunde einstellt, ist derselbe Block,
   der auf der Stückliste steht. Ein Test erzwingt das über alle
   Detailkombinationen.
4. **Zustandslos.** Keine Datenbank. Das Projekt reist komprimiert in den
   Stripe-Metadaten; nach der Zahlung wird serverseitig neu gerechnet.
5. **Versionierte Nutzlast.** `PAYLOAD_VERSION` mit Migrationen, damit
   bezahlte Links reproduzierbar bleiben.

**Die zentrale Berechnungslogik, die der Masterprompt fordert, existiert
bereits.** Alle Verbraucher – Vorschau, Beispielseite, alle vier
Dokumenttypen, Validierung, ZIP – rufen `berechneBewehrung`. Es gibt keine
zweite Implementierung. Das ist nachgewiesen, nicht vermutet.

---

## 3. Funktionsumfang

**Acht Bauteile:** Wand, Deckenplatte, Bodenplatte, Stütze, Träger,
Streifenfundament, Einzelfundament, Stützmauer.

**Der Assistent:** Bauteil → Maße → Öffnungen → Anschlussdetails →
Bewehrung (Durchmesser/Abstand je Stelle, Matte oder Stab) → Parameter
(Regelwerk AT/DE, Betonklasse, Expositionsklasse, Betondeckung, Stahlgüte,
Lagen) → Firmendaten → Ergebnis. Live-Skizze maßstäblich neben jedem Schritt.

**Weiteres:** Wände in bis zu 8 Betonierabschnitten; Betonmenge und
Eigengewicht; Stripe-Checkout (29 €) mit Demo-Modus; ZIP-Paket;
automatischer Download auf der Erfolgsseite; Zugangslink per E-Mail
(Resend); Alarmmail bei Störungen; Rate-Limit; cookiefreie Statistik
(optional); Sicherheitsheader inkl. CSP.

**Dokumente:** Bauplan, Stückliste, Biegeliste, bei mehreren Abschnitten
zusätzlich eine Gesamt-Stückliste.

---

## 4. Die vier gemeldeten Punkte – geprüft

### 4.1 Widersprüchliche Ergebnisse → kein Codefehler

Siehe Abschnitt 1. Einzige offene Handlung: Prüfen, welcher Stand
veröffentlicht ist. **Keine doppelte Berücksichtigung, keine zweite
Berechnungsfunktion, keine veralteten statischen Beispielwerte** – im Code
sind keine hartkodierten Gewichte enthalten (nachgesucht, null Treffer).

### 4.2 Unvollständige Rechtstexte → bestätigt, P0

Impressum und Datenschutzerklärung enthalten **sichtbare Platzhalter**
(Firmenwortlaut, Anschrift, E-Mail, Rechtsform, Datenschutzbehörde,
Auftragsverarbeiter, Aufbewahrungsfristen). Es gibt eine Komponente
`<Platzhalter>`, die sie markiert, und einen `BetreiberHinweis`. Das war als
Baustellenschild gedacht – es steht aber live.

Es fehlen außerdem: AGB als eigenes Dokument, Widerrufsbelehrung in der für
digitale Inhalte nötigen Form inkl. ausdrücklicher Zustimmung zur sofortigen
Bereitstellung (die Zustimmungs-Checkbox existiert technisch bereits),
Unterscheidung B2B/B2C, Umsatzsteuer/OSS-Angaben.

**Eine technische Sperre gegen eine Produktivfreigabe mit Platzhaltern gibt
es nicht.** Die lässt sich bauen (Testfall: „kein `<Platzhalter>` im
Produktiv-Build").

### 4.3 Firmenlogo und dauerhafte Dokumente → bestätigt, P0

Nachgewiesen im Code:

* `lib/payload.ts:44` entfernt `logoDataUrl` **bewusst** aus der Nutzlast –
  ein Logo passt nicht in die Stripe-Metadaten.
* `app/api/dokumente/route.ts:127` nimmt das Logo bei **jedem Download**
  erneut vom Browser entgegen (max. 800 kB).

**Folge:** Das Logo lebt ausschließlich im Browser des Käufers. Lädt er die
Dokumente auf einem anderen Gerät, in einem anderen Browser, im
Inkognito-Fenster oder nach dem Löschen des Browserspeichers herunter,
**fehlt das Logo stillschweigend**. Das Dokument verändert sich also
nachträglich – genau das, was nicht passieren darf.

Dasselbe Risiko gilt abgeschwächt für die Dokumente selbst: Sie werden bei
jedem Abruf neu erzeugt. Ändert sich die Berechnung – wie am 13. November –,
liefert derselbe bezahlte Link **andere Zahlen als am Kauftag**. Die
Payload-Versionierung mildert das, deckt aber nicht jede Änderung ab.

Auf `/rechtliches` und `/beispiele` steht, der Zugangslink bleibe „dauerhaft
gültig". Dieses Versprechen ist derzeit technisch nur teilweise gedeckt.

### 4.4 Missverständlicher Leistungsumfang → teilweise geprüft

Die Stützmauer weist bereits einen deutlich abgegrenzten Hinweis aus
(„VORBEMESSUNG: … als einziges Bauteil nicht nur konstruktiv, sondern aus
dem Erddruck bemessen …" samt angesetzter Kennwerte). Das ist besser als der
Masterprompt vermutet.

**Nicht geprüft** habe ich bisher sämtliche Marketingtexte auf Startseite,
Beispielseite und in den Produktbeschreibungen auf Widersprüche dazu. Das
gehört in Phase 2, zusammen mit der geforderten Übersicht je Bauteil
(was wird gerechnet / was nicht / wann braucht es eine Statik).

---

## 5. Weitere Befunde, nach Dringlichkeit

### P0 – verhindert den kommerziellen Start

| Nr. | Befund |
|---|---|
| P0-1 | Platzhalter in Impressum und Datenschutzerklärung stehen live (4.2). |
| P0-2 | Firmenlogo geht bei Download auf anderem Gerät verloren (4.3). |
| P0-3 | Keine Garantie, dass ein bezahlter Link dasselbe Dokument liefert wie am Kauftag (4.3). |

### P1 – vor Verkaufsstart

| Nr. | Befund |
|---|---|
| P1-1 | ~~Weder Seite noch Dokument nennt eine Version.~~ **Korrektur vom 14.12.: Das war zu pauschal.** Die bezahlten Dokumente trugen bereits einen Stempel mit Code-Stand und Zahlungsreferenz, und die Zahlungssession hält den Code-Stand des Kauftags (`b`). Tatsächlich fehlten: die Version **auf dem Bildschirm** (genau dort wurden die 464,8 kg abgelesen), der Stempel auf den **Musterdokumenten** (genau die wurden verglichen) und eine **Berechnungsversion**, die sich nur bei echten Mengenänderungen erhöht. Alle drei sind am 14.12. ergänzt. |
| P1-2 | `next@16.3.1`: `npm audit` meldet kritische Hinweise, Behebung in 16.5.1. Betroffen sind u. a. Image-Optimization und `next/og` (die App hat ein `opengraph-image`). Mehrere Einträge gelten nur für selbst gehostete oder Windows-Server, also hier vermutlich nicht – das gehört einzeln bewertet, nicht pauschal. |
| P1-3 | `test:layout`, `test:e2e` und `test:eingaben` laufen **nicht** in der CI (nur typecheck, lint, test:berechnung, test:betrieb, test:pdf, build). Der Browser-Test ist damit auf meine manuellen Läufe angewiesen. |
| P1-4 | Kein Rollback-Verfahren und keine Beschreibung, was bei einem nachträglich entdeckten Rechenfehler in bereits verkauften Dokumenten zu tun ist. |
| P1-5 | Die Veröffentlichung läuft nicht automatisch: Im GitHub-Repository fehlt der Vercel-Webhook, Pushes lösen keinen Deploy aus (festgestellt am 13. November, seither unverändert). |

### P2 – zeitnah

| Nr. | Befund |
|---|---|
| P2-1 | Keine Projektspeicherung/-wiederherstellung über den Tab hinaus außer Firmendaten. |
| P2-2 | Kein Excel-Export, kein Materialkostenrechner, keine Dokumentvorschau vor dem Kauf. |
| P2-3 | Barrierefreiheit nicht systematisch geprüft (keine Axe-Tests). |
| P2-4 | Keine Messung von Ladezeit, Bundlegröße oder PDF-Dauer. |
| P2-5 | Browser-Tests laufen nur unter Chromium; Firefox und WebKit fehlen. |

### P3 – optional

Mattenverlegeplan, Verschnittoptimierung, DXF-Export, mehrere Bauteile je
Projekt, Preismodellvarianten.

---

## 6. Vorhandene Tests

| Programm | Zeilen | Prüft |
|---|---|---|
| `test-berechnung.ts` | 1 004 | Kennwerte aller acht Bauteile gegen handgerechnete Normwerte, Wand als Regressionsfall, Positionsnummern, Gruppen-Zwischensummen, AT/DE, **Drift-Prüfung**: angebotene Bewehrungsstellen = tatsächlich bewehrte Stellen, über alle Detailkombinationen |
| `test-betrieb.ts` | 568 | Payload-Rundreise, Stripe-Metadaten-Grenzen, Migrationen, Abschnitte, Dateiplan, Stahlwahl, Türen, neue und veraltete Detailwerte, Alarm, Statistik, Rate-Limit |
| `test-pdf.ts` | 169 | erzeugt alle Dokumente für alle Bauteile |
| `test-layout.ts` | 367 | 58 Dokumente auf Textüberdeckungen und Beschriftungen außerhalb des Blattes, Winkeltreue schräger Stäbe |
| `test-e2e.mjs` | 246 | Playwright: ganzer Ablauf, Bildauswahl, Paywall (402), Webhook-Signatur, Demo-Checkout, ZIP |
| `test-eingaben.mjs` | 90 | Eingabefelder und Plausibilitätsprüfung im Browser |

Das ist für ein Projekt dieser Größe **überdurchschnittlich** – vor allem die
Drift-Prüfung und der Layout-Test sind Konstruktionen, die man selten sieht.

**Was fehlt:** Referenzwerte aus unabhängiger Quelle (die Erwartungswerte
sind teils handgerechnet, teils eingefrorene Ergebnisse derselben Funktion),
Eigenschaftstests für mathematische Invarianten, PDF-Inhaltsprüfung (die
PDFs werden erzeugt und auf Layout geprüft, aber ihre Zahlen nicht gegen das
Berechnungsergebnis), Barrierefreiheit, Firefox/WebKit.

---

## 7. Vorgeschlagene Reihenfolge

Abweichend vom Masterprompt ziehe ich zwei Dinge vor, weil ohne sie jede
weitere Arbeit auf Sand steht:

**Phase 2a – Nachvollziehbarkeit (zuerst, klein)**
Version auf jede Seite und in jedes Dokument; Changelog; Verfahren für
nachträglich entdeckte Rechenfehler; Vercel-Webhook reparieren; die drei
fehlenden Tests in die CI.

**Phase 2b – Dokumentenbeständigkeit**
Logo und Projektstand so sichern, dass ein bezahlter Link überall und
dauerhaft dasselbe Dokument liefert. Hier brauche ich eine Entscheidung von
dir (siehe 8.2), bevor ich etwas baue.

**Phase 3 – Rechtstexte und Freigabesperre**
Deine Unternehmensdaten einsetzen, AGB und Widerruf ergänzen, technische
Sperre gegen Platzhalter im Produktivstand.

**Phase 4 – Rechnerische Absicherung**
Formelübersicht je Bauteil (CALCULATIONS.md), unabhängige Referenzwerte,
Invariantentests, PDF-Inhaltsprüfung, Rundungs- und Bestellmengenkonzept.

**Phase 5 – Sicherheit, Datenschutz, Performance**
Next-Update bewerten, Uploadprüfung härten, Datenflussübersicht, Messungen.

**Phase 6 – Oberfläche und Dokumente**
Benutzerführung, Responsive, Barrierefreiheit, Dokumentlayouts.

**Phase 7 – neue Funktionen** in der Reihenfolge, die du festlegst.

**Phase 8 – Freigabe** samt Abschlussbericht.

---

## 8. Entscheidungen, die ich von dir brauche

### 8.1 Die Anschlusseisen bleiben beim Bauteil darunter?

Der Masterprompt geht davon aus, dass 464,8 kg richtig und 399,5 kg falsch
sein könnten. Nach allem, was ich sehe, ist 399,5 kg der gewollte Stand und
464,8 kg enthielt die Doppelzählung. **Soll es dabei bleiben?** Deine
Partnerin sollte das mitzeichnen, bevor ich die Dokumentation darauf festlege.

### 8.2 Wo sollen gekaufte Dokumente liegen?

Ohne Speicher ist P0-2 und P0-3 nicht lösbar. Drei Wege, die ich sehe –
**bevor ich einen externen Dienst einbaue, lege ich dir Preise und Grenzen
belegt vor:**

1. **Fertige PDFs ablegen** (Objektspeicher). Am sichersten: Das gekaufte
   Dokument ist unveränderlich. Kosten pro Projekt sind gering, wachsen aber
   mit jedem Verkauf.
2. **Nur einen Projektschnappschuss ablegen** (Projektdaten + Logo +
   Versionsnummern), Dokumente bei Bedarf neu erzeugen. Deutlich weniger
   Speicher, erfordert aber, dass alte Berechnungsversionen lauffähig bleiben.
3. **Beim Kunden belassen**: Downloadpflicht innerhalb einer Frist, danach
   kein Anspruch. Billig, aber das Versprechen „dauerhaft gültig" muss weg.

### 8.3 Preismodell

Die im Masterprompt genannten Preise (29 / 99 / 169 / 79 €) übernehme ich
nicht ohne dein ausdrückliches Ja. Soll ich die Architektur schon auf
mehrere Produkte vorbereiten, oder bleibt es vorerst bei 29 € je Bauteil?

### 8.4 Testwerkzeug

Der Masterprompt schlägt Vitest, Playwright-Runner, fast-check und Axe vor.
Die vorhandenen Testprogramme leisten heute mehr als ein Standard-Setup und
sind ohne Framework lesbar. Mein Vorschlag: **behalten und ergänzen**
(Axe und fast-check dazu, Playwright-Runner für Firefox/WebKit), statt alles
umzubauen. Einverstanden?

### 8.5 Umfang der neuen Funktionen

Excel-Export, Materialkostenrechner, PDF-Vorschau, Mattenverlegeplan,
Verschnittoptimierung, DXF, mehrere Bauteile je Projekt – das ist zusammen
mehr Arbeit als alles bisher Gebaute. **Welche drei willst du zuerst?**

### 8.6 Unternehmensdaten

Für die Rechtstexte brauche ich von dir: Firmenwortlaut, Rechtsform,
Anschrift, UID/Steuernummer, Gewerbeberechtigung und Kammerzugehörigkeit,
zuständige Gewerbebehörde, E-Mail und Telefon, Datenschutz-Kontakt,
Angaben zu Datenschutzbeauftragtem (bestellt oder nicht), Kleinunternehmer-
oder Regelbesteuerung sowie Entscheidung über Verkauf an Verbraucher
(B2C) oder nur an Unternehmen (B2B).

---

## 9. Was ich ausdrücklich nicht geprüft habe

* Die Live-Seite (Abruf aus dieser Sitzung nicht möglich).
* Die fachliche Richtigkeit der Normumsetzung – dafür ist eine
  Tragwerksplanerin zuständig, nicht ich.
* Alle öffentlichen Texte auf Widersprüche zum Leistungsumfang.
* Lasttests, Lighthouse, Barrierefreiheit, Firefox/WebKit.
* Ob die Veröffentlichung auf Vercel den aktuellen Stand enthält.
