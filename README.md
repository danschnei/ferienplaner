# Ferienplaner CH — Interaktives Reise- & Budget-Studio (0 CHF)

Ruhige, aufgeräumte Web-App für die persönliche Reiseplanung ab der Schweiz (CHF), standardmässig konfiguriert für den **Kanton Glarus (GL)** inkl. Näfelser Fahrt, Pfingstmontag und Allerheiligen.

## Kernfunktionen
- **Interaktiver Reise- & Aktivitäten-Planer:** 40+ Reiseziele A–Z inkl. Schweizer Auto-Kurztrips (z. B. Südtirol, Slowenien, Piemont) und Hidden Gems (Färöer, Kirgisistan, Georgien, Azoren). Pro Ziel wählst du gewünschte Aktivitäten – Reisedauer, CHF-Budget (mit Komfort-Regler & Gruppengrösse 1–8 Pers.), OpenStreetMap-Karte und vorgefilterte Booking.com-/Airbnb-Links berechnen sich live.
- **Privater Ferienplan & Grundbilanz:** Jahres-Budgetbilanz, Ferientage-Bilanz (inkl. Glarus-Feiertags-Ersparnis), monatliche Reise-Sparrate und 12-Monats-Übersicht.
- **Einzelreise-Einladung („Hättest du Bock?“):** Teile nur **eine einzelne Reise** als Link (`#invite=...`) per WhatsApp. Freunde sehen weder deinen Jahresplan noch private Notizen, testen den Budget-Regler und melden zurück: **Bin dabei / Vielleicht / Eher nicht**.
- **Trennung Benutzeransicht vs. Admin-Bereich:** Im öffentlichen Internet-Hosting sehen Besucher standardmässig nur die **Benutzeransicht** (Reise- & Budget-Finder + Brückentage + Einladungslinks). Deinen privaten Ferienplan schaltest du nur auf deinen eigenen Geräten mit `?admin=1` (oder dem Schalter im Header) frei – deine Daten bleiben lokal im Browser (`localStorage`) + JSON-Backup.

## Lokal starten

```bash
npm install
npm run dev
```

## Kostenlos im Internet hosten (0 CHF, keine Kreditkarte)

### Option 1: Cloudflare Pages (am schnellsten)
1. `npm run build` ausführen → erzeugt den Ordner `dist/`.
2. Auf [dash.cloudflare.com](https://dash.cloudflare.com/) unter **Workers & Pages → Create → Pages → Upload assets** den Ordner `dist/` hochladen (oder das GitHub-Repo verbinden).
3. Deine App ist sofort unter `https://...pages.dev` erreichbar:
   - **Öffentliche Benutzeransicht für alle:** `https://deine-app.pages.dev/`
   - **Dein privater Admin-/Planungsbereich (nur lokal in deinem Browser):** `https://deine-app.pages.dev/?admin=1`

### Option 2: GitHub Pages (automatisch bei Push)
1. Projekt in ein GitHub-Repository pushen (`main`-Branch).
2. Unter **Settings → Pages → Source** auf **GitHub Actions** umstellen (`.github/workflows/deploy.yml` ist bereits enthalten).
