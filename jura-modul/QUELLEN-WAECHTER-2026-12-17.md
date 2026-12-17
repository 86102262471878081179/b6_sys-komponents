# Quellen-Wächter Jura — Stand 17.12.2026

Drift ehrlich: Gesetzespuls war um 18:32 Uhr als „implementiert" gemeldet, stand aber nur in einer Prüfnotiz, nicht im Jura-Modul. Jetzt wirklich eingebaut.

## Eingebaut in `jura-modul-notebook-2026-12-17/links.json`
18 Gesetze-Links unverändert + 4 Wächter-Quellen. Link-Wächter prüft alle 22. Tests 6/6 OK.

| Quelle | Rolle | Amtlich? | Grenze |
|---|---|---|---|
| Gesetzespuls https://gesetzespuls.de/ueber | Frühwarnung Gesetzgebung, DIP-Daten des Bundestags, MCP-Beta lesend, kein Konto | Nein, unabhängiger Prototyp | Keine Verkündung; verbindlich nur amtliche Dokumente/Bundesgesetzblatt |
| EUR-Lex https://eur-lex.europa.eu/ | EU-Recht, Amtsblatt der EU | Ja, für EU-Recht | Deutsches Recht bleibt Bundesgesetzblatt / gesetze-im-internet.de |
| Offene Urteile https://www.offeneurteile.de/ | Urteile zur Veröffentlichung anfragen, Publikation über openJur | Nein | Eigene Urteile nur pseudonymisiert, Datenschutz-Gate, nichts ohne Thomas' Freigabe anfragen/hochladen |
| openJur https://openjur.de/ | Rechtsprechungs-Datenbank | Nein | Entscheidung immer am Original bzw. beim Gericht prüfen |

## Live-Prüfung 17.12.2026 abends
Gesetzespuls 200, Offene Urteile 200, openJur 200. EUR-Lex antwortet auf automatische Anfragen mit 202 (Bot-Schutz), Seite selbst ist die amtliche EU-Quelle — als „erreichbar, HEAD 202" vermerkt, nicht als 200 geschönt.

## Regel
Wir beraten nicht. Wir entscheiden nichts. Wir informieren. Keine echten Namen, Aktenzeichen oder Originaldokumente an diese Dienste. Keine Anfrage, kein Upload ohne ausdrückliche Freigabe je Fall.

Offen: MCP-Anbindung Gesetzespuls nur vorbereitet (Endpunkt bekannt), nicht verbunden. GitHub/Notebook-Upload dieser Änderung nur mit Thomas' Go.
