# Changelog

Festgehalten wird hier, was ein **Ergebnis** verändert – nicht jede Änderung
am Code. Maßgeblich ist die **Berechnungsversion** (`BERECHNUNGS_VERSION` in
`lib/version.ts`). Sie steht auf jedem Dokument und neben jedem Gewicht auf
dem Bildschirm. Zwei Ergebnisse mit derselben Berechnungsversion müssen
übereinstimmen; zwei mit verschiedener dürfen es nicht.

---

## Berechnungsversion 2 — seit 13. November 2026

**Die Anschlusseisen zwischen Gründung und aufgehender Wand gehören dem
Bauteil darunter.**

*Was war:* Die Wand rechnete unten Anschlusseisen mit **und** die Bodenplatte
rechnete bei „aufgehende Wand darüber" dieselben Eisen ebenfalls. Wer beide
Bauteile plante, bestellte sie zweimal. Das Streifenfundament dagegen ließ
sie bewusst weg – drei Bauteile, zwei sich widersprechende Regeln.

*Was gilt:* Die Wand rechnet unten nichts mehr und weist stattdessen einen
Hinweis aus, dass die Eisen zum Bauteil darunter gehören. Das
Streifenfundament rechnet sie jetzt mit, mit eigener Bewehrungsstelle.

*Betroffene Bauteile:* Wand, Streifenfundament, Bodenplatte.

*Mengenwirkung:* Testwand 8,00 × 2,75 × 0,25 m: 446,7 → 381,4 kg,
12 → 11 Positionen. Musterprojekt (Kellerwand): 464,8 → 399,5 kg.
Streifenfundament: um die Steckeisen der aufgehenden Wand höher.

*Ausnahme:* Bei Stütze und Einzelfundament bleibt es beim Stützenfuß. Das
Fundament kennt die Längsbewehrung der Stütze nicht und könnte die
Steckeisen gar nicht richtig rechnen; doppelt gezählt werden sie dort
ohnehin nicht.

*Regressionstests:* `scripts/test-berechnung.ts` (Wand 381,4 kg, Gruppen
ohne „Anschluss unten"), `scripts/test-betrieb.ts` (Stahlwahl an
vorhandenen Stellen).

*Fachliche Freigabe:* **steht aus.**

*Commit:* `4db1634`

---

## Berechnungsversion 1 — bis 12. November 2026

Ausgangsstand. Enthielt die oben beschriebene Doppelzählung.

---

# Was sich ohne Mengenwirkung geändert hat

Diese Änderungen lassen jedes Ergebnis unverändert und erhöhen die
Berechnungsversion deshalb nicht.

| Datum | Änderung |
|---|---|
| 14.12.2026 | Rechenstand auf Bildschirm und Musterdokumenten sichtbar; Stempel auf PDFs ist Pflicht und nicht mehr vergessbar |
| 09.12.2026 | Anschlussbilder neu gezeichnet (Draufsicht je Seite, gespiegelt, Decken durchgezogen); neue Anschlussfälle oben und seitlich, alte Werte bleiben gültig und rechnen unverändert |
| 01.12.2026 | Anschlussauswahl per Bildklick statt Liste; Türen auf y = 0 und 2,00 m Höhe |
| 13.11.2026 | Doppelte Bewehrungsangaben im Parameter-Schritt aufgelöst |
| 22.10.2026 | Schräge Stäbe auf den Listen im wirklichen Winkel; Gesamtmaß zusätzlich zu den Teilmaßen |
| 22.10.2026 | Stahl je Bewehrungsstelle wählbar (ohne Wahl rechnet alles wie vorher) |
| 16.10.2026 | Gegliederte Positionsnummern; gleiche Höhe und Dicke je Wand |
| 14.10.2026 | Wände in mehreren Abschnitten |
| 05.10.2026 | Positionsgruppen, Betonmenge und Eigengewicht, Kategorien |
| 29.09.2026 | Dokumente laden nach der Zahlung von selbst |
| 15.09.2026 | Alarmmail, cookiefreie Statistik, Beispielseite für alle Bauteile |

---

# Verfahren bei einem nachträglich entdeckten Rechenfehler

Dieser Abschnitt ist kein Formalismus. Nach den Dokumenten dieser Software
wird Baustahl bestellt und eingebaut; ein Fehler, der still korrigiert wird,
ist gefährlicher als einer, der auffällt.

**1. Festhalten, bevor etwas geändert wird.**
Fehlerbild, betroffene Bauteile, betroffene Berechnungsversionen und ein
Testfall, der den Fehler zeigt. Der Testfall kommt ins Repository, bevor die
Korrektur kommt.

**2. Tragweite bestimmen.**
Zwei Fragen entscheiden alles Weitere:
*Liefert die Software zu wenig Stahl?* Dann ist es ein Sicherheitsmangel.
*Liefert sie zu viel?* Dann ist es ein wirtschaftlicher Fehler.
Zu wenig wiegt schwerer – danach richtet sich die Dringlichkeit.

**3. Korrigieren und die Berechnungsversion erhöhen.**
Jede Mengenänderung erhöht `BERECHNUNGS_VERSION` und bekommt hier einen
Eintrag mit Mengenwirkung, betroffenen Bauteilen und Regressionstest.
Eine Mengenänderung ohne neue Version ist ein Fehler für sich.

**4. Betroffene Käufe ermitteln.**
Die Zahlungssession hält den Code-Stand des Kaufzeitpunkts (`b` in den
Stripe-Metadaten, siehe `lib/payload.ts`). Darüber lässt sich eingrenzen,
welche Käufe unter einer fehlerhaften Version entstanden sind.

**5. Käufer unterrichten.**
Bei einem Sicherheitsmangel aktiv und unaufgefordert, mit klarer Aussage:
Welches Bauteil, welche Position, wie viel Stahl fehlt, was zu tun ist.
Bei einem wirtschaftlichen Fehler genügt der Hinweis beim nächsten Abruf.
Ein stiller Austausch der Zahlen ist in keinem Fall zulässig.

**6. Alte Dokumente bleiben nachvollziehbar.**
Der Stempel auf jedem Blatt nennt Berechnungsversion und Code-Stand. Ein
Dokument von damals muss sich auch später noch als „unter Version n
entstanden" lesen lassen – auch dann, wenn die Software längst weiter ist.

**7. Erst danach die Ursache abstellen.**
Zur Korrektur gehört die Frage, warum die Tests den Fehler nicht gefunden
haben, und ein Test, der ihn künftig findet.
