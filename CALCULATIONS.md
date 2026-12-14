# Rechengrundlagen

Diese Datei sammelt an einer Stelle, was die Software rechnet, mit welchen
Formeln, aus welcher Norm und mit welchen Annahmen. Sie ist für die
fachliche Prüfung gedacht: **Abschnitt 8 listet die Punkte, die eine zur
Tragwerksplanung befugte Person bestätigen muss.**

Stand: 14. Dezember 2026 · Berechnungsversion **2** (siehe CHANGELOG.md)

> Die Software ermittelt **Mengen** auf Basis konstruktiver
> Mindestbewehrung. Sie führt – mit der einen in Abschnitt 7 genannten
> Ausnahme – **keine lastabhängige Bemessung** durch.

---

## 1. Grundlagen für alle Bauteile

### Betonstahl

| Größe | Formel / Wert | Quelle |
|---|---|---|
| Dichte | 7 850 kg/m³ | — |
| Metergewicht | g = d²·π/4 · 7 850 · 10⁻⁶ kg/m | Geometrie |
| Stabquerschnitt | A = π/4 · (d/10)² cm² | Geometrie |
| Durchmesser | 8, 10, 12, 14, 16, 20 mm | Sortiment |
| Biegerollendurchmesser | d ≤ 16 mm → 4·d; d > 16 mm → 7·d | EC2 Tab. 8.1N |
| Übergreifung / Verankerung | **l_s ≈ 50·d**, aufgerundet auf cm | *Praxiswert*, siehe 8.1 |

### Betonklassen

C20/25 bis C40/50 mit f_ck und f_ctm nach EC2 Tab. 3.1
(C25/30: f_ck = 25, f_ctm = 2,6 N/mm²).

### Betondeckung

c_nom = c_min,dur + Δc_dev

c_min,dur je Expositionsklasse aus dem Nationalen Anhang; Δc_dev in
Österreich 10 mm, in Deutschland 15 mm (bei XC1 10 mm).

Bei Gründungen überschreiben die Mindestwerte aus EC2 4.4.1.3(4) diesen
Wert, wenn sie größer sind: gegen Sauberkeitsschicht ≥ 40 mm, unmittelbar
gegen Erdreich ≥ 75 mm, jeweils an Sohle und Seitenflächen.

### Lagermatten

Q-Matten Q188A bis Q636A, Liefermaß einheitlich 6,00 × 2,30 m, Maschenweite
150 mm. Gewählt wird die wirtschaftlichste Matte, deren Querschnitt
a_s die erforderliche Bewehrung deckt.

Mattenzahl:

```
nutzbare Fläche  = (6,00 − Stoß) · (2,30 − Stoß)
Bedarf           = Bauteilfläche · Lagen · 1,10     (Verschnitt)
Mattenzahl       = aufgerundet(Bedarf / nutzbare Fläche), mindestens 1
```

