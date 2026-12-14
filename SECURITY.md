# Sicherheit

Was geschützt ist, womit, und was offen bleibt. Geprüft wurde ausschließlich
die eigene Anwendung, lokal und in der Entwicklungsumgebung.

---

## Das Schutzziel

Es gibt keine Benutzerkonten und keine fremden Daten auf dem Server. Zu
schützen sind deshalb genau drei Dinge:

1. **Dass niemand Dokumente bekommt, ohne bezahlt zu haben.**
2. **Dass niemand den Preis bestimmt außer dem Server.**
3. **Dass niemand den Dienst mit einer einzigen Anfrage lahmlegt.**

---

## 1. Zugang zu Dokumenten

`POST /api/dokumente` liefert nur aus, wenn eine der beiden Bedingungen gilt:

* Die mitgeschickte **Stripe-Session ist bezahlt** (wird bei Stripe
  nachgefragt, nicht geglaubt), oder
* **Demo-Modus** – und der ist in Produktion niemals automatisch: Fehlt dort
  der Stripe-Schlüssel, schlägt der Checkout fehl, statt Dokumente zu
  verschenken.

Ohne beides: **402**. Der End-to-End-Test prüft das bei jedem Lauf.

Die Zugangsberechtigung ist die Stripe-Session-ID — nicht erratbar, nicht
auflistbar, an genau einen Kauf gebunden. Sie steht in der E-Mail und in der
Adresszeile der Erfolgsseite.

## 2. Preis und Projektdaten

Der Preis steht **serverseitig** fest und wird nie aus der Anfrage
übernommen. Das Projekt durchläuft vor dem Checkout `validiereBauvorhaben()`:
Maße werden auf die zulässigen Bereiche beschnitten, unbekannte Detailwerte
auf die Vorgabe zurückgesetzt, erfundene Bewehrungsstellen verworfen, Türen
auf y = 0 gezwungen, die Öffnungszahl begrenzt.

**Dieselbe Prüfung läuft nach der Zahlung erneut**, bevor gerechnet wird.
Ein von Hand zusammengebauter Link kann damit keine Dokumente erzeugen, die
der Assistent nie zugelassen hätte.

Der Webhook verlangt eine **gültige Stripe-Signatur**; eine unsignierte
Anfrage wird abgewiesen (im Test geprüft).

## 3. Dateien, die hereinkommen

Die einzige ist das **Firmenlogo**. Seit 14.12.2026 prüft `lib/logo.ts` den
Inhalt statt der Angabe:

* nur `data:image/png` oder `data:image/jpeg`, Base64 sauber dekodierbar,
* die **Dateikennung am Anfang der Daten** muss zur Angabe passen,
* höchstens 500 kB,
* Bildmaße werden **aus dem Dateikopf gelesen**, bevor etwas dekodiert wird:
  höchstens 4 000 Punkte Kantenlänge, 8 Mio. Bildpunkte.

Der letzte Punkt schließt eine Bildbombe: pdf-lib löst ein PNG beim Einbetten
in rohe Bildpunkte auf, 4 Byte je Punkt. Ein PNG, dessen Kopf 20 000 × 20 000
ankündigt, ist als Datei wenige hundert Byte groß und belegt dekodiert 1,6 GB.

## 4. Belastung

`lib/ratelimit.ts` begrenzt je Adresse und Bereich (z. B. Musterdokumente:
20 Anfragen in 60 Sekunden). Die Begrenzung läuft im Arbeitsspeicher der
Funktion — bei mehreren gleichzeitigen Instanzen ist sie deshalb eine
Bremse, keine Mauer. Für die jetzige Größenordnung ausreichend; bei
steigender Last gehört sie an einen gemeinsamen Speicher.

Weitere Begrenzungen: höchstens 20 Öffnungen je Bauteil, 8 Abschnitte je
Wand, 40 Metadatenstücke in der Stripe-Session.

## 5. Browserseitige Härtung

Gesetzt in `next.config.ts` für jede Antwort:

| Header | Wert |
|---|---|
| Content-Security-Policy | `default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`, `img-src 'self' data: blob:` |
| X-Frame-Options | DENY |
| X-Content-Type-Options | nosniff |
| Referrer-Policy | strict-origin-when-cross-origin |
| Permissions-Policy | Kamera, Mikrofon, Standort, FLoC aus |
| Strict-Transport-Security | 2 Jahre, inkl. Subdomains |

`script-src` enthält `'unsafe-inline'` — das braucht Next.js für seine
Hydration. `'unsafe-eval'` nur in der Entwicklung.

## 6. Geheimnisse

Alle Schlüssel kommen aus Umgebungsvariablen. Nur Werte mit dem Präfix
`NEXT_PUBLIC_` erreichen den Browser; der Stripe-Secret-Key und das
Webhook-Geheimnis tun das nicht. Im Repository liegt keine `.env.local`
(siehe `.gitignore`), nur eine `.env.example` ohne Werte.

`npm run freigabe` prüft vor dem Start, dass die Pflichtvariablen gesetzt
sind — ohne ihre Werte auszugeben.

## 7. Abhängigkeiten

Sechs Produktivabhängigkeiten. Stand 14.12.2026 meldet
`npm audit --omit=dev` **0 Schwachstellen** (nach dem Wechsel auf
`next@16.5.1` und einem Fix für `source-map-js`).

---

## Was offen ist

* **Keine Prüfung durch Dritte.** Hier steht, was die eigene Analyse ergeben
  hat; ein Penetrationstest hat nicht stattgefunden.
* **Rate-Limit nur je Instanz** (siehe oben).
* **Kein Schutz gegen das Weitergeben eines Zugangslinks.** Wer ihn hat,
  bekommt die Dokumente. Das ist gewollt — der Kunde soll ihn auf einem
  zweiten Gerät öffnen können —, aber es heißt auch: Der Link ist das
  Produkt.
* **Dokumente werden bei jedem Abruf neu erzeugt.** Wer den Link oft
  aufruft, erzeugt jedes Mal Rechenlast. Eine Ablage fertiger Dateien
  (SPEICHER_OPTIONEN.md) würde das nebenbei entschärfen.

---

## Wenn etwas gefunden wird

Meldungen an die im Impressum genannte Adresse. Für Fehler in der
**Berechnung** — die hier schwerer wiegen als die meisten technischen
Lücken, weil danach Stahl bestellt wird — gilt das Verfahren in
CHANGELOG.md.
