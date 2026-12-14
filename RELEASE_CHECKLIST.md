# Freigabe-Checkliste

Abzuarbeiten vor dem **kommerziellen** Start. Technische Freigabe und
fachliche Freigabe sind zwei verschiedene Dinge; beide müssen vorliegen.

`npm run freigabe` prüft automatisch, was sich maschinell prüfen lässt, und
nennt die offenen Punkte. Alles andere steht hier.

---

## 1. Technisch

- [ ] `npm run pruefen` läuft fehlerfrei durch (Typen, Stil, Berechnung,
      Betrieb, PDFs, Layout, Build).
- [ ] `npm run test:eingaben` und `npm run test:e2e` laufen gegen einen
      lokalen Server fehlerfrei durch.
- [ ] Die GitHub-Action „Prüfen" ist auf `main` grün.
- [ ] `npm audit --omit=dev` zeigt keine offene kritische Meldung, oder jede
      verbliebene ist schriftlich als „trifft auf diesen Betrieb nicht zu"
      bewertet.
- [ ] Die Veröffentlichung läuft automatisch: Ein Push auf `main` erzeugt in
      Vercel ein Deployment. (Offener Punkt P1-5: Der Vercel-Webhook fehlt
      im GitHub-Repository.)
- [ ] Rollback erprobt: In Vercel lässt sich ein früheres Deployment wieder
      auf Produktion setzen, und es ist ausprobiert worden.

## 2. Umgebungsvariablen in Vercel (Produktion)

- [ ] `STRIPE_SECRET_KEY` – **Produktivschlüssel**, nicht der Testschlüssel
- [ ] `STRIPE_WEBHOOK_SECRET` – aus dem Produktiv-Webhook
- [ ] `NEXT_PUBLIC_BASIS_URL` – die echte Domain
- [ ] `RESEND_API_KEY` und verifizierte Absenderdomain (SPF, DKIM, DMARC)
- [ ] `NEXT_PUBLIC_KONTAKT_MAIL`, `ALARM_MAIL`
- [ ] Test- und Produktivschlüssel sind in getrennten Umgebungen hinterlegt.

## 3. Zahlung (im Stripe-Testmodus geprüft)

- [ ] Erfolgreiche Zahlung schaltet die Dokumente frei.
- [ ] Abgebrochene Zahlung schaltet nichts frei und verliert keine Eingaben.
- [ ] Doppelklick auf „Bezahlen" erzeugt keine zweite Bestellung.
- [ ] Doppelt zugestellter Webhook wird nur einmal verarbeitet.
- [ ] Ein manipulierter Preisparameter wird abgelehnt.
- [ ] Download ohne Kaufberechtigung wird abgewiesen (402).
- [ ] Der Zugangslink aus der E-Mail funktioniert auf einem zweiten Gerät.
      **Offener Punkt P0-2: Das Firmenlogo fehlt dort derzeit.**
- [ ] Rechnung bzw. Zahlungsbestätigung erreicht den Kunden.

## 4. Rechtlich

- [ ] Impressum vollständig (§ 5 ECG, § 14 UGB): Firmenwortlaut, Rechtsform,
      Anschrift, UID, Firmenbuch bzw. GISA, Gewerbe, Kammer, Behörde,
      Kontakt.
- [ ] Datenschutzerklärung vollständig (Art. 13 DSGVO): Verantwortlicher,
      Zwecke, Rechtsgrundlagen, Empfänger, Fristen, Betroffenenrechte,
      Aufsichtsbehörde.
- [ ] AGB bzw. Nutzungsbedingungen vorhanden und einbezogen.
- [ ] Bei Verkauf an Verbraucher: Widerrufsbelehrung und die ausdrückliche
      Zustimmung zur sofortigen Bereitstellung digitaler Inhalte samt
      Kenntnisnahme des Erlöschens des Widerrufsrechts.
- [ ] Preisangaben: Bruttopreis, Umsatzsteuer, bei Kleinunternehmer der
      entsprechende Hinweis.
- [ ] Auftragsverarbeitungsverträge mit Stripe, Vercel und Resend liegen vor.
- [ ] Eine juristische Prüfung der Texte hat stattgefunden. **Diese Software
      kann das nicht ersetzen.**

## 5. Fachlich

- [ ] Eine zur Tragwerksplanung befugte Person hat die Berechnungsgrundlagen
      geprüft und freigegeben – je Bauteil, mit Datum und Namen.
- [ ] Die Berechnungsversion, auf die sich diese Freigabe bezieht, ist in
      CHANGELOG.md festgehalten.
- [ ] Der Haftungshinweis sagt in dieser Fassung nichts zu, was die Software
      nicht leistet.
- [ ] Für jedes Bauteil ist dokumentiert, was gerechnet wird, was nicht, und
      wann eine Statik erforderlich ist.

## 6. Nach der Freigabe

- [ ] Stempel auf einem gekauften Dokument geprüft: Berechnungsversion und
      Code-Stand stehen darauf.
- [ ] Ein echter Kauf (kleiner Betrag) wurde von Anfang bis Ende durchlaufen.
- [ ] Alarmmail erreicht den Betreiber bei einer Störung.