Der Stoß geht in **beide** Richtungen ab und wirkt deshalb doppelt auf die
Menge. Er ist frei eintragbar zwischen 150 mm (EC2 8.7.5.1) und 800 mm,
Vorgabe 350 mm („zwei Maschen + 5 cm").

### Stabbewehrung statt Matten

Durchmesser und Abstand gibt der Anwender vor, die Stückzahl folgt aus dem
Bauteilmaß, in beiden Richtungen und je Lage. Deckt die Wahl die
Mindestbewehrung nicht, **sperrt die Software den Kauf**, statt den Abstand
stillschweigend zu verringern – sonst stünde auf dem Plan etwas anderes als
gewählt.

### Stückzahl im Raster

```
Stück = max(2, aufgerundet(Strecke / Abstand) + 1)
```

---

## 2. Rundungs- und Mengenregeln

| Größe | Regel |
|---|---|
| Zuschnittlängen, Schenkelmaße | auf cm (2 Nachkommastellen in m) |
| Einzelgewicht Stab | auf 0,01 kg |
| Gesamtgewicht Position | auf 0,01 kg |
| Matten: Einzel- und Gesamtgewicht | auf 0,1 kg |
| Stückzahlen | **immer aufgerundet**, nie kaufmännisch |
| Bestellmenge Stahl | Bedarf · 1,05, **aufgerundet** auf ganze kg |
| Bestellmenge Beton | Volumen · 1,05, **aufgerundet** auf 0,1 m³ |

Zwischenwerte werden nicht gerundet; gerundet wird erst bei der Ausgabe
bzw. beim Bilden einer Position.

**Korrektur vom 14.12.2026:** Die Stahlbestellmenge wurde bisher kaufmännisch
gerundet. Bei 399,5 kg ergab das 419 kg statt der nötigen 419,475 kg – also
**weniger** als die daneben versprochene Reserve. Jetzt wird aufgerundet, an
einer Stelle für alle Dokumente (`lib/bestellmenge.ts`), und eine Invariante
hält fest, dass eine Reserve die Bestellmenge nie senken kann.

---

## 3. Nationale Anhänge

Belegt umgesetzt sind vier Unterschiede:

| Punkt | Österreich | Deutschland |
|---|---|---|
| Betonstahl | B550A/B550B, f_yk = 550 N/mm² (ÖNORM B 4707) | B500A/B500B, f_yk = 500 N/mm² (DIN 488) |
| Vorhaltemaß Δc_dev | 10 mm | 15 mm, bei XC1 10 mm |
| Wand-Mindestbewehrung (9.6.2) | A_s,vmin = 0,002 · A_c | A_s,vmin = 0,0015 · A_c |
| Normbezeichnungen | ÖNORM EN 1992-1-1 + B 1992-1-1 | DIN EN 1992-1-1 + NA |

Bewusst **nicht** unterschieden, weil beide Anhänge übereinstimmen oder die
Abweichung nur lastabhängige Terme betrifft: Mindestbewehrung von Platten
und Trägern (nur über f_yk), geometrische Mindestbewehrung von Stützen,
Bügelabstände, Biegerollen, Mattenprogramm.

---

## 4. Flächenbauteile

### Wand (EC2 9.6)

```
A_c          = Dicke · 100 cm²/m
A_s,vmin     = Faktor_NA · A_c              (0,002 AT / 0,0015 DE)
A_s,hmin     = max(0,25 · A_s,vmin ; 0,001 · A_c)
je Lage      = Gesamtwert / Lagenzahl
maßgebend    = max(vertikal, horizontal)    (Q-Matten tragen beidseits gleich)
```

Dazu je Rand ein Anschluss (siehe 6) und je Öffnung Zulagen (siehe 5).

### Decken- und Bodenplatte (EC2 9.2.1.1, 9.3.1.1)

```
Nutzhöhe d   = h − c_nom − d_s/2            (d_s ≈ 8 mm angenommen)
A_s,min      = max(0,26 · f_ctm/f_yk · b · d ; 0,0013 · b · d)
Querbewehrung ≥ 20 % der Hauptbewehrung
```

---

## 5. Öffnungen (Wand)

Je Öffnung werden angesetzt:

| Zulage | Bedingung | Länge |
|---|---|---|
| Sturzzulage, 2 Stäbe je Lage | Öffnung reicht nicht bis zur Oberkante | Breite + 2 · l_s |
| Brüstungszulage, 2 je Lage | Öffnung sitzt über dem Boden (y > 0) | Breite + 2 · l_s |
| Seitliche Zulage, 2 je Lage | immer | Höhe + 2 · l_s |
| Schrägstäbe 45°, je einspringender Ecke | wo Ecken entstehen | 1,00 m |

Eine Tür sitzt definitionsgemäß auf y = 0 und bekommt deshalb keine
Brüstungszulage. Ab 2,0 m Öffnungsbreite weist die Software darauf hin, dass
der Sturz gesondert zu bemessen ist.

---

## 6. Anschlüsse

| Art | Bewehrung |
|---|---|
| Anschluss an Decke (Wand endet) | abgewinkelte Anschlusseisen, je Lage im Raster |
| Wand läuft über die Decke weiter | gerade Stoßeisen (2 · l_s) **plus** Anschlusseisen für die Decke, je Seite auf der sie weitergeht |
| Arbeitsfuge / bestehende Wand | gerade Stoßeisen (2 · l_s), je Lage |
| Ecke | abgewinkelte Eckwinkel 0,80 + 0,80 m, je Lage |
| T- und Kreuzstoß | gerade Stoßeisen (2 · l_s) |
| Abzweig | Stoßeisen **plus** Anschlusseisen für die abzweigende Wand |
| freier Rand | U-Steckbügel Ø8/25, Steg = Dicke − 2 · c_nom |

**Wem die Eisen gehören:** Die Anschlusseisen zwischen Gründung und
aufgehender Wand stehen in der Liste des Bauteils **darunter** (Bodenplatte,
Streifenfundament) und nicht bei der Wand. Sie werden eingelegt, bevor die
Gründung betoniert wird. Bei Stütze und Einzelfundament ist es umgekehrt:
Dort stehen die Steckeisen bei der Stütze, weil das Fundament deren
Längsbewehrung nicht kennt. In beiden Fällen werden sie genau **einmal**
gezählt.

---

## 7. Stabbauteile und Gründungen

### Stütze (EC2 9.5)

```
A_s,min      = max(0,10 · N_Ed / f_yd ; 0,002 · A_c)
```

**N_Ed ist nicht bekannt**, angesetzt wird der geometrische Anteil
0,002 · A_c; darauf wird im Ergebnis ausdrücklich hingewiesen.
A_s,max = 0,04 · A_c. Bügel: d_s,w ≥ max(6 mm; d_s/4),
s ≤ min(20 · d_s; kleinere Querschnittsseite; 400 mm), verdichtet auf 0,6 · s
über die Länge der größeren Querschnittsseite an Anschlüssen und Stößen.

**Nicht enthalten:** Knicknachweis, Theorie II. Ordnung, Brandschutz.

### Träger (EC2 9.2)

```
A_s,min      = max(0,26 · f_ctm/f_yk · b_t · d ; 0,0013 · b_t · d)
ρ_w,min      = 0,08 · √f_ck / f_yk
s_l,max      = 0,75 · d
```

Obere Bewehrung am Endauflager ≥ 25 % der Feldbewehrung (9.2.1.2);
Oberflächenbewehrung ab 60 cm Bauteilhöhe (9.7).

### Streifen- und Einzelfundament (EC2 9.8.2, 12)

Zwei fachlich verschiedene Fälle:

* **Kragarm ≤ Fundamenthöhe** – gedrungen, biegesteif. Der Sohldruck wird
  über Druckstreben abgetragen; nach EC2 12 wäre das Fundament sogar
  unbewehrt zulässig. Angesetzt wird eine **konstruktive Querbewehrung von
  2,0 cm²/m**.
* **Kragarm > Fundamenthöhe** – der Kragarm wirkt als Platte, es gilt
  A_s,min = max(0,26 · f_ctm/f_yk · b · d ; 0,0013 · b · d).

Längsbewehrung ≥ 20 % der Querbewehrung. Stabenden aufgebogen (EC2 9.8.2.2).
Beim Einzelfundament liegt die Richtung mit dem längeren Kragarm unten; die
Nutzhöhen unterscheiden sich um einen Stabdurchmesser.

### Stützmauer – **die Ausnahme**

Das einzige Bauteil mit **Vorbemessung** statt Mindestbewehrung, weil hier
der Erddruck die Bewehrung bestimmt und sie um ein Vielfaches über A_s,min
liegt.

```
K_a          = tan²(45° − φ/2)              (Rankine, waagrechtes Gelände)
Einwirkungen  Erddruck aus Bodenwichte (ständig) + Auflast (veränderlich)
Bemessung    γ_G = 1,35 · γ_Q = 1,50
Biegebemessung nach üblichem Handverfahren
```

Standsicherheit (Kippen, Gleiten, Sohldruck) als **Orientierungswerte** mit
charakteristischen Lasten.

**Ausdrücklich nicht enthalten:** geböschtes Gelände, Linien- und
Fahrzeuglasten, Wasserdruck, Erdbeben, Setzungen, Grundbruch.

---

## 8. Offene fachliche Prüfpunkte

Diese Punkte muss eine zur Tragwerksplanung befugte Person bestätigen oder
korrigieren. **Bis dahin darf die Software nicht als normativ validiert
bezeichnet werden.** Die Reihenfolge ist nach Tragweite.

### 8.1 Übergreifungslänge l_s ≈ 50 · d

Eine Vereinfachung, kein Normwert. EC2 8.4/8.7 ermittelt l_s aus
Verbundbedingungen, Betonfestigkeit, Stababstand und Ausnutzungsgrad. 50 · d
ist ein in der Praxis gebräuchlicher, eher auf der sicheren Seite liegender
Wert für gute Verbundbedingungen, B550 und C25/30.

**Wirkung:** Jede Stoß-, Anschluss- und Zulagenlänge hängt daran.
**Frage:** Trägt 50 · d für den beworbenen Anwendungsbereich, oder braucht es
eine Fallunterscheidung (Verbundbedingung, Betonklasse)?

### 8.2 Konstruktive Fundamentbewehrung 2,0 cm²/m

Angesetzt bei gedrungenen Fundamenten statt der Platten-Mindestbewehrung.
**Frage:** Ist dieser Wert fachlich vertretbar, oder soll die
Platten-Mindestbewehrung auch dort gelten?

### 8.3 Anschlusseisen für die Decke je Bewehrungslage

Läuft die Wand über die Decke weiter, werden die Anschlusseisen für die
Decke **je Lage der Wand** im gewählten Raster angesetzt, je Seite auf der
die Decke weitergeht.
**Frage:** Ist die Lagenzahl der Wand der richtige Multiplikator?

### 8.4 Vorbemessung der Stützmauer

Rankine statt Coulomb, keine Wandreibung, waagrechtes Gelände,
Teilsicherheiten 1,35/1,50, Handverfahren für die Biegebemessung.
**Frage:** Trägt dieses Modell als Vorbemessung, und ist der
Anwendungsbereich im Ergebnis richtig abgegrenzt?

### 8.5 Wand-Mindestbewehrung Deutschland

0,0015 · A_c nach DIN EN 1992-1-1/NA, mit dem Hinweis, dass bei schlanken
oder hoch belasteten Wänden 0,003 · A_c gilt – das hängt von der Normalkraft
ab und wird nur als Hinweis ausgegeben.
**Frage:** Reicht der Hinweis, oder muss der Fall erzwungen werden?

### 8.6 Nutzhöhe mit d_s ≈ 8 mm

Bei Platten wird d = h − c_nom − d_s/2 mit angenommenem d_s = 8 mm
gerechnet, auch wenn später dickere Stäbe gewählt werden.
**Frage:** Vertretbar, oder soll d dem gewählten Durchmesser folgen?

### 8.7 Verschnittfaktor Matten 1,10

Pauschal 10 % Zuschlag auf die Mattenfläche.
**Frage:** Für Bauteile mit vielen Öffnungen ausreichend?

### 8.8 Nicht gerechnet, nur hingewiesen

Zur Vollständigkeit: lastabhängige Biege- und Querkraftbemessung,
Durchstanzen, Knicken, Rissbreitennachweis, Verformungen, Brandschutz,
Erdbeben, Ermüdung, Grundbruch und Setzungen sind **nicht** enthalten.
**Frage:** Ist diese Liste vollständig und im Haftungshinweis richtig
abgebildet?

---

## 9. Wie geprüft wird

| Prüfung | Was sie festhält |
|---|---|
| `test:berechnung` | Kennwerte gegen von Hand nachgerechnete Normwerte, Wand als Regressionsfall (399,5 kg Musterprojekt), Positionsnummern, AT/DE |
| Drift-Prüfung | Jede angebotene Bewehrungsstelle erzeugt auch Bewehrung – über alle Detailkombinationen |
| Invarianten | 240 zufällige, reproduzierbare Bauteile: keine negativen Mengen, Positionssumme = Gesamt, netto ≤ brutto, Reserve senkt die Bestellmenge nie, gleiche Eingabe = gleiches Ergebnis, länger ergibt nie weniger |
| `test:layout` | 58 Dokumente ohne überdeckte Beschriftung, Winkeltreue schräger Stäbe |
| `test:betrieb` | Payload, Migrationen, Abschnitte, Stahlwahl, Türen |
| `test:e2e`, `test:eingaben` | Ablauf, Eingabeprüfung, Paywall, Webhook |

**Was die Tests nicht leisten:** Sie prüfen, dass die Software rechnet, was
sie zu rechnen beansprucht. Ob dieser Anspruch fachlich richtig ist, prüft
Abschnitt 8.
