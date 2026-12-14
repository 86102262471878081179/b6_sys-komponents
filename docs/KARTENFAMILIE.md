# Kartenfamilie — b6_sys-komponents

Dreizehn Mermaid-Karten statt einer überladenen: Legende, Übersicht, je
eine Karte pro Sparte und dazu Fluss, Prüfrollen, Deploy, Registry und
Freigabe. Black-Metallic, aber lesbar: dunkle Knoten mit hellem Text und
Status-Rahmen, Status immer auch im Knotentext. Die älteren vier Karten
in [`DIAGRAMME.md`](./DIAGRAMME.md) bleiben unverändert bestehen; diese
Familie liegt additiv unter `diagramme/elite/`.

## Status zuerst (Tabelle vor Bild)

Datierter Stand, keine Echtzeit. Was hier nicht mit Quelle und Datum
steht, steht auch in keiner Karte.

| Größe | Wert | Quelle | Datum |
|---|---|---|---|
| Python-Unit-Tests | 79, alle OK | `status.json`, README | 2026-12-12 |
| FastAPI-HTTP-Tests | 5, nur in-process, nicht deployt | `status.json` | 2026-12-12 |
| Registry | 114 Einträge (91 Entitäten, 23 Notebook-Einträge; 98 dokumentiert, 16 geplant, 0 real ohne Code-Beleg) | `status.json`, `registry/REGISTRY_AUDIT.md` | 2026-12-12 |
| Policy-Engine | 5 Regeln, nur Aktionsnamen, kein Inhalts-Scan | `status.json`, README | 2026-12-12 |
| Prüfrollen | 13, Arbeitsmethode | `status.json` | 2026-12-12 |
| Archiv | 94 Drive-Einträge, 73 sortiert, 8 Bibliotheken, 74 im Modul-Index | `status.json` | 2026-12-12 |
| Dokumentation | 91 und 274 Seiten | `status.json` | 2026-12-12 |
| Webador | live, manuell gepflegt | `status.json` | 2026-12-12 |
| Vercel-Plattform | live | `status.json` | 2026-12-12 |
| Streamlit-App | live, Branch `main`, `streamlit_app.py` | `status.json` | 2026-12-12 |
| FastAPI HTTP | lokal in-process getestet, nicht deployt | `status.json` | 2026-12-12 |
| Consensus, Recovery, Cluster, Vector | geplant | `status.json` | 2026-12-12 |
| Go / Rust | Experiment, nicht integriert | `status.json` | 2026-12-12 |
| Render | Ist-Zustand: alter Backend-Service live; 6 Experiment-Services, 4 Free fehlgeschlagen, 2 suspendiert | Projektprüfung, nur lesend | 2026-12-12 |
| GitHub-Actions-Workflow | blockiert (fehlendes Workflow-Recht), kein Lauf | Projektprüfung | 2026-12-12 |
| Mermaid-Render dieser Familie | ungeprüft, lokal kein Renderer vorhanden | lokale Prüfung | 2026-12-13 |

