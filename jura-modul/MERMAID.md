# Mermaid — Jura-Modul
```mermaid
flowchart TD
  A[Gesetze Echtzeit gesetze-im-internet.de] --> B[links.json]
  B --> C[module/*.md]
  C --> D[MODUL-GESAMT.md]
  D --> E[NotebookLM Quelle]
  D --> F[MODUL-GESAMT.pdf]
  B --> G[waechter_links.py HEAD]
  G -->|200| H[OK]
  G -->|Fehler| I[Drift melden, nicht raten]
  E --> J[Gemini Antworten mit Quelle]
  K[Gate Herr M./Frau S.] --> E
  L[PDV100 offen VS-NfD] --> M[kein Volltext]
```
```mermaid
flowchart LR
  Thomas -->|Freigabe| GitHub
  GitHub --> Vercel
  GitHub --> Colab[Jura_Modul.ipynb]
  Webador -->|Linkliste| Buergerplattform
  Campus[Informieren, nicht beraten] --> Webador
```
