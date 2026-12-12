# Diagramme — b6_sys-komponents

Vier kleine Karten statt einer überladenen. Stand 2026-12-12, lokal
gebaut, nicht gepusht. Die Quellen liegen unter `diagramme/` als
`.mmd`; die Blöcke hier sind zeichenidentisch dazu, per Test geprüft
(`tools/pruefe_diagramme.py`, `tests/unit/test_diagramme.py`).
Keine Testzahl in den Karten: Zahlen regelt die Statusquelle, hier steht
nur „Unit-Tests grün".

Grenze der Prüfung: Lokal ist kein Mermaid-Parser vorhanden (kein
`mmdc`, kein lokales npm-Paket), und nur dafür wurde nichts aus dem Netz
installiert und nichts an einen Online-Editor hochgeladen. Geprüft ist
die Struktur — flowchart-Kopf, balancierte Anführungszeichen, Klammern
und subgraph/end, definierte Kanten-Endpunkte, Pflichtknoten, keine
verbotenen Claims oder Namen. Das ist kein Render-Beweis. SVG/PNG gibt
es deshalb bewusst nicht: ohne lokalen Renderer wäre jedes Bild ein
Nachbau, kein Mermaid-Ergebnis. Erst mit einem echten lokalen Renderer
werden Bilder deterministisch aus diesen Quellen erzeugt.

## 1. Systemkontext und sechs Sparten

```mermaid
flowchart LR
  MENSCH["Mensch entscheidet"]
  QUELLEN["Quellen: PDF, Drive, Bilder"]
  TESTS["Unit-Tests grün"]
  subgraph S1["01 Kern"]
    POLICY["Policy-Engine: 5 Regeln, nur Aktionsnamen"]
    REGISTRY["Registry: 114 Einträge, 98 dokumentiert, 16 geplant, 0 real ohne Code-Beleg"]
    KERN["Hashkette, Cache, Parser, CALM"]
  end
  subgraph S2["02 Dokumente"]
    DOK["Eingang, Hash, Metadaten, Index: dokumentiert"]
  end
  subgraph S3["03 Prüfung"]
    ROLLEN["13 Prüfrollen: Arbeitsmethode"]
    BELEG["Primärbeleg vor Behauptung"]
  end
  subgraph S4["04 Archiv"]
    ARCHIV["94 Drive-Einträge, 73 sortiert"]
    BIB["8 Bibliotheken"]
  end
  subgraph S5["05 Oberfläche"]
    WEBADOR["Webador: live"]
    VERCEL["Vercel-Demo: live"]
    STREAMLIT["Streamlit-App: live"]
    FASTAPI["FastAPI HTTP: in-process getestet, nicht deployt"]
  end
  subgraph S6["06 Ausbau - geplant"]
    GEPLANT["Consensus, Recovery, Cluster, Vector"]
    EXPERIMENT["Go/Rust: Experiment"]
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
```

Lesart: Quellen laufen über Dokumente, Kern und Prüfung ins Archiv und
erst dann auf eine Oberfläche. Der Mensch entscheidet und gibt frei.
Sparte 06 ist geplant beziehungsweise Experiment und nicht in den Kern
integriert. Registry ehrlich: 114 Einträge, davon 98 dokumentiert,
16 geplant und 0 als real ohne Code-Beleg.

## 2. Dokumentenfluss

```mermaid
flowchart TD
  QUELLE["Quelle: Original unverändert"]
  HERKUNFT["Hash und Herkunft festhalten"]
  QUARANTAENE["Quarantäne-Scan: Secrets und sensible Daten prüfen"]
  BESTANDEN{"Scan bestanden?"}
  POLICY["Policy-Engine: 5 Regeln, nur Aktionsnamen, kein Inhaltsscan"]
  ZERLEGEN["Zerlegen: Komponenten und Behauptungen trennen"]
  TESTS["Tests: Unit-Tests grün"]
  GEGEN["Gegenprüfung: Primärbeleg und Prüfrollen"]
  FREIGABE{"Menschliche Freigabe?"}
  OBERFLAECHE["Erst dann Oberfläche"]
  ROT["Rot: Ablehnung, nicht veröffentlichen"]
  QUELLE --> HERKUNFT
  HERKUNFT --> QUARANTAENE
  QUARANTAENE --> BESTANDEN
  BESTANDEN -->|Ja| ZERLEGEN
  BESTANDEN -->|Nein| ROT
  ZERLEGEN --> TESTS
  TESTS --> GEGEN
  GEGEN --> FREIGABE
  POLICY -.->|Aktion bewerten| FREIGABE
  FREIGABE -->|Ja| OBERFLAECHE
  FREIGABE -->|Nein| ROT
```

