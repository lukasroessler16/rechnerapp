# Softwarearchitektur

Next.js 16 (App Router), React 19, TypeScript, Vercel. Sechs
Produktivabhängigkeiten: `next`, `react`, `react-dom`, `stripe`, `pdf-lib`,
`jszip`. **Keine Datenbank, keine Anmeldung, kein Zustand auf dem Server.**

---

## Die fünf tragenden Ideen

**1. Bauteil-Register.** Jedes Bauteil ist ein in sich geschlossenes Modul
(`lib/bauteile/typen.ts`, `Bauteilmodul`): eigene Maße, Details, Zeichnung,
Bewehrung, Prüfungen. Der Kern — Assistent, Validierung, PDF-Erzeugung,
Payload-Prüfung — kennt nur diese Schnittstelle und enthält **keine einzige
Verzweigung nach Bauteil**. Ein neues Bauteil ist reines Hinzufügen;
bestehende können dabei nicht kaputtgehen.

**2. Eine Zeichnungsbeschreibung, zwei Ausgaben.** `zeichnung()` liefert
abstrakte Elemente in Metern (Ursprung links unten, y nach oben wie im
Bauwesen). `components/AnsichtSVG.tsx` zeichnet sie auf den Bildschirm,
`lib/pdf/ansicht.ts` ins PDF. Beide Darstellungen können nicht
auseinanderlaufen, weil es nur eine Quelle gibt.

**3. Stelle = Positionsgruppe.** Was der Kunde im Schritt „Bewehrung"
einstellt, ist derselbe Block, der auf der Stückliste erscheint. Es gibt
keine zweite Gliederung daneben, die driften könnte — und ein Test erzwingt,
dass angebotene und tatsächlich bewehrte Stellen übereinstimmen.

**4. Zustandslos.** Das Projekt reist komprimiert in den Stripe-Metadaten
(deflate → base64url, in Stücken zu 450 Zeichen). Nach der Zahlung wird
serverseitig neu gerechnet. Kein Server kennt ein Projekt länger als eine
Anfrage.

**5. Versionierte Nutzlast.** `PAYLOAD_VERSION` mit Migrationen, dazu seit
14.12.2026 eine `BERECHNUNGS_VERSION`, die nur bei echten Mengenänderungen
steigt und auf jedem Dokument und neben jedem Gewicht steht.

---

## Verzeichnisse

```
app/
  page.tsx            Startseite
  rechner/            der Assistent (8 Schritte)
  beispiele/          Musterbauteile, Musterdokumente, AT/DE-Vergleich
  erfolg/             nach der Zahlung: Download und Dateiliste
  impressum/ datenschutz/ rechtliches/
  api/checkout        legt die Stripe-Session an
  api/dokumente       erzeugt PDFs und ZIP – hinter der Paywall
  api/muster          kostenlose Musterdokumente
  api/stripe-webhook  Zahlungsbestätigung, schickt die Mail

lib/
  bewehrung.ts        DER Berechnungskern, einziger Einstiegspunkt
  bauteile/           je Bauteil ein Modul, dazu Sammler und Helfer
    sammler.ts        sammelt Positionen, fasst gleiche zusammen, nummeriert
    helfer.ts         Bewehrungsbausteine (Anschlusseisen, Matten, Raster …)
  pdf/                Bauplan, Stückliste, Biegeliste, Gesamtliste
  payload.ts          Projekt ⇄ Stripe-Metadaten, serverseitige Reinigung
  validierung.ts      Plausibilitätsprüfung (Oberfläche UND Server)
  stahlwahl.ts        Durchmesser und Abstand je Bewehrungsstelle
  normdaten.ts        Matten, Metergewichte, Übergreifung, Biegerollen
  regelwerk.ts        AT/DE – die vier belegten Unterschiede
  abschnitte.ts       Wände in Betonierabschnitten
  dokumente.ts        Dateiplan: welches Dokument wann
  bestellmenge.ts     Stahlbestellmenge (aufgerundet)
  logo.ts             Prüfung des hochgeladenen Firmenlogos
  version.ts          Berechnungs- und Code-Stand, Dokumentstempel

components/           Wizard, Schritte, Live-Skizze, Vorschau, Detailbilder
scripts/              sechs Testprogramme + Freigabeprüfung
```

---

## Datenfluss einer Berechnung

```
Eingabe im Assistenten
   │  (sessionStorage hält sie über ein Neuladen)
   ▼
pruefeProjekt()            Plausibilität, blockierende Fehler, Warnungen
   ▼
berechneBewehrung()        EIN Einstiegspunkt für alles
   │  → Sammler: Positionen, Gruppen, Nummern
   │  → Kennwerte, Hinweise, Betonmenge
   ├──────────────► Live-Skizze und Ergebnisvorschau
   ├──────────────► Beispielseite
   └──────────────► lib/dokumente.ts → die vier PDF-Erzeuger
```

