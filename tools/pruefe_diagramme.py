#!/usr/bin/env python3
"""Strukturelle Pruefung der Mermaid-Karten, ohne externen Parser.

Grenze, ausdruecklich: Das ist kein Mermaid-Parser und kein Render-Beweis.
Geprueft werden Kopf, Balancen, subgraph/end, definierte Kanten-Endpunkte,
Pflichtknoten, verbotene Claims/Namen, keine hartcodierte Testzahl und die
Identitaet der Mermaid-Bloecke in docs/DIAGRAMME.md mit den .mmd-Dateien.
Nichts wird installiert, nichts wird irgendwohin hochgeladen.
"""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
DIAGRAMM_DIR = ROOT / "docs" / "diagramme"
DIAGRAMME_MD = ROOT / "docs" / "DIAGRAMME.md"

PFLICHT = {
    "01_systemkontext.mmd": (
        "Mensch entscheidet", "01 Kern", "02 Dokumente", "03 Prüfung",
        "04 Archiv", "05 Oberfläche", "06 Ausbau - geplant",
        "Policy-Engine: 5 Regeln",
        "Registry: 114 Einträge, 98 dokumentiert, 16 geplant, "
        "0 real ohne Code-Beleg",
        "13 Prüfrollen", "94 Drive-Einträge, 73 sortiert",
        "8 Bibliotheken", "Webador: live", "Vercel-Demo: live",
        "Streamlit-App: gebaut, nicht deployt",
        "FastAPI HTTP: in-process getestet, nicht deployt",
        "Consensus, Recovery, Cluster, Vector", "Go/Rust: Experiment",
        "Unit-Tests grün",
    ),
    "02_dokumentenfluss.mmd": (
        "Quelle: Original unverändert", "Hash und Herkunft",
        "Quarantäne-Scan", "Zerlegen", "Unit-Tests grün",
        "Gegenprüfung", "Menschliche Freigabe?", "Erst dann Oberfläche",
        "Rot: Ablehnung, nicht veröffentlichen",
        "nur Aktionsnamen, kein Inhaltsscan",
    ),
    "03_deploy.mmd": (
        "GitHub: Codequelle", "Vercel-Demo: live",
        "Webador: live, manuell gepflegt",
        "Streamlit-App: gebaut, nicht deployt",
        "FastAPI HTTP: in-process getestet, nicht deployt",
        "alter Backend-Service (live, Quelle)",
        "6 Experiment-Services: 4 Free fehlgeschlagen, 2 suspendiert",
        "Core-Experiment: lokal repariert, nicht gepusht",
        "Lokales Paket: nicht gepusht",
    ),
    "04_pruefablauf.mmd": (
        "Primärbeleg vorhanden?", "Steelman", "Pre-Mortem",
        "Falsifikator", "Fristen-Wächter",
        "Übrige der 13 Prüfrollen: nach Bedarf",
        "Menschliche Entscheidung",
        "Rot: keine Behauptung ohne Primärbeleg",
    ),
}

# In Diagrammen und DIAGRAMME.md komplett verboten, auch als Verneinung:
# so kann kein Claim durch Umformulierung wieder hereinrutschen.
VERBOTEN = (
    "aragon", "zertifiziert", "zertifizierung", "iso-konform",
    "eu-ai-act-konform", "worm", "post-quantum", "ebpf",
    "unmanipulierbar", "garantiert", "100 %", "100%",
)

TESTZAHL = re.compile(r"\b\d+\s*(?:Unit-)?Tests\b|\b\d+er-Tests\b")
SECRET_MUSTER = (
    re.compile(r"(?i)(api[_-]?key|passwort|password|token|secret)\s*[:=]\s*\S+"),
    re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
    re.compile(r"\b(ghp|gho|github_pat|sk)-[A-Za-z0-9_-]{8,}"),
)
KOPF = re.compile(r"^flowchart (LR|RL|TD|TB|BT)$")
DEFINITION = re.compile(r"^\s*(?:subgraph\s+)?([A-Z][A-Z0-9_]*)\s*[\[{(]")
PFEIL = re.compile(r"-\.->|-->|---")
KANTENLABEL = re.compile(r"\|[^|]*\|")


