# Ferienplaner CH — Private Admin-Konsole & Reise-Umfragen (0 CHF)

Ruhige, aufgeräumte Web-App für die persönliche Reiseplanung ab der Schweiz (CHF), standardmässig konfiguriert für den **Kanton Glarus (GL)** inkl. Näfelser Fahrt, Pfingstmontag und Allerheiligen.

## Architektur (Privatsphäre & Einfachheit)
- **Keine öffentliche Konfigurations-Seite:** Wer die Basis-URL (`https://danschnei.github.io/ferienplaner/`) einfach aus dem Internet aufruft, sieht nur eine private Hinweis-Seite und kann nichts konfigurieren.
- **Deine Admin-Konsole (`?admin=1` oder lokal):** Voller Zugriff auf alle 56 Reiseziele (12 europäische Städtetrips + 44 Länder-/Roadtrip-Ziele), grobe Kostenübersicht beim Erstellen, Brückentage-Optimierer (GL) und deinen privaten Jahresplan (`localStorage` + JSON-Backup).
- **Geteilter Einladungs-Link (`#invite=...` — reine Umfrage-Ansicht):** Freunde sehen ausschliesslich die eine geteilte Reise:
  - Alle Reisedetails (Zeitraum, Dauer, Route, geplante Aktivitäten, vorgemerkte Unterkünfte, Karte)
  - Grobe Einschätzung, wie etwa was eingeplant ist (Anreise, Unterkunft, Vor Ort — ohne Konfigurations-Regler)
  - **Direkter Kalender-Export (`.ics`)** zum Hinzufügen in Apple Kalender, Outlook oder Google Kalender
  - Einfache Umfrage-Rückmeldung: **„Ja, ich bin dabei!“**, **„Ich habe noch Anpassungen“** (mit Schnell-Punkten & Wunschfeld) oder **„Leider nicht dabei“**

## Lokal starten

```bash
npm install
npm run dev
```

## Live auf GitHub Pages

- **Basis-URL (privat / nur per Einladungs-Link):** https://danschnei.github.io/ferienplaner/
- **Deine Admin-Konsole (einmal auf eigenem Gerät öffnen):** https://danschnei.github.io/ferienplaner/?admin=1
- **Automatisches Deployment:** Jeder `git push` auf `main` löst automatisch `.github/workflows/deploy.yml` aus.
