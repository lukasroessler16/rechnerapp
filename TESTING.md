# Teststrategie

Sechs Programme, kein Testrahmen. Das ist Absicht: Die Prüfungen lesen sich
wie Fließtext, laufen ohne Zusatzwerkzeug und halten fest, **warum** eine
Zahl stimmen muss – nicht nur, dass sie stimmt.

```bash
npm test                    # alles ohne Browser (CI-tauglich)
npm run pruefen             # dasselbe plus Produktionsbuild
npm run freigabe            # Freigabereife (nicht Teil von npm test)

# Browser-Tests brauchen einen laufenden Server:
STRIPE_SECRET_KEY= DEMO_MODUS=1 npm run dev -- -p 3100 &
npm run test:eingaben -- 3100
npm run test:e2e -- 3100
```

Seit 14.12.2026 laufen **alle** Programme in GitHub Actions, einschließlich
der Browser-Tests (Playwright installiert dort sein eigenes Chromium).

---

## Was jedes Programm festhält

### `test:berechnung` — der Kern

* Kennwerte aller acht Bauteile gegen **von Hand nachgerechnete** Normwerte.
* Die Wand als **Regressionsfall**: 381,4 kg, 11 Positionen. Ändert eine
  Anpassung an einem anderen Bauteil versehentlich die Wand, fällt das hier
  auf und nicht bei einem Kunden, der danach Baustahl bestellt.
* **Drift-Prüfung**: Für jedes Bauteil und jede Detailkombination muss die
  Menge der angebotenen Bewehrungsstellen genau der Menge entsprechen, an
  denen Bewehrung entsteht. Eine angebotene Stelle ohne Wirkung wäre eine
  Lüge, eine fehlende eine grundlose Einschränkung.
* **Invarianten** über 240 zufällige, reproduzierbare Bauteile: keine
  negativen Mengen, Summe der Positionen = Gesamtgewicht, netto ≤ brutto,
  eine Reserve senkt die Bestellmenge nie, gleiche Eingabe = gleiches
  Ergebnis, ein längeres Bauteil ergibt nie weniger Stahl.
* Nummerierung, Gruppen-Zwischensummen, AT/DE, Payload-Rundreise.

### `test:betrieb` — alles um die Berechnung herum

Payload-Rundreise und Stripe-Metadatengrenzen, Migrationen alter Formate,
Betonierabschnitte, Dateiplan, Stahlwahl je Stelle, Türen auf y = 0, neue
und veraltete Detailwerte, **Logo-Prüfung** (einschließlich Bildbombe),
Alarmierung, Statistik, Rate-Limit.

### `test:pdf` — die Dateien entstehen

Erzeugt alle Dokumente für alle Bauteile und schreibt sie nach `/tmp/pdf`.
Fängt Abstürze in der Erzeugung.

### `test:dokumente` — die Zahlen auf dem Blatt

Liest die Mitschrift der PDF-Erzeuger aus und vergleicht sie mit
`berechneBewehrung()`: GESAMT-Zeile, Bestellmenge, jede gegliederte
Positionsnummer, jede Gruppe, Firmendaten, Stempel — für alle acht Bauteile
und die Gesamtliste einer geteilten Wand, zusammen 25 Dokumente.

Der Test ist gegen einen absichtlich verfälschten Wert geprüft worden: Ein
um 2 % falsches Gesamtgewicht schlägt bei allen acht Bauteilen an.

### `test:layout` — nichts überdeckt etwas

58 Dokumente, geprüft auf Beschriftungen, die sich überlappen oder neben dem
Blatt liegen. Dazu die Winkeltreue schräger Stäbe: Ein Schrägstab muss in dem
Winkel gezeichnet sein, der danebensteht — wer nach einer falsch gezeichneten
Form biegt, biegt falsch.

### `test:eingaben` — die Eingabefelder

Rücktaste leert ein Zahlenfeld vollständig, Null erzeugt eine Fehlermeldung,
Öffnung außerhalb des Bauteils wird erkannt, zu geringer Randabstand warnt,
fehlerhafte Schritte werden in der Leiste markiert, die Zahlung ist bei
Eingabefehlern gesperrt.

### `test:e2e` — der ganze Weg

Vom Bauteil bis zum Download: Bildauswahl der Anschlüsse, Bewehrung je
Stelle, zu geringe Wahl sperrt den Kauf, Abschnitte im Plan und als ZIP,
automatischer Download, **Paywall dicht (402)**, **Webhook verlangt eine
Signatur**, Checkout ohne Zustimmung wird abgelehnt.

---

## Bekannte Grenzen

Diese Liste ist Teil der Teststrategie, nicht ihr Versagen: Wer weiß, was
ungeprüft ist, kann entscheiden, ob er damit leben will.

* **Fachliche Richtigkeit wird nicht geprüft.** Die Tests halten fest, dass
  die Software rechnet, was sie zu rechnen beansprucht. Ob dieser Anspruch
  normativ richtig ist, steht in CALCULATIONS.md, Abschnitt 8, und muss von
  einer zur Tragwerksplanung befugten Person bestätigt werden.
* **`test:dokumente` prüft, was gezeichnet wurde, nicht die fertige Datei.**
  Ein Fehler beim Einbetten der Schrift fiele dort nicht auf.
* **Firefox und WebKit laufen in der CI, aber blockieren dort nicht.** Sie
  konnten bei ihrer Einrichtung nicht ausprobiert werden, weil sich die
  Browser in der Entwicklungsumgebung nicht herunterladen ließen; der erste
  CI-Lauf ist die erste Erhebung. WebKit ist der wichtigere der beiden: Auf
  iPhone und iPad ist jeder Browser WebKit. Sobald beide einmal grün waren,
  gehört `continue-on-error` aus dem Workflow entfernt – sonst ist es keine
  Prüfung, sondern Dekoration.
  Aufruf lokal: `BROWSER=webkit npm run test:e2e -- 3100`.
* **Keine echten Geräte.** Ein simulierter Handy-Bildschirm ist kein Handy.
* **Keine Barrierefreiheitsprüfung.**
* **Keine Lasttests**, keine Messung von Ladezeit oder Bundlegröße.
* **Stripe nur im Testmodus und im Demo-Pfad.** Ein echter Kauf ist nie
  automatisiert durchgelaufen.
* Die Referenzwerte sind teils von Hand nachgerechnet, teils eingefrorene
  Ergebnisse derselben Funktion. Für die zweite Gruppe gilt: Sie halten
  Änderungen fest, beweisen aber keine Richtigkeit.