Jeder Verbraucher ruft dieselbe Funktion. Es gibt **keine zweite
Implementierung** einer Berechnung — nachgeprüft, nicht angenommen.

---

## Weg einer Zahlung

```
Vorschau
  │  Zustimmung zur sofortigen Bereitstellung (Pflicht)
  ▼
POST /api/checkout
  │  validiereBauvorhaben()  – serverseitige Reinigung, Preis vom Server
  │  Projekt → deflate → base64url → Stripe-Metadaten
  ▼
Stripe Checkout (Weiterleitung, kein fetch)
  │
  ├─► /erfolg?session_id=…     Browser lädt das ZIP selbst
  └─► POST /api/stripe-webhook  Signatur geprüft, Mail mit Zugangslink
         │
         ▼
POST /api/dokumente   { sessionId }
  │  Session bei Stripe nachfragen: bezahlt?
  │  Metadaten → Projekt (mit Migration)
  │  NEU rechnen, Stempel mit Berechnungs- und Code-Stand
  ▼
PDFs / ZIP
```

**Der Preis wird nie vom Browser übernommen.** Das Projekt wird nach der
Zahlung erneut geprüft und erneut gerechnet; der Browser liefert nur die
kosmetischen Firmendaten und das Logo nach (siehe SECURITY.md).

---

## Wo etwas liegt

| Daten | Ort | Dauer |
|---|---|---|
| Projekt während der Eingabe | `sessionStorage` im Browser | bis der Tab schließt |
| Firmendaten (ohne Logo) | `localStorage` im Browser | bis der Nutzer sie löscht |
| Firmenlogo | nur im Browser, bei jedem Download neu übertragen | — |
| Projekt beim Kauf | Stripe-Metadaten der Session | nach Stripes Fristen |
| Fertige Dokumente | **nirgends** – werden bei jedem Abruf neu erzeugt | — |

Die letzte Zeile ist der offene Punkt P0-2/P0-3: Deshalb fehlt das Logo bei
einem Download auf einem anderen Gerät, und deshalb kann ein bezahlter Link
nach einer Programmänderung andere Zahlen liefern. Entscheidungsvorlage in
SPEICHER_OPTIONEN.md.

---

## Leistung

Gemessen am 14.12.2026 gegen einen Produktionsbuild:

| Größe | Wert |
|---|---|
| Berechnung je Bauteil | 0,1 ms |
| Berechnung Wand 20 m mit 12 Öffnungen | 0,2 ms |
| Bauplan dieser Wand erzeugen | 46 ms |
| Biegeliste / Stückliste | 38 / 18 ms |
| Seitengewicht (Startseite, Rechner, Beispiele) | rund 800 kB, davon 622 kB JavaScript |
| DOM bereit | 47 bis 152 ms |

**Die Serverseite ist unkritisch.** Das langsamste Dokument braucht 46 ms;
die Laufzeitgrenze einer Vercel-Funktion liegt um Größenordnungen darüber.
`npm run test:tempo` hält das mit Grenzen fest, die rund zwanzigfach über
dem gemessenen Wert liegen — eng genug, dass eine Verzehnfachung auffällt.

**Das JavaScript-Bündel ist die einzige schwere Stelle**, und es ist
untersucht: `pdf-lib` und `jszip` landen **nicht** im Browser (nachgeprüft in
den erzeugten Dateien), sie laufen nur in den API-Routen. Was im Browser
liegt, ist React und Next sowie der **vollständige Berechnungskern** mit
allen acht Bauteilmodulen und den Normdaten.

Letzteres ist kein Versehen, sondern der Preis der Live-Skizze: Jede
Eingabe rechnet sofort und ohne Serveranfrage. Es herauszulösen hieße, bei
jedem Tastendruck zum Server zu gehen — spürbar träger auf einer Baustelle
mit schlechtem Netz, also genau dort, wo das kleinere Bündel helfen sollte.
Das ist abgewogen und so belassen.

## Warum keine Datenbank

Eine Datenbank wäre ein Dienst mehr, ein Vertrag mehr, eine Löschpflicht
mehr und ein Ausfallpunkt mehr — für ein Werkzeug, das pro Kauf einmal
rechnet. Die Zustandslosigkeit hat genau einen Preis, und der steht oben in
der letzten Tabellenzeile. Ob er zu zahlen ist, entscheidet die Wahl in
SPEICHER_OPTIONEN.md.
