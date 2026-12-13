# b6_sys-komponents

Black Six Strategie · Deca Omni-Consultant Mensch+KI

Projekt- und Dokumentations-Repository für Dokumentenordnung, Prüfmethoden und Maschinen-Komponenten. Kein Shop, keine laufende Kundenplattform, keine Rechtsberatung und keine Vertretung.

## Status

Nur was real ist:

- Real: Registry, Hash-Kette, Archiv, Index, Prüfmethodik mit 13 Rollen, HTML-Oberflächen
- Real mit Teilen als Stub: CLI
- Dokumentiert: Core, Ingest, Rules, Transport, API, Deploy
- Geplant: Consensus, Recovery, Cluster, Vector

Belegte Zahlen: 94 klassifizierte B6-Einträge, 73 sortierte Dateien, 74 Einträge im Modul-Index, 13 Prüfrollen, 91 und 274 Seiten Dokumentation.

Keine Zertifizierung, keine ISO- oder EU-AI-Act-Konformitätsgarantie, kein WORM-, Kernel- oder Post-Quantum-Laufzeitanspruch ohne Nachweis im Code und in Tests.

## Getesteter Kern

Die Policy-Engine unter `core/runtime-governance/` ist ein kleiner Python-Kern ohne Abhängigkeiten: strikter JSON-Loader, exakte Aktionsnamen, Vorrang deny vor review vor allow, unbekannte Aktionen gehen in review. Sie enthält 5 Regeln: Secrets, Falldaten sowie Gesundheits- und Minderjährigendaten öffentlich deny, Behauptungen ohne Beleg review, normaler Dokumentenindex allow.

Grenze: Die Engine bewertet nur Aktionsnamen. Sie scannt keine Inhalte, erkennt keine Secrets selbst und haengt nur an einem kleinen lokalen FastAPI-Geruests (PHASE4_API.md, HTTP-Schicht lokal in-process getestet, nicht deployt). Die Einstufung bleibt Sache des Aufrufers und des Menschen.

Tests lokal, Python 3.12:

```bash
python -B -m unittest discover -s tests/unit -v
```

Stand 2026-12-12: 79 Tests, alle OK. Dazu 5 FastAPI-HTTP-Integrationstests in-process (`tests/integration/`, Testabhängigkeiten getrennt) und 22 JavaScript-Tests (`tests/js/`). Die Erweiterung bringt einen lokalen Dokumenteneingang (SHA-256/SHA3-512, MIME-Abgleich, Duplikat- und Quarantäne-Regeln, nur Metadaten), einen lesenden Dienstkern mit MCP-stdio-Subset und eine Komponenten-Evidenz mit 9 belegten Komponenten bei 0 Registry-Codebindungen; Deploy-Endpunkte bleiben `null`, nichts davon ist öffentlich deployt. Erweiterungsstand: `status_erweitert.json`. Eine Statusquelle für Zahlen, Komponenten, Links und Kontakt ist `status.json`; Sync-Tests prüfen README, Plattform, Architektur und vorbereitete Texte dagegen. Vier Diagramme: `docs/DIAGRAMME.md`.

Die bereinigte Registry liegt unter `registry/` (114 Einträge: 91 Entitäten, 23 Notebook-Einträge; 98 dokumentiert, 16 geplant, 0 real ohne Code-Beleg). Audit und Zählung: `registry/REGISTRY_AUDIT.md`.

## Streamlit-App

Saubere neue App, `streamlit_app.py` im Repository-Root, einzige externe Abhängigkeit Streamlit. Übersicht mit ehrlichen Zahlen, Registry-Suche und -Filter, Architektur, Policy-Check über die echte Engine, Hash-Werkzeuge mit Sitzungs-Hashkette, CALM-Prüfung. Kein Netzwerk, kein externer Chat, kein Alt-HTML, keine Mock-Erfolge. Die Hashkette lebt nur in der Sitzung, speichert nur Hashes und ist kein WORM.

```bash
pip install -r requirements.txt
streamlit run streamlit_app.py
```

Die Logik liegt testbar ohne Streamlit in `sparten/05_oberflaeche/app_logik.py`. Streamlit live: Die App ist in Streamlit Community Cloud deployt (Repository, Branch `main`, Startdatei `streamlit_app.py`) und live geprüft: https://xrsql5e6gy8yu8yappfgymc.streamlit.app/

## Architektur

Sechs Sparten, ehrlicher Status, Geplantes sichtbar getrennt. Status
steht in jeder Karte auch im Knotentext, nicht nur in der Farbe: Gold
entscheidet, Grün ist live, Blau ist getestet oder lokal, Violett ist
Methode, Silber gestrichelt ist dokumentiert, Grau gestrichelt ist
geplant, Rot ist Stopp oder blockiert.

| Stand | Wert | Quelle |
|---|---|---|
| 2026-12-12 | 79 Python-Unit-Tests OK, 22 JavaScript-Tests, 5 FastAPI-Tests nur in-process | `status.json` |
| 2026-12-12 | Registry 114 Einträge, 98 dokumentiert, 16 geplant, 0 real ohne Code-Beleg | `status.json` |
| 2026-12-12 | Webador, Vercel und Streamlit live; FastAPI HTTP nicht deployt | `status.json` |
| 2026-12-12 | GitHub-Actions-Workflow blockiert, kein Lauf behauptet | Projektprüfung |

