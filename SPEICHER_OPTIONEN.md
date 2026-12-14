# Wo sollen gekaufte Dokumente liegen?

Entscheidungsvorlage zu den offenen Punkten P0-2 (Firmenlogo geht auf einem
anderen Gerät verloren) und P0-3 (ein bezahlter Link liefert nach einer
Programmänderung andere Zahlen als am Kauftag).

Stand 14. Dezember 2026. **Nichts davon ist eingebaut** – das geschieht erst
nach deiner Entscheidung.

---

## Zuerst die Zahl, die alles entscheidet

Die erzeugten Dokumente sind **winzig**. Gemessen am heutigen Stand:

| Dokument (Wand) | Größe |
|---|---|
| Bauplan | 5,3 kB |
| Biegeliste | 5,8 kB |
| Stückliste | 7,2 kB |
| **zusammen** | **18,3 kB** |

Dazu kommt das Firmenlogo, das in jedes der drei Blätter eingebettet wird.
Bei einem typischen PNG von 100 kB sind das rund **320 kB je Kauf**, bei
gar keinem Logo rund 20 kB.

**Damit ist die Speicherfrage keine Kostenfrage.** Selbst 1 000 Käufe im
Jahr ergeben 320 MB – das liegt bei jedem der unten genannten Anbieter im
kostenlosen Bereich. Zu entscheiden ist nicht, was es kostet, sondern wie
viel Aufwand und wie viel Verantwortung du dir einhandelst.

---

## Weg A – Die fertigen PDFs beim Kauf per E-Mail mitschicken

Resend ist bereits eingebunden und verschickt heute schon den Zugangslink.
Die drei Dokumente werden beim Kauf einmal erzeugt und als Anhang
mitgeschickt.

**Dafür:** Kein neuer Dienst, keine laufenden Kosten, keine Speicherfristen,
keine zusätzlichen personenbezogenen Daten bei dir. Der Kunde hat seine
Unterlagen unveränderlich in seinem Postfach – auf jedem Gerät, auch in
zehn Jahren, auch wenn es die Software nicht mehr gibt. Logo und Zahlen
sind eingefroren.

**Dagegen:** E-Mails verschwinden in Spam-Ordnern, Anhänge werden von
manchen Firmen-Servern entfernt, und wer die Mail löscht, hat nichts mehr.
Ein „Download erneut" gibt es ohne weiteren Speicher nicht.

**Aufwand:** klein. Die Dokumentenerzeugung läuft bereits im Webhook.

## Weg B – Fertige PDFs in einem Objektspeicher ablegen

Beim Kauf werden die drei Dokumente erzeugt und abgelegt; der Link lädt
genau diese Dateien, für immer unverändert.

**Cloudflare R2**, Preise laut Anbieterseite (zuletzt aktualisiert
8. Dezember 2026):

| Posten | Preis |
|---|---|
| Speicher Standard | 0,0185 $ je GB und Monat (bestehende Abos 0,015 $ bis 15.03.2027) |
| Schreibvorgänge (Class A) | 4,50 $ je Million |
| Lesevorgänge (Class B) | 0,36 $ je Million |
| Datenausgang | **kostenlos** |
| Kostenlos je Monat | 10 GB Speicher, 1 Mio. Schreib-, 10 Mio. Lesevorgänge |

Bei 320 kB je Kauf passen rund **30 000 Käufe** in den kostenlosen Bereich.
Realistisch zahlst du auf Jahre hinaus nichts.

**Vercel Blob** wäre die bequemere Wahl, weil alles bei einem Anbieter
bliebe. **Die aktuellen Preise konnte ich aus dieser Sitzung nicht abrufen**
(die Seiten von vercel.com waren nicht erreichbar) – ich trage sie nach
oder du liest sie in deinem Vercel-Konto unter Storage ab. Ich nenne hier
bewusst keine Zahlen aus dem Gedächtnis.

**Dafür:** Das Versprechen „dauerhaft gültig" wird wahr. Erneuter Download
jederzeit, auf jedem Gerät, mit Logo und mit den Zahlen vom Kauftag.

**Dagegen:** Ein zusätzlicher Dienst, ein zusätzlicher
Auftragsverarbeitungsvertrag, eine Aufbewahrungsfrist, die du festlegen und
in der Datenschutzerklärung nennen musst, und ein Löschkonzept.

**Aufwand:** mittel.

## Weg C – Nur einen Projektschnappschuss ablegen

Statt der PDFs werden Projektdaten, Logo, Berechnungsversion und Kaufdatum
abgelegt; die Dokumente werden bei Bedarf neu erzeugt.

**Dafür:** Weniger Speicher (etwa 100 kB je Kauf), und Verbesserungen am
Layout kommen auch alten Käufen zugute.

**Dagegen:** Die Dokumente sind damit **nicht** eingefroren. Damit ein
Dokument von damals heute noch dieselben Mengen ergibt, müsste der alte
Rechenstand lauffähig bleiben – das ist auf Dauer der teuerste Weg, auch
wenn er zuerst billig aussieht.

**Aufwand:** mittel, langfristig hoch.

## Weg D – Downloadfrist statt „dauerhaft"

Kein Speicher. Stattdessen wird das Versprechen angepasst: Die Dokumente
sind z. B. 30 Tage abrufbar, danach erlischt der Anspruch.

**Dafür:** Kein Aufwand, keine Kosten, keine Fristen.

**Dagegen:** Du nimmst dem Produkt ein Verkaufsargument, und die Texte auf
`/rechtliches` und `/beispiele` müssen geändert werden. Das Problem mit dem
verlorenen Logo ist damit **nicht** gelöst – es tritt innerhalb der 30 Tage
genauso auf.

---

## Meine Empfehlung

**Weg A sofort, Weg B dazu, sobald dir danach ist.**

Weg A löst beide P0-Punkte mit dem, was schon da ist: Der Kunde bekommt
seine Unterlagen unveränderlich, mit Logo, auf jedem Gerät – und du
speicherst dafür nichts, was du später löschen, schützen und in der
Datenschutzerklärung erklären musst. Das ist für ein Ein-Personen-Unternehmen
die ehrlichste Lösung.

Weg B ist der Komfort obendrauf: „noch einmal herunterladen" ohne Mailsuche.
Er kostet dich bei R2 auf absehbare Zeit nichts, aber er kostet dich eine
Aufbewahrungsfrist und einen Vertrag mehr.

Weg C würde ich nicht nehmen: Er sieht sparsam aus und bürdet dir die Pflicht
auf, alte Rechenstände am Leben zu halten – genau die Last, die im Dezember
schon einmal zu einer Stunde Fehlersuche geführt hat.

Weg D nur, wenn du das Versprechen bewusst zurücknehmen willst.

---

**Quellen:** [Cloudflare R2 – Pricing](https://developers.cloudflare.com/r2/pricing/)
(abgerufen am 14.12.2026, Seite zuletzt aktualisiert 08.12.2026).
Preise von Vercel Blob konnten aus dieser Sitzung nicht abgerufen werden.