Live-Flächen: [Webador](https://www.koenigkoeniglegaltechnologieblacksixstrategiedecaomni-co.com/) ·
[Vercel](https://black-six-matrix.vercel.app/) ·
[Streamlit](https://xrsql5e6gy8yu8yappfgymc.streamlit.app/) ·
[GitHub](https://github.com/86102262471878081179/b6_sys-komponents)

## Design-Regeln

- Kein erzwungenes Mermaid-Theme per `init`-Direktive: GitHub rendert in
  hell und dunkel, ein fest verdrahtetes dunkles Theme würde eine der
  beiden Ansichten brechen. Stattdessen trägt jeder Knoten per
  `classDef` seine eigene dunkle Füllung, hellen Text und einen
  Status-Rahmen; Kanten und Hintergrund bleiben GitHub-Standard und
  wechseln korrekt mit der Ansicht.
- Neun Klassen, in jeder Karte identisch: `mensch` (Gold), `live`
  (Grün), `getestet` (Blau), `methode` (Violett), `dokumentiert`
  (Silber, gestrichelt), `geplant` (Grau, gestrichelt), `blockiert`
  (Rot), `ungeprueft` (Bernstein, gestrichelt), dazu `quelle` als
  neutrale Eingangsform.
- Keine Testzahl, keine URL und keine E-Mail in den Karten: Zahlen
  regelt die Status-Tabelle oben, sonst driften Kopien auseinander.
- Gestrichelte Kanten sind Entscheidungen, Grenzen oder
  Nicht-Verbindungen, keine Flüsse.
- Struktur-Check: `tools/pruefe_kartenfamilie.py` (IDs eindeutig,
  Kantenziele und Klassen definiert, Blöcke hier zeichenidentisch zu
  den `.mmd`-Dateien). Das ist kein Mermaid-Parser und kein
  Render-Beweis; SVG/PNG gibt es bewusst nicht, ohne lokalen Renderer
  wäre jedes Bild ein Nachbau.

## 00 · Legende: Status ist eine Form, keine Dekoration

Quelle: [`diagramme/elite/00_legende_status.mmd`](./diagramme/elite/00_legende_status.mmd)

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
  QUELLE["QUELLE<br/>Original, Eingang, Gegenstand"]:::quelle
  MENSCH["MENSCH<br/>entscheidet und gibt frei"]:::mensch
  LIVE["LIVE<br/>öffentlich erreichbar, geprüft"]:::live
  GETESTET["GETESTET / LOKAL<br/>Code plus Tests, nicht deployt"]:::getestet
  METHODE["METHODE<br/>Arbeitsweise, keine Automatik"]:::methode
  DOK["DOKUMENTIERT<br/>beschrieben, kein Laufzeitanspruch"]:::dokumentiert
  GEPLANT["GEPLANT / EXPERIMENT<br/>nicht integriert"]:::geplant
  BLOCKIERT["BLOCKIERT / ROT<br/>Stopp ist ein echtes Ergebnis"]:::blockiert
  UNGEPRUEFT["UNGEPRÜFT<br/>offen benannt, nicht geraten"]:::ungeprueft
  QUELLE --> MENSCH
  MENSCH --> LIVE
  GETESTET --> METHODE
  DOK -.-> GEPLANT
  BLOCKIERT -.-> UNGEPRUEFT
```

Lesart: Jede Karte dieser Familie benutzt dieselben neun Klassen. Der Status steht zusätzlich immer im Knotentext, damit keine Information allein an der Farbe hängt. Gold entscheidet, Grün ist live, Blau ist getestet oder lokal, Violett ist Methode, Silber gestrichelt ist dokumentiert, Grau gestrichelt ist geplant, Rot ist Stopp oder blockiert, Bernstein gestrichelt ist ungeprüft.

## 00 · Sektor Wald · Portal des Wahnsinns

Stand 14.12.2026. Die neue Kopfkarte der Familie: Mr. Black King mit Blacky links und Cybrrø rechts, darunter die Liga Deca Crew und die Plattformen. Das Portalbild liegt als assets/sektor-wald-portal.jpg im Repo und ist Kopfbild der Streamlit-App.

```mermaid
flowchart TB
    classDef mensch fill:#17130a,stroke:#d4af37,stroke-width:2.5px,color:#f5e9c9
    classDef live fill:#0d1f15,stroke:#2ea043,stroke-width:2px,color:#e6edf3
    classDef getestet fill:#101a26,stroke:#58a6ff,stroke-width:1.5px,color:#e6edf3
    classDef methode fill:#1a1426,stroke:#bc8cff,stroke-width:1.5px,color:#e6edf3
    classDef dokumentiert fill:#161b22,stroke:#c0c6d0,stroke-width:1.5px,stroke-dasharray:5 3,color:#e6edf3
    classDef geplant fill:#21262d,stroke:#8b949e,stroke-width:1.5px,color:#e6edf3
    classDef blockiert fill:#2a1215,stroke:#f85149,stroke-width:2px,color:#ffdcd7
    classDef ungeprueft fill:#241a08,stroke:#d29922,stroke-width:1.5px,stroke-dasharray:5 3,color:#f0e0b6
    classDef quelle fill:#14171c,stroke:#6e7681,stroke-width:1.5px,color:#e6edf3

    subgraph PORTAL["SEKTOR WALD · PORTAL DES WAHNSINNS"]
        direction LR
        BLACKY["Blacky"]:::mensch
        KING["Mr. Black King"]:::mensch
        CYBRRO["Cybrrø"]:::mensch
        BLACKY --- KING --- CYBRRO
    end

    subgraph CREW["LIGA DECA CREW"]
        GREMMEL["Gremmel Sentinel"]:::methode
        TERRA["Terra"]:::methode
        ODIN["Odin Ultra Root"]:::methode
        FOUCAULT["Foucault"]:::methode
        ADVOCATUS["Advocatus Diaboli"]:::methode
        KORTEX["Kortex"]:::methode
        INFERNO["Inferno"]:::methode
        PLUESCH["Plüschdiaboli"]:::methode
        COWBOY["Cowboy"]:::methode
        MICHI["Michi"]:::methode
    end

    subgraph PLATTFORMEN["PLATTFORMEN"]
        direction LR
        GITHUB["GitHub"]:::live
        RENDER["Render"]:::live
        STREAMLIT["Streamlit<br/>Kopfbild Sektor Wald Portal"]:::live
        VERCEL["Vercel"]:::live
        WEBADOR["Webador"]:::live
        DASHBOARDS["Dashboards"]:::live
        DRIFT["Drift-Wächter"]:::getestet
    end

    subgraph ZAHLEN["STAND 14.12.2026"]
        direction LR
        ARCHIV["Archiv<br/>38 · 33 geklärt · 5 offen"]:::dokumentiert
        TEIL1["Teil 1<br/>A164 · B108 · C213+18 · D21"]:::dokumentiert
        NORMEN["Normenregister<br/>253"]:::dokumentiert
        REGISTRY["Registry<br/>114"]:::dokumentiert
        TESTS["Tests<br/>79 und 22"]:::getestet
    end

    PORTAL --> CREW
    CREW --> PLATTFORMEN
    PLATTFORMEN --> ZAHLEN

    style PORTAL fill:transparent,stroke:#d4af37,stroke-width:1.5px
    style CREW fill:transparent,stroke:#8b949e,stroke-width:1.5px
    style PLATTFORMEN fill:transparent,stroke:#8b949e,stroke-width:1.5px
    style ZAHLEN fill:transparent,stroke:#8b949e,stroke-width:1.5px
```

Lesart: Blacky steht links, Cybrrø rechts von Mr. Black King. Darunter trägt die Liga Deca Crew die Plattformen GitHub, Render, Streamlit, Vercel, Webador, Dashboards und den Drift-Wächter; die Zahlenleiste hält Archiv, Teil 1, Normenregister, Registry und Tests fest.

## 01 · Übersicht: sechs Sparten, ein Fluss

Quelle: [`diagramme/elite/01_uebersicht_sechs_sparten.mmd`](./diagramme/elite/01_uebersicht_sechs_sparten.mmd)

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

Lesart: Quellen laufen über Dokumente, Kern und Prüfung ins Archiv und erst nach Freigabe auf eine Oberfläche. Sparte 06 hängt bewusst nur gestrichelt am Kern: geplant beziehungsweise Experiment, nicht integriert.

## 02 · Sparte 01 Kern: der getestete Teil

Quelle: [`diagramme/elite/02_sparte_01_kern.mmd`](./diagramme/elite/02_sparte_01_kern.mmd)

```mermaid
flowchart TD
  classDef mensch fill:#17130a,stroke:#d4af37,stroke-width:2.5px,color:#f5e9c9
  classDef live fill:#0d1f15,stroke:#2ea043,stroke-width:2px,color:#e6edf3
  classDef getestet fill:#101a26,stroke:#58a6ff,stroke-width:2px,color:#e6edf3
  classDef methode fill:#1a1426,stroke:#bc8cff,stroke-width:1.5px,color:#e6edf3
  classDef dokumentiert fill:#161b22,stroke:#c0c6d0,stroke-width:1.5px,stroke-dasharray:5 3,color:#e6edf3
  classDef geplant fill:#21262d,stroke:#8b949e,stroke-dasharray:3 3,color:#c9d1d9
  classDef blockiert fill:#2a1215,stroke:#f85149,stroke-width:2px,color:#ffdcd7
  classDef ungeprueft fill:#241a08,stroke:#d29922,stroke-dasharray:5 3,color:#f0e0b6
  classDef quelle fill:#14171c,stroke:#e6edf3,stroke-width:1.5px,color:#e6edf3
  STATUS["status.json<br/>eine Statusquelle für Zahlen und Links"]:::getestet
  subgraph ENGINE["POLICY-ENGINE · GETESTET"]
    LOADER["Strikter JSON-Loader<br/>exakte Aktionsnamen"]:::getestet
    VORRANG["Vorrang<br/>deny vor review vor allow"]:::getestet
    UNBEKANNT["Unbekannte Aktion<br/>geht in review"]:::getestet
    REGELN["5 Regeln<br/>deny · review · allow"]:::getestet
  end
  subgraph BESTAND["BESTAND · GETESTET"]
    REGISTRY["Registry<br/>114 Einträge · Validator"]:::getestet
    KETTE["Hashkette<br/>nachvollziehbar, kein Wahrheitsbeweis"]:::getestet
    WERKZEUGE["Cache · Parser · CALM"]:::getestet
    CLI["CLI<br/>real, Teile als Stub"]:::getestet
  end
  GRENZE["Grenze<br/>Engine bewertet nur Aktionsnamen<br/>kein Inhalts-Scan"]:::blockiert
  MENSCH["Einstufung bleibt<br/>Sache des Menschen"]:::mensch
  TESTS["Unit-Tests grün"]:::getestet
  LOADER --> VORRANG
  VORRANG --> REGELN
  UNBEKANNT --> VORRANG
  REGISTRY --> STATUS
  KETTE --> WERKZEUGE
  TESTS --> ENGINE
  TESTS --> BESTAND
  ENGINE -.-> GRENZE
  GRENZE --> MENSCH
  CLI -.-> ENGINE
  style ENGINE fill:transparent,stroke:#8b949e,stroke-width:1.5px
  style BESTAND fill:transparent,stroke:#8b949e,stroke-width:1.5px
```

Lesart: Die Policy-Engine bewertet nur Aktionsnamen und scannt keine Inhalte; diese Grenze ist ein eigener roter Knoten, keine Fußnote. Unbekannte Aktionen gehen in review, die Einstufung bleibt Sache des Menschen.

## 03 · Sparte 02 Dokumente: dokumentiert, nicht behauptet

Quelle: [`diagramme/elite/03_sparte_02_dokumente.mmd`](./diagramme/elite/03_sparte_02_dokumente.mmd)

```mermaid
flowchart TD
  classDef mensch fill:#17130a,stroke:#d4af37,stroke-width:2.5px,color:#f5e9c9
  classDef live fill:#0d1f15,stroke:#2ea043,stroke-width:2px,color:#e6edf3
  classDef getestet fill:#101a26,stroke:#58a6ff,stroke-width:2px,color:#e6edf3
  classDef methode fill:#1a1426,stroke:#bc8cff,stroke-width:1.5px,color:#e6edf3
  classDef dokumentiert fill:#161b22,stroke:#c0c6d0,stroke-width:1.5px,stroke-dasharray:5 3,color:#e6edf3
  classDef geplant fill:#21262d,stroke:#8b949e,stroke-dasharray:3 3,color:#c9d1d9
  classDef blockiert fill:#2a1215,stroke:#f85149,stroke-width:2px,color:#ffdcd7
  classDef ungeprueft fill:#241a08,stroke:#d29922,stroke-dasharray:5 3,color:#f0e0b6
  classDef quelle fill:#14171c,stroke:#e6edf3,stroke-width:1.5px,color:#e6edf3
  QUELLE["Quelle<br/>PDF · Drive · Bilder"]:::quelle
  ORIGINAL["Original<br/>unverändert lassen"]:::methode
  HERKUNFT["Hash und Herkunft<br/>festhalten"]:::methode
  subgraph DOKU["DOKUMENTIERT, NICHT ALS LAUFZEIT BEHAUPTET"]
    EINGANG["Eingang / Ingest"]:::dokumentiert
    META["Metadaten"]:::dokumentiert
    INDEX["Index"]:::dokumentiert
    TRANSPORT["Rules · Transport · API · Deploy<br/>dokumentiert"]:::dokumentiert
  end
  UMFANG["Dokumentation<br/>91 und 274 Seiten"]:::dokumentiert
  SCAN["Quarantäne-Scan<br/>sensible Inhalte prüfen"]:::methode
  ROT["Rot<br/>nicht veröffentlichen"]:::blockiert
  QUELLE --> ORIGINAL
  ORIGINAL --> HERKUNFT
  HERKUNFT --> SCAN
  SCAN --> EINGANG
  EINGANG --> META
  META --> INDEX
  UMFANG -.-> DOKU
  SCAN -.->|Treffer| ROT
  INDEX -.-> TRANSPORT
  style DOKU fill:transparent,stroke:#8b949e,stroke-width:1.5px
```

Lesart: Eingang, Metadaten und Index sind dokumentiert und werden gestrichelt gezeigt, nicht als laufende Automatik. Das Original bleibt unverändert, Hash und Herkunft werden festgehalten.

## 04 · Sparte 03 Prüfung: vier Standardrollen, ein roter Ausgang

Quelle: [`diagramme/elite/04_sparte_03_pruefung.mmd`](./diagramme/elite/04_sparte_03_pruefung.mmd)

```mermaid
flowchart TD
  classDef mensch fill:#17130a,stroke:#d4af37,stroke-width:2.5px,color:#f5e9c9
  classDef live fill:#0d1f15,stroke:#2ea043,stroke-width:2px,color:#e6edf3
  classDef getestet fill:#101a26,stroke:#58a6ff,stroke-width:2px,color:#e6edf3
  classDef methode fill:#1a1426,stroke:#bc8cff,stroke-width:1.5px,color:#e6edf3
  classDef dokumentiert fill:#161b22,stroke:#c0c6d0,stroke-width:1.5px,stroke-dasharray:5 3,color:#e6edf3
  classDef geplant fill:#21262d,stroke:#8b949e,stroke-dasharray:3 3,color:#c9d1d9
  classDef blockiert fill:#2a1215,stroke:#f85149,stroke-width:2px,color:#ffdcd7
  classDef ungeprueft fill:#241a08,stroke:#d29922,stroke-dasharray:5 3,color:#f0e0b6
  classDef quelle fill:#14171c,stroke:#e6edf3,stroke-width:1.5px,color:#e6edf3
  FRAGE["Fragestellung<br/>und Quelle"]:::quelle
  BELEG{"Primärbeleg<br/>vorhanden?"}:::methode
  subgraph STANDARD["VIER STANDARDROLLEN"]
    STEELMAN["Steelman<br/>stärkstes Gegenargument"]:::methode
    PREMORTEM["Pre-Mortem<br/>Verwerfungsgründe vorab"]:::methode
    FALSIFIKATOR["Falsifikator<br/>Beleg von Behauptung trennen"]:::methode
    FRISTEN["Fristen-Wächter<br/>Fristen und Zustellung"]:::methode
  end
  UEBRIGE["Übrige der 13 Prüfrollen<br/>nach Bedarf"]:::methode
  POLICY["Policy-Engine<br/>nur Aktionsnamen"]:::getestet
  ENTSCHEIDUNG["Menschliche<br/>Entscheidung"]:::mensch
  ERGEBNIS["Ergebnis<br/>belegt · dokumentiert · geplant"]:::methode
  ROT["Rot<br/>keine Behauptung ohne Primärbeleg"]:::blockiert
  FRAGE --> BELEG
  BELEG -->|Ja| STEELMAN
  BELEG -->|Nein| ROT
  STEELMAN --> PREMORTEM
  PREMORTEM --> FALSIFIKATOR
  FALSIFIKATOR --> FRISTEN
  FRISTEN --> ENTSCHEIDUNG
  UEBRIGE -.->|nach Bedarf| STANDARD
  POLICY -.->|Aktion bewerten| ENTSCHEIDUNG
  ENTSCHEIDUNG --> ERGEBNIS
  style STANDARD fill:transparent,stroke:#8b949e,stroke-width:1.5px
```

Lesart: Ohne Primärbeleg endet der Ablauf in Rot, nicht in einer Behauptung. Die übrigen Prüfrollen kommen nach Bedarf dazu, am Ende entscheidet der Mensch.

## 05 · Sparte 04 Archiv: Bestand mit Audit

Quelle: [`diagramme/elite/05_sparte_04_archiv.mmd`](./diagramme/elite/05_sparte_04_archiv.mmd)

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
  EINGANG["Geprüfter Eingang<br/>erst nach Prüfung"]:::methode
  subgraph BESTAND["BESTAND · STAND SIEHE STATUS-TABELLE"]
    DRIVE["94 Drive-Einträge<br/>klassifiziert"]:::dokumentiert
    SORTIERT["73 Dateien<br/>sortiert"]:::dokumentiert
    BIB["8 Bibliotheken"]:::dokumentiert
    INDEX["74 Einträge<br/>im Modul-Index"]:::dokumentiert
  end
  REGISTRY["Registry · getestet<br/>114 Einträge"]:::getestet
  AUDIT["Registry-Audit<br/>98 dokumentiert · 16 geplant"]:::getestet
  NULL["0 als real<br/>ohne Code-Beleg"]:::blockiert
  AUSGABE["Nur Freigegebenes<br/>auf Oberflächen"]:::mensch
  EINGANG --> DRIVE
  DRIVE --> SORTIERT
  SORTIERT --> BIB
  BIB --> INDEX
  INDEX --> REGISTRY
  REGISTRY --> AUDIT
  AUDIT -.-> NULL
  REGISTRY -.->|Freigabe| AUSGABE
  style BESTAND fill:transparent,stroke:#8b949e,stroke-width:1.5px
```

Lesart: 94 klassifizierte Drive-Einträge, 73 sortierte Dateien, 8 Bibliotheken, 74 Einträge im Modul-Index. Die Registry weist 0 Einträge als real ohne Code-Beleg aus.

## 06 · Sparte 05 Oberfläche: live und lokal getrennt

Quelle: [`diagramme/elite/06_sparte_05_oberflaeche.mmd`](./diagramme/elite/06_sparte_05_oberflaeche.mmd)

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
  GITHUB["GitHub<br/>Codequelle, Branch main"]:::live
  subgraph LIVE["LIVE"]
    WEBADOR["Webador · live<br/>manuell gepflegt"]:::live
    VERCEL["Vercel-Plattform · live<br/>aus dem Hauptrepo"]:::live
    STREAMLIT["Streamlit-App · live<br/>main · streamlit_app.py"]:::live
  end
  subgraph LOKAL["LOKAL / NICHT DEPLOYT"]
    FASTAPI["FastAPI HTTP<br/>in-process getestet"]:::getestet
    APIKERN["API-Kern<br/>getestet"]:::getestet
  end
  DOKU["README und Kartenfamilie<br/>Tabelle vor Bild"]:::dokumentiert
  MENSCH["Mensch<br/>pflegt und gibt frei"]:::mensch
  GITHUB --> VERCEL
  GITHUB --> STREAMLIT
  GITHUB --> DOKU
  MENSCH -->|manuell| WEBADOR
  MENSCH -.->|Freigabe| GITHUB
  APIKERN --> FASTAPI
  FASTAPI -.->|nicht deployt| LIVE
  style LIVE fill:transparent,stroke:#8b949e,stroke-width:1.5px
  style LOKAL fill:transparent,stroke:#8b949e,stroke-width:1.5px
```

Lesart: Webador, Vercel und Streamlit sind live; Webador wird manuell gepflegt und nicht automatisch aus dem Repository gespeist. FastAPI HTTP ist nur in-process getestet und nicht deployt.

## 07 · Sparte 06 Ausbau: geplant bleibt geplant

Quelle: [`diagramme/elite/07_sparte_06_ausbau.mmd`](./diagramme/elite/07_sparte_06_ausbau.mmd)

```mermaid
flowchart TD
  classDef mensch fill:#17130a,stroke:#d4af37,stroke-width:2.5px,color:#f5e9c9
  classDef live fill:#0d1f15,stroke:#2ea043,stroke-width:2px,color:#e6edf3
  classDef getestet fill:#101a26,stroke:#58a6ff,stroke-width:2px,color:#e6edf3
  classDef methode fill:#1a1426,stroke:#bc8cff,stroke-width:1.5px,color:#e6edf3
  classDef dokumentiert fill:#161b22,stroke:#c0c6d0,stroke-width:1.5px,stroke-dasharray:5 3,color:#e6edf3
  classDef geplant fill:#21262d,stroke:#8b949e,stroke-dasharray:3 3,color:#c9d1d9
  classDef blockiert fill:#2a1215,stroke:#f85149,stroke-width:2px,color:#ffdcd7
  classDef ungeprueft fill:#241a08,stroke:#d29922,stroke-dasharray:5 3,color:#f0e0b6
  classDef quelle fill:#14171c,stroke:#e6edf3,stroke-width:1.5px,color:#e6edf3
  KERN["Getesteter Kern<br/>Policy-Engine · Registry"]:::getestet
  subgraph GEPLANT["GEPLANT"]
    CONSENSUS["Consensus"]:::geplant
    RECOVERY["Recovery"]:::geplant
    CLUSTER["Cluster"]:::geplant
    VECTOR["Vector"]:::geplant
  end
  subgraph EXPERIMENT["EXPERIMENT, NICHT INTEGRIERT"]
    GO["Go"]:::geplant
    RUST["Rust"]:::geplant
  end
  REGEL["Aufnahme-Regel<br/>erst Code, dann Tests, dann Status"]:::methode
  ROT["Kein Laufzeitanspruch<br/>ohne Nachweis"]:::blockiert
  KERN -.->|nicht integriert| GEPLANT
  KERN -.->|nicht integriert| EXPERIMENT
  GEPLANT -.-> REGEL
  EXPERIMENT -.-> REGEL
  REGEL --> ROT
  style GEPLANT fill:transparent,stroke:#8b949e,stroke-width:1.5px
  style EXPERIMENT fill:transparent,stroke:#8b949e,stroke-width:1.5px
```

Lesart: Consensus, Recovery, Cluster und Vector sind geplant, Go und Rust sind Experiment. Aufnahme in den Kern nur in dieser Reihenfolge: erst Code, dann Tests, dann Status.

## 08 · Dokumentenfluss: vom Original zur Freigabe

Quelle: [`diagramme/elite/08_dokumentenfluss.mmd`](./diagramme/elite/08_dokumentenfluss.mmd)

```mermaid
flowchart TD
  classDef mensch fill:#17130a,stroke:#d4af37,stroke-width:2.5px,color:#f5e9c9
  classDef live fill:#0d1f15,stroke:#2ea043,stroke-width:2px,color:#e6edf3
  classDef getestet fill:#101a26,stroke:#58a6ff,stroke-width:2px,color:#e6edf3
  classDef methode fill:#1a1426,stroke:#bc8cff,stroke-width:1.5px,color:#e6edf3
  classDef dokumentiert fill:#161b22,stroke:#c0c6d0,stroke-width:1.5px,stroke-dasharray:5 3,color:#e6edf3
  classDef geplant fill:#21262d,stroke:#8b949e,stroke-dasharray:3 3,color:#c9d1d9
  classDef blockiert fill:#2a1215,stroke:#f85149,stroke-width:2px,color:#ffdcd7
  classDef ungeprueft fill:#241a08,stroke:#d29922,stroke-dasharray:5 3,color:#f0e0b6
  classDef quelle fill:#14171c,stroke:#e6edf3,stroke-width:1.5px,color:#e6edf3
  QUELLE["Quelle<br/>Original unverändert"]:::quelle
  HERKUNFT["Hash und Herkunft<br/>festhalten"]:::methode
  SCAN["Quarantäne-Scan<br/>sensible Inhalte prüfen"]:::methode
  BESTANDEN{"Scan<br/>bestanden?"}:::methode
  ZERLEGEN["Zerlegen<br/>Komponenten und Behauptungen trennen"]:::methode
  TESTS["Unit-Tests grün"]:::getestet
  GEGEN["Gegenprüfung<br/>Primärbeleg und Prüfrollen"]:::methode
  POLICY["Policy-Engine · 5 Regeln<br/>nur Aktionsnamen, kein Inhalts-Scan"]:::getestet
  FREIGABE{"Menschliche<br/>Freigabe?"}:::mensch
  OBERFLAECHE["Erst dann<br/>Oberfläche"]:::live
  ROT["Rot · Ablehnung<br/>nicht veröffentlichen"]:::blockiert
  QUELLE --> HERKUNFT
  HERKUNFT --> SCAN
  SCAN --> BESTANDEN
  BESTANDEN -->|Ja| ZERLEGEN
  BESTANDEN -->|Nein| ROT
  ZERLEGEN --> TESTS
  TESTS --> GEGEN
  GEGEN --> FREIGABE
  POLICY -.->|Aktion bewerten| FREIGABE
  FREIGABE -->|Ja| OBERFLAECHE
  FREIGABE -->|Nein| ROT
```

Lesart: Arbeitsablauf, keine Automatik-Behauptung. Zwei echte rote Ausgänge: Scan-Treffer und fehlende Freigabe. Auf eine Oberfläche kommt nur, was Tests, Gegenprüfung und menschliche Freigabe bestanden hat.

## 09 · Die 13 Prüfrollen

Quelle: [`diagramme/elite/09_dreizehn_pruefrollen.mmd`](./diagramme/elite/09_dreizehn_pruefrollen.mmd)

```mermaid
flowchart TD
  classDef mensch fill:#17130a,stroke:#d4af37,stroke-width:2.5px,color:#f5e9c9
  classDef live fill:#0d1f15,stroke:#2ea043,stroke-width:2px,color:#e6edf3
  classDef getestet fill:#101a26,stroke:#58a6ff,stroke-width:2px,color:#e6edf3
  classDef methode fill:#1a1426,stroke:#bc8cff,stroke-width:1.5px,color:#e6edf3
  classDef dokumentiert fill:#161b22,stroke:#c0c6d0,stroke-width:1.5px,stroke-dasharray:5 3,color:#e6edf3
  classDef geplant fill:#21262d,stroke:#8b949e,stroke-dasharray:3 3,color:#c9d1d9
  classDef blockiert fill:#2a1215,stroke:#f85149,stroke-width:2px,color:#ffdcd7
  classDef ungeprueft fill:#241a08,stroke:#d29922,stroke-dasharray:5 3,color:#f0e0b6
  classDef quelle fill:#14171c,stroke:#e6edf3,stroke-width:1.5px,color:#e6edf3
  ZIEL["Ein Gegenstand<br/>13 Prüfperspektiven"]:::quelle
  subgraph A["ANGRIFF UND SCHUTZ"]
    R01["01 Advocatus Diaboli<br/>Angriffsfläche offenlegen"]:::methode
    R02["02 Advocatus Dei<br/>Schutzanspruch verankern"]:::methode
    R03["03 Steelman<br/>stärkstes Gegenargument"]:::methode
    R04["04 Pre-Mortem<br/>Verwerfungsgründe vorab"]:::methode
    R05["05 Chaos Monkey<br/>Stresstest der Abläufe"]:::methode
  end
  subgraph B["SYSTEM UND MACHT"]
    R06["06 Franz Kafka<br/>Labyrinthe und Schleifen"]:::methode
    R07["07 Niklas Luhmann<br/>Systemcodes trennen"]:::methode
    R08["08 Michel Foucault<br/>Machtasymmetrien"]:::methode
    R09["09 Sigmund Freud / Polyvagal<br/>Affektlagen"]:::methode
    R10["10 Family-Systemik<br/>Verhältnismäßigkeit"]:::methode
  end
  subgraph C["IDENTITÄT, BELEG, FRIST"]
    R11["11 Twins / Identität<br/>Namen, Zeichen, Zeitstempel"]:::methode
    R12["12 Karl Popper<br/>Falsifikator"]:::methode
    R13["13 Fristen-Wächter<br/>Fristen und Zustellung"]:::methode
  end
  MENSCH["Mensch entscheidet<br/>Methode ersetzt kein Urteil"]:::mensch
  ZIEL --> A
  ZIEL --> B
  ZIEL --> C
  A --> MENSCH
  B --> MENSCH
  C --> MENSCH
  style A fill:transparent,stroke:#8b949e,stroke-width:1.5px
  style B fill:transparent,stroke:#8b949e,stroke-width:1.5px
  style C fill:transparent,stroke:#8b949e,stroke-width:1.5px
```

Lesart: Dreizehn Perspektiven auf denselben Gegenstand, in drei Gruppen: Angriff und Schutz, System und Macht, Identität, Beleg und Frist. Methode, keine Automatik; das Urteil bleibt menschlich.

## 10 · Deploy und Grenzen: was ein Push wirklich auslöst

Quelle: [`diagramme/elite/10_deploy_und_grenzen.mmd`](./diagramme/elite/10_deploy_und_grenzen.mmd)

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
  LOKAL["Lokales Paket<br/>erst testen, dann Freigabe"]:::getestet
  GITHUB["GitHub Hauptrepo<br/>b6_sys-komponents · main"]:::live
  VERCEL["Vercel-Plattform · live<br/>Push kann neu deployen"]:::live
  STREAMLIT["Streamlit-App · live<br/>Push kann neu deployen"]:::live
  WEBADOR["Webador · live<br/>manuell, kein Auto-Deploy"]:::live
  FASTAPI["FastAPI HTTP · lokal<br/>in-process, nicht deployt"]:::getestet
  COREEXP["Core-Experiment<br/>lokal repariert, nicht gepusht"]:::geplant
  subgraph RENDER["RENDER · IST-ZUSTAND, WIRD HIER NICHT ANGEFASST"]
    ALT["Alter Backend-Service<br/>live, Quelle"]:::live
    EXP["6 Experiment-Services<br/>4 Free fehlgeschlagen · 2 suspendiert"]:::blockiert
  end
  MENSCH["Mensch<br/>gibt frei"]:::mensch
  MENSCH -.->|Freigabe| LOKAL
  LOKAL -.->|Push| GITHUB
  GITHUB --> VERCEL
  GITHUB --> STREAMLIT
  MENSCH -->|manuell| WEBADOR
  LOKAL --> FASTAPI
  COREEXP -.->|nicht gepusht| RENDER
  style RENDER fill:transparent,stroke:#8b949e,stroke-width:1.5px
```

Lesart: Ein Push auf das Hauptrepo kann Vercel und Streamlit neu deployen; Webador bleibt manuell. Render ist der datierte Ist-Zustand und wird von diesem Paket nicht angefasst, das Core-Experiment ist nicht gepusht.

## 11 · Registry und Statusquelle: eine Zahl, ein Ort

Quelle: [`diagramme/elite/11_registry_und_statusquelle.mmd`](./diagramme/elite/11_registry_und_statusquelle.mmd)

```mermaid
flowchart TD
  classDef mensch fill:#17130a,stroke:#d4af37,stroke-width:2.5px,color:#f5e9c9
  classDef live fill:#0d1f15,stroke:#2ea043,stroke-width:2px,color:#e6edf3
  classDef getestet fill:#101a26,stroke:#58a6ff,stroke-width:2px,color:#e6edf3
  classDef methode fill:#1a1426,stroke:#bc8cff,stroke-width:1.5px,color:#e6edf3
  classDef dokumentiert fill:#161b22,stroke:#c0c6d0,stroke-width:1.5px,stroke-dasharray:5 3,color:#e6edf3
  classDef geplant fill:#21262d,stroke:#8b949e,stroke-dasharray:3 3,color:#c9d1d9
  classDef blockiert fill:#2a1215,stroke:#f85149,stroke-width:2px,color:#ffdcd7
  classDef ungeprueft fill:#241a08,stroke:#d29922,stroke-dasharray:5 3,color:#f0e0b6
  classDef quelle fill:#14171c,stroke:#e6edf3,stroke-width:1.5px,color:#e6edf3
  REGISTRY["Registry<br/>114 Einträge"]:::getestet
  subgraph AUFTEILUNG["AUFTEILUNG"]
    ENT["91 Entitäten"]:::dokumentiert
    NB["23 Notebook-Einträge"]:::dokumentiert
    DOK["98 dokumentiert"]:::dokumentiert
    GEPLANT["16 geplant"]:::geplant
  end
  NULL["0 als real<br/>ohne Code-Beleg"]:::blockiert
  VALIDATOR["Validator<br/>und Audit"]:::getestet
  STATUS["status.json<br/>Zahlen · Komponenten · Links"]:::getestet
  SYNC["Sync-Tests<br/>Texte gegen Statusquelle"]:::getestet
  FLAECHEN["README · Architektur<br/>Plattform · Karten"]:::live
  REGISTRY --> ENT
  REGISTRY --> NB
  REGISTRY --> DOK
  REGISTRY --> GEPLANT
  REGISTRY --> VALIDATOR
  VALIDATOR -.-> NULL
  VALIDATOR --> STATUS
  STATUS --> SYNC
  SYNC --> FLAECHEN
  style AUFTEILUNG fill:transparent,stroke:#8b949e,stroke-width:1.5px
```

Lesart: 114 Einträge, davon 98 dokumentiert und 16 geplant. Zahlen, Komponenten und Links stehen in `status.json`; Sync-Tests prüfen die Texte dagegen, statt Zahlen von Hand zu wiederholen.

## 12 · Freigabe, Prüfung, Rückfall

Quelle: [`diagramme/elite/12_freigabe_pruefung_rueckfall.mmd`](./diagramme/elite/12_freigabe_pruefung_rueckfall.mmd)

```mermaid
flowchart TD
  classDef mensch fill:#17130a,stroke:#d4af37,stroke-width:2.5px,color:#f5e9c9
  classDef live fill:#0d1f15,stroke:#2ea043,stroke-width:2px,color:#e6edf3
  classDef getestet fill:#101a26,stroke:#58a6ff,stroke-width:2px,color:#e6edf3
  classDef methode fill:#1a1426,stroke:#bc8cff,stroke-width:1.5px,color:#e6edf3
  classDef dokumentiert fill:#161b22,stroke:#c0c6d0,stroke-width:1.5px,stroke-dasharray:5 3,color:#e6edf3
  classDef geplant fill:#21262d,stroke:#8b949e,stroke-dasharray:3 3,color:#c9d1d9
  classDef blockiert fill:#2a1215,stroke:#f85149,stroke-width:2px,color:#ffdcd7
  classDef ungeprueft fill:#241a08,stroke:#d29922,stroke-dasharray:5 3,color:#f0e0b6
  classDef quelle fill:#14171c,stroke:#e6edf3,stroke-width:1.5px,color:#e6edf3
  LOKAL["Lokal bauen<br/>bestehende Dateien nicht blind ändern"]:::getestet
  TESTS["Tests und Struktur-Check<br/>ehrlich benennen, was fehlt"]:::getestet
  CI["GitHub-Actions-Workflow<br/>blockiert, kein Lauf behauptet"]:::blockiert
  RENDERCHECK["Mermaid-Render auf GitHub<br/>nach Push zu prüfen"]:::ungeprueft
  FREIGABE{"Menschliche<br/>Freigabe?"}:::mensch
  VORHER["Vorherigen Commit<br/>notieren"]:::methode
  PUSH["Push auf main<br/>nur die benannten Dateien"]:::live
  READBACK["Read-back<br/>live lesen, nicht Quelle glauben"]:::methode
  OK{"Live<br/>korrekt?"}:::methode
  FERTIG["Live<br/>mit Zeitstempel melden"]:::live
  REVERT["Rückfall<br/>Revert auf notierten Stand"]:::blockiert
  LOKAL --> TESTS
  TESTS --> FREIGABE
  CI -.-> TESTS
  FREIGABE -->|Ja| VORHER
  FREIGABE -->|Nein| LOKAL
  VORHER --> PUSH
  PUSH --> READBACK
  PUSH -.-> RENDERCHECK
  READBACK --> OK
  OK -->|Ja| FERTIG
  OK -->|Nein| REVERT
```

Lesart: Lokal bauen, ehrlich testen, menschlich freigeben, vorherigen Commit notieren, pushen, live zurücklesen. Der Actions-Workflow ist blockiert und wird nicht als laufend dargestellt; der Mermaid-Render auf GitHub ist nach dem Push zu prüfen.