Dreizehn Karten mit Legende, je einer Karte pro Sparte, Dokumentenfluss,
den 13 Prüfrollen, Deploy-Grenzen, Registry und Rückfall:
[docs/KARTENFAMILIE.md](./docs/KARTENFAMILIE.md). Die älteren vier Karten
bleiben in [docs/DIAGRAMME.md](./docs/DIAGRAMME.md), ausführliche
Architektur in [docs/ARCHITEKTUR.md](./docs/ARCHITEKTUR.md).

```mermaid
flowchart LR
  classDef mensch fill:#17130a,stroke:#d4af37,stroke-width:2.5px,color:#f5e9c9
  classDef live fill:#0d1f15,stroke:#2ea043,stroke-width:2px,color:#e6edf3
  classDef getestet fill:#101a26,stroke:#58a6ff,stroke-width:2px,color:#e6edf3
  classDef methode fill:#1a1426,stroke:#bc8cff,stroke-width:1.5px,color:#e6edf3
  classDef dokumentiert fill:#161b22,stroke:#c0c6d0,stroke-width:1.5px,stroke-dasharray:5 3,color:#e6edf3
  classDef geplant fill:#21262d,stroke:#8b949e,stroke-dasharray:3 3,color:#c9d1d9
  classDef blockiert fill:#2a1215,stroke:#f85149,stroke-width:2px,color:#ffdcd7
  classDef ungeprueft fill:#241a08,stroke:#d29922,stroke-dasharray:5 3,color:#f0e0b6
  classDef quelle fill:#14171c,stroke:#e6edf3,stroke-width:1.5px,color:#e6edf3
  MENSCH["Thomas entscheidet<br/>Mensch gibt frei"]:::mensch
  QUELLEN["Quellen<br/>PDF · Drive · Bilder"]:::quelle
  TESTS["Unit-Tests grün<br/>Stand siehe Status-Tabelle"]:::getestet
  subgraph S1["01 · KERN"]
    POLICY["Policy-Engine · getestet<br/>5 Regeln, nur Aktionsnamen"]:::getestet
    REGISTRY["Registry · getestet<br/>114 Einträge, Validator"]:::getestet
    KERN["Hashkette · Cache · Parser · CALM<br/>getestet"]:::getestet
  end
  subgraph S2["02 · DOKUMENTE"]
    DOK["Eingang · Hash · Metadaten · Index<br/>dokumentiert"]:::dokumentiert
  end
  subgraph S3["03 · PRÜFUNG"]
    ROLLEN["13 Prüfrollen<br/>Arbeitsmethode"]:::methode
    BELEG["Primärbeleg<br/>vor Behauptung"]:::methode
  end
  subgraph S4["04 · ARCHIV"]
    ARCHIV["94 Drive-Einträge<br/>73 sortiert"]:::dokumentiert
    BIB["8 Bibliotheken<br/>74 im Modul-Index"]:::dokumentiert
  end
  subgraph S5["05 · OBERFLÄCHE"]
    WEBADOR["Webador · live<br/>manuell gepflegt"]:::live
    VERCEL["Vercel-Plattform · live"]:::live
    STREAMLIT["Streamlit-App · live"]:::live
    FASTAPI["FastAPI HTTP · lokal<br/>in-process getestet, nicht deployt"]:::getestet
  end
  subgraph S6["06 · AUSBAU"]
    GEPLANT["Consensus · Recovery<br/>Cluster · Vector · geplant"]:::geplant
    EXPERIMENT["Go / Rust<br/>Experiment, nicht integriert"]:::geplant
  end
  QUELLEN --> S2
  S2 --> S1
  S1 --> S3
  S3 --> S4
  S4 --> S5
  TESTS --> S1
  MENSCH --> S3
  MENSCH -.->|Freigabe| S5
  S1 -.->|nicht integriert| S6
  style S1 fill:transparent,stroke:#8b949e,stroke-width:1.5px
  style S2 fill:transparent,stroke:#8b949e,stroke-width:1.5px
  style S3 fill:transparent,stroke:#8b949e,stroke-width:1.5px
  style S4 fill:transparent,stroke:#8b949e,stroke-width:1.5px
  style S5 fill:transparent,stroke:#8b949e,stroke-width:1.5px
  style S6 fill:transparent,stroke:#8b949e,stroke-width:1.5px
```

## Regeln

- Primärbeleg vor Behauptung
- Mensch entscheidet, Maschine bereitet vor
- Keine Fallakten, Gesundheitsdaten oder Daten Minderjähriger in diesem Repository
- Keine Passwörter, API-Schlüssel oder Tokens im Code oder in der Dokumentation

Umgebungsvariablen werden lokal gesetzt, zum Beispiel:

```bash
export GOOGLE_API_KEY="<eigener-schluessel>"
```

## Datenschutz

Siehe [PRIVACY.md](./PRIVACY.md).

## Kontakt

Thomas König · 49477 Ibbenbüren
deca.omni.allianz@gmail.com

Bitte keine sensiblen Unterlagen unaufgefordert senden.

## Lizenz

Proprietär. Alle Rechte vorbehalten, soweit einzelne Dateien nichts anderes ausweisen.
