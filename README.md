# Portfolio – Damir Hasanovic

Persönliche Portfolioseite für die Einzelarbeit im Modul **Web Engineering** (BFH, HS2026).
Umgesetzt mit HTML, CSS und Vanilla JavaScript (ES-Module), ohne Framework und ohne Build-Schritt.

**Live:** https://damir1110.github.io/portfolio-page/

Das Leitmotiv ist die Schnittstelle zwischen Fachbereich und IT: Im Hero verbindet der Mauszeiger
Fachbegriffe (links, Safran) mit IT-Begriffen (rechts, Kobaltblau). Die beiden Farben ziehen sich
durch die ganze Seite.

## Funktionen

| Bereich | Umsetzung |
| --- | --- |
| Hero | Canvas-Netz, das auf Maus und Touch reagiert (Klick sendet einen Impuls); pausiert ausserhalb des Sichtbereichs (IntersectionObserver, `visibilitychange`); kinetische Typografie mit variabler Schrift (Achsen `wght`, `wdth`) |
| Über mich | Bento-Raster mit Foto (`srcset`), Hobby-Fotos mit Beschriftung, Umschalter «Als SAP-Stammdatensatz anzeigen» mit Daten aus JSON, Tipp-Animation und View Transitions API |
| Werdegang | Zeitlinie aus JSON mit Filter (Beruf, Ausbildung), verknüpft mit einer **Leaflet.js**-Karte; die Karte folgt dem Dark Mode |
| Skills | **D3.js**-Balkendiagramm mit Kategorie-Filter, Farblegende, Animation, Tooltip, Neuzeichnen bei Grössenänderung (ResizeObserver) und Farbwechsel |
| Projekte | 12 Projekte aus JSON, nach Jahr sortiert; Tag-Filter kombiniert mit Volltextsuche (debounced), Akkordeon; Bilder per `loading="lazy"`, Video wird erst beim Öffnen eingebunden; Figma-Prototypen im nativen `<dialog>`; Quiz «Echt oder erfunden?» zur Deepfake-Zeitung, die als PDF mit Hinweis auf jeder Seite gelesen werden kann |
| GitHub | **GitHub REST API**: Profil, Repos und Sprachen pro Repo werden kombiniert; **Caching** in `localStorage` mit Ablaufzeit; **Pagination** («Weitere laden»); **Authentifizierung** per Personal Access Token (Bearer, nur `sessionStorage`, geprüft über `/user`); Anzeige des API-Kontingents; eigene Fehler für Rate Limit und ungültigen Token; **D3-Donut** der Sprachen über alle geladenen Repos |
| Kontakt | Validierung mit Constraint Validation API und eigenen Fehlermeldungen, Übergabe der fertigen Nachricht an das E-Mail-Programm (`mailto`), vCard-Download aus dem Browser (Blob), E-Mail-Adresse in die Zwischenablage kopieren |
| Navigation | Befehlsmenü mit ⌘K / Ctrl+K / `/`, vollständig per Tastatur bedienbar (ARIA combobox/listbox, Fokusfalle); aktiver Menüpunkt beim Scrollen; Fortschrittsbalken; Handy-Menü als Vollbild mit Scrollsperre; interne Links scrollen sanft, ohne `#` in die Adresse zu schreiben, damit Neuladen immer oben beginnt |
| Animationen | Farbwechsel als Kreis (View Transitions), Titel und Zeitlinie scroll-getrieben (`animation-timeline: view()` mit `@supports`), Projektvorschau folgt der Maus (`requestAnimationFrame`), Zähler beim Einblenden |
| Dark Mode | Umschalter, `prefers-color-scheme`, Speicherung in `localStorage`; Canvas, Diagramme und Karte färben sich mit |
| Teilen | Open-Graph- und Twitter-Card-Tags mit eigenem Vorschaubild (1200 × 630), kanonische URL |
| 404-Seite | Eigene Fehlerseite im Stil der Seite mit Meldung wie in der SAP-Statusleiste; übernimmt das Farbschema |

## Bezug zu den Bewertungskriterien

**Responsivität**
- `clamp()` für Schrift und Abstände, Media Queries bei 1100, 860 und 560 px
- CSS Grid und Flexbox mit `minmax(0, 1fr)` und `min-width: 0`, damit nichts überläuft
- `@media (hover: none)` für Touch-Geräte, D3-Diagramme passen sich per ResizeObserver an
- Geprüft von 320 bis 1920 px in beiden Farbschemas: kein horizontaler Scrollbalken, kein abgeschnittener Inhalt
- Getestet auf iPhone (Safari) und Mac; Handy-Menü mit voller Höhe und Scrollsperre

**Codequalität und Komplexität**
- Ein Modul pro Aufgabe (`js/modules/`), gemeinsame Hilfsfunktionen in `utils.js`, Einstellungen zentral in `config.js`
- Inhalte getrennt vom Code in `data/*.json`
- Keine Inline-Styles im HTML, Design-Tokens als CSS Custom Properties; JavaScript setzt nur berechnete Werte wie Breiten, Positionen und Sprachfarben
- API-Zugriff gekapselt in `github-api.js` mit Cache-Schicht (`cache.js`), parallelen Anfragen (`Promise.all`) und Fehlerklassen
- Externe Bibliotheken: D3.js 7.9 und Leaflet 1.9 (über jsDelivr)
- Bilder als WebP komprimiert und per `loading="lazy"` nachgeladen

**Gestaltung**
- Eigene Farbwelt (Papier, Tinte, Safran, Kobalt) und zwei Schriften: Bricolage Grotesque (Titel) und IBM Plex Sans (Text)
- Barrierefreiheit: Skip-Link, sichtbarer Fokus, ARIA-Attribute, Kontraste nach WCAG AA in beiden Farbschemas, `prefers-reduced-motion` wird überall respektiert
- Sicherheit: Daten aus der API nur über `textContent`, nie `innerHTML`; der Token landet nie in der URL oder in `localStorage`

## Struktur

```
index.html     Hauptseite
404.html       Fehlerseite
assets/        Foto, Favicon, Vorschaubild, hobbies/, projects/ (Bilder, Video, PDF)
css/           base.css · layout.css · components.css · responsive.css · not-found.css
data/          profile.json · experience.json · skills.json · projects.json
js/
  main.js      Einstiegspunkt
  config.js    GitHub-Name, E-Mail, Links
  not-found.js Skript der 404-Seite
  utils.js     Hilfsfunktionen
  modules/     ui · hero-network · kinetic-type · command-palette · master-record ·
               experience · skills-chart · projects · cache · github-api ·
               github-view · contact-form
```

## Lokal starten

`fetch()` auf JSON-Dateien funktioniert nicht über `file://`. Deshalb einen lokalen Server verwenden,
zum Beispiel die VS-Code-Erweiterung «Live Server» oder:

```bash
python3 -m http.server 8000
```

Danach http://localhost:8000 öffnen.

## Quellen

- Schriften: [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque) und [IBM Plex Sans](https://fonts.google.com/specimen/IBM+Plex+Sans) über Google Fonts
- Bibliotheken: [D3.js](https://d3js.org) (ISC-Lizenz), [Leaflet](https://leafletjs.com) (BSD-2-Clause)
- Kartendaten: © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende
- Projektbilder, Video und Texte: eigene Arbeiten aus dem Studium an der BFH; SwissDrive mit Einverständnis von Dominik
- Fotos: eigene Aufnahmen; Teamfoto des SV Slavonija Bern
- Die Zeitung «Aareblatt» ist eine fiktive Übungsausgabe aus dem Modul «Glaubhaft fälschen»; drei ihrer sechs Artikel sind erfunden