def pruefe_text(name: str, text: str) -> list:
    fehler = []
    zeilen = [z for z in text.splitlines() if z.strip()]
    if not zeilen or not KOPF.match(zeilen[0].strip()):
        fehler.append(f"{name}: kein gueltiger flowchart-Kopf")
    for auf, zu in (("[", "]"), ("{", "}"), ("(", ")")):
        if text.count(auf) != text.count(zu):
            fehler.append(f"{name}: {auf}{zu} nicht balanciert")
    if text.count('"') % 2:
        fehler.append(f"{name}: Anfuehrungszeichen nicht balanciert")
    for zeile in zeilen:
        if zeile.count('"') % 2 or zeile.count("|") % 2:
            fehler.append(f"{name}: Zeile nicht balanciert: {zeile.strip()}")
    subgraphs = sum(1 for z in zeilen if z.strip().startswith("subgraph "))
    ends = sum(1 for z in zeilen if z.strip() == "end")
    if subgraphs != ends:
        fehler.append(f"{name}: {subgraphs} subgraph, {ends} end")

    definiert = set()
    for zeile in zeilen:
        treffer = DEFINITION.match(zeile)
        if treffer and not PFEIL.search(zeile):
            definiert.add(treffer.group(1))
    for zeile in zeilen:
        if not PFEIL.search(zeile):
            continue
        ohne_label = KANTENLABEL.sub("", zeile.strip())
        for teil in PFEIL.split(ohne_label):
            knoten = teil.strip()
            if not re.fullmatch(r"[A-Z][A-Z0-9_]*", knoten):
                fehler.append(f"{name}: Kante nicht als reine IDs: {zeile.strip()}")
            elif knoten not in definiert:
                fehler.append(f"{name}: Kanten-Endpunkt {knoten} nicht definiert")

    klein = text.lower()
    for wort in VERBOTEN:
        if wort in klein:
            fehler.append(f"{name}: verbotener Begriff {wort!r}")
    if TESTZAHL.search(text):
        fehler.append(f"{name}: hartcodierte Testzahl")
    for muster in SECRET_MUSTER:
        if muster.search(text):
            fehler.append(f"{name}: secret-aehnliches Muster")
    for pflicht in PFLICHT.get(name, ()):
        if pflicht not in text:
            fehler.append(f"{name}: Pflichtknoten fehlt: {pflicht}")
    return fehler


def mermaid_bloecke(markdown: str) -> list:
    return re.findall(r"```mermaid\n(.*?)```", markdown, flags=re.DOTALL)


def pruefe_alles() -> list:
    fehler = []
    dateien = sorted(DIAGRAMM_DIR.glob("*.mmd"))
    if [d.name for d in dateien] != sorted(PFLICHT):
        fehler.append(f"Dateiliste weicht ab: {[d.name for d in dateien]}")
    texte = []
    for datei in dateien:
        text = datei.read_text(encoding="utf-8")
        texte.append(text)
        fehler.extend(pruefe_text(datei.name, text))
    if not DIAGRAMME_MD.exists():
        return fehler + ["docs/DIAGRAMME.md fehlt"]
    markdown = DIAGRAMME_MD.read_text(encoding="utf-8")
    bloecke = mermaid_bloecke(markdown)
    if bloecke != texte:
        fehler.append(
            "DIAGRAMME.md: Mermaid-Bloecke nicht identisch zu den "
            ".mmd-Dateien (Reihenfolge 01 bis 04)")
    # Lesart unterliegt denselben Claim-, Testzahl- und Secret-Regeln.
    klein = markdown.lower()
    for wort in VERBOTEN:
        if wort in klein:
            fehler.append(f"DIAGRAMME.md: verbotener Begriff {wort!r}")
    if TESTZAHL.search(markdown):
        fehler.append("DIAGRAMME.md: hartcodierte Testzahl")
    for muster in SECRET_MUSTER:
        if muster.search(markdown):
            fehler.append("DIAGRAMME.md: secret-aehnliches Muster")
    return fehler


if __name__ == "__main__":
    probleme = pruefe_alles()
    if probleme:
        print("\n".join(probleme))
        sys.exit(1)
    print("OK: 4 Karten strukturell geprueft, Bloecke identisch. "
          "Kein Parser-, kein Render-Beweis.")
