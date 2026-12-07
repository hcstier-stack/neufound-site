# neufound-site

Statische Website von Neufound (neufound.ai): Startseite als Drehscheibe zu Produkt und Lehre, Termin- und Anfrageformulare, Bestellstrecke, Rechtstexte.
Kein Build, keine Fremdskripte, keine Fremdschriften, keine Tracker; IBM Plex (SIL OFL 1.1) liegt in `fonts/`. Einziger Aufruf nach außen: das Absenden eines Formulars an `LEAD_URL` (`konfig.js`).

| Datei | Zweck |
|---|---|
| `index.html`, `produkt.html`, `lehre.html`, `termin.html` | Seiten (Stil `site.css`, Skript `site.js`) |
| `anfrage.js`, `formular.js` | Anfrage- und Terminformulare: reine Funktionen (testbar) und DOM-Teil |
| `konfig.js` | `VERTRIEB_URL`, `LEAD_URL`, `BUCHUNG_URL` (leer = eigenes Terminformular), `SPERRTAGE` |
| `bestellen.html`, `danke.html`, `signup.js`, `registrieren/` | Bestellstrecke |
| `agb.html`, `bedingungen.html`, `impressum.html`, `datenschutz.html`, `recht.css` | Pflichtseiten |
| `fonts/`, `CNAME`, `.nojekyll` | Schrift, Domain, GitHub Pages |

Tests: `node --test tests/*.mjs` (Seiten, Links, Formulare, Terminlogik; es wird nie gesendet).
Hosting: GitHub Pages, Branch `main`. Lokal ansehen: `python3 -m http.server 8000`; auf localhost und bei `file:` sendet kein Formular (nur Hinweis).