Lesart: Arbeitsablauf, keine Automatik-Behauptung. Original bleibt
unverändert, Hash und Herkunft werden festgehalten, der
Quarantäne-Scan prüft auf Secrets und sensible Daten. Die
Policy-Engine bewertet nur Aktionsnamen und scannt keine Inhalte; die
Einstufung bleibt Sache des Menschen. Rot ist ein echter Ausgang:
Ablehnung heißt nicht veröffentlichen. Auf eine Oberfläche kommt nur,
was Tests, Gegenprüfung und menschliche Freigabe bestanden hat.

## 3. Deploy-Karte

```mermaid
flowchart LR
  MENSCH["Mensch entscheidet"]
  LOKAL["Lokales Paket: nicht gepusht"]
  GITHUB["GitHub: Codequelle"]
  VERCEL["Vercel-Demo: live"]
  WEBADOR["Webador: live, manuell gepflegt"]
  STREAMLIT["Streamlit-App: live"]
  FASTAPI["FastAPI HTTP: in-process getestet, nicht deployt"]
  COREEXP["Core-Experiment: lokal repariert, nicht gepusht"]
  subgraph RENDER["Render: Ist-Zustand"]
    ALT["alter Backend-Service (live, Quelle)"]
    EXP["6 Experiment-Services: 4 Free fehlgeschlagen, 2 suspendiert"]
  end
  LOKAL -.->|erst nach Freigabe| GITHUB
  GITHUB --> VERCEL
  MENSCH -->|manuell| WEBADOR
  MENSCH -.->|Freigabe| LOKAL
  GITHUB --> STREAMLIT
  LOKAL --> FASTAPI
  COREEXP -.->|nicht gepusht| RENDER
```

Lesart: GitHub ist die Codequelle, die Vercel-Demo ist live, Webador
ist live und wird manuell gepflegt, also nicht automatisch aus dem
Repository gespeist. Die Streamlit-App ist live in Streamlit
Community Cloud (https://xrsql5e6gy8yu8yappfgymc.streamlit.app/); FastAPI HTTP ist nur
in-process getestet und nicht deployt. Render ist
der Ist-Zustand, kein Zielbild: ein alter Backend-Service läuft, von
den Experiment-Services sind vier Free-Deploys fehlgeschlagen und zwei
suspendiert. Core-Experiment und lokales Paket sind nicht gepusht;
gestrichelte Kanten sind ausstehende Entscheidungen, keine Flüsse.

## 4. Prüfablauf

```mermaid
flowchart TD
  FRAGE["Fragestellung und Quelle"]
  BELEG{"Primärbeleg vorhanden?"}
  subgraph STANDARD["Standardrollen"]
    STEELMAN["Steelman: stärkstes Gegenargument"]
    PREMORTEM["Pre-Mortem: Verwerfungsgründe vorab"]
    FALSIFIKATOR["Falsifikator: Beleg von Behauptung trennen"]
    FRISTEN["Fristen-Wächter: Fristen und Zustellung prüfen"]
  end
  UEBRIGE["Übrige der 13 Prüfrollen: nach Bedarf"]
  ENTSCHEIDUNG["Menschliche Entscheidung"]
  ERGEBNIS["Ergebnis: belegt, dokumentiert oder geplant"]
  ROT["Rot: keine Behauptung ohne Primärbeleg"]
  FRAGE --> BELEG
  BELEG -->|Ja| STEELMAN
  BELEG -->|Nein| ROT
  STEELMAN --> PREMORTEM
  PREMORTEM --> FALSIFIKATOR
  FALSIFIKATOR --> FRISTEN
  FRISTEN --> ENTSCHEIDUNG
  UEBRIGE -.->|nach Bedarf| STANDARD
  ENTSCHEIDUNG --> ERGEBNIS
```

Lesart: Vier Standardrollen bei jeder Prüfung — Steelman, Pre-Mortem,
Falsifikator, Fristen-Wächter. Die übrigen der 13 Prüfrollen kommen
nach Bedarf dazu. Ohne Primärbeleg endet der Ablauf in Rot, nicht in
einer Behauptung. Am Ende entscheidet der Mensch, und das Ergebnis
wird als belegt, dokumentiert oder geplant ausgewiesen.
