#!/usr/bin/env python3
"""Struktur-Check der Mermaid-Kartenfamilie (docs/diagramme/elite/).

Ehrliche Grenze: Das ist kein Mermaid-Parser und kein Render-Beweis.
Geprueft werden flowchart-Kopf, eindeutige Knoten-IDs, definierte
Kantenziele, definierte Klassen, subgraph/end, balancierte
Anfuehrungszeichen, keine URLs/E-Mails/Testzahlen in den Karten,
keine verbotenen Claim-Begriffe und die Zeichenidentitaet der
Mermaid-Bloecke in docs/KARTENFAMILIE.md mit den .mmd-Dateien.
Nichts wird installiert, nichts wird an einen Dienst gesendet.
"""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
KARTEN = ROOT / "docs" / "diagramme" / "elite"
DOKU = ROOT / "docs" / "KARTENFAMILIE.md"
ERWARTET = 13

VERBOTEN = (
    "aragon", "zertifiziert", "zertifizierung", "iso-konform",
    "eu-ai-act-konform", "worm", "post-quantum", "ebpf",
    "unmanipulierbar", "garantiert", "100 %", "100%",
)
KOPF = re.compile(r"^flowchart (LR|RL|TD|TB|BT)$")
KNOTEN = re.compile(r'^\s*([A-Z][A-Z0-9_]*)\s*[\[{]"')
SUBGRAPH = re.compile(r'^\s*subgraph\s+([A-Z][A-Z0-9_]*)\["')
KLASSE_DEF = re.compile(r"^\s*classDef\s+(\w+)\s+")
KLASSE_REF = re.compile(r":::(\w+)")
PFEIL = re.compile(r"-\.->|-->|---")
KANTENLABEL = re.compile(r"\|[^|]*\|")
TESTZAHL = re.compile(r"\b\d+\s*(?:Unit-)?Tests\b")
URL_MAIL = re.compile(r"https?://|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")


def pruefe_karte(name, text):
    fehler = []
    zeilen = [z for z in text.splitlines() if z.strip()]
    if not zeilen or not KOPF.match(zeilen[0].strip()):
        fehler.append(f"{name}: kein gueltiger flowchart-Kopf in Zeile 1")
    if text.count('"') % 2:
        fehler.append(f"{name}: Anfuehrungszeichen nicht balanciert")
    subs = [m.group(1) for z in zeilen if (m := SUBGRAPH.match(z))]
    ends = sum(1 for z in zeilen if z.strip() == "end")
    if len(subs) != ends:
        fehler.append(f"{name}: {len(subs)} subgraph, {ends} end")
    definiert, doppelt = set(subs), []
    for z in zeilen:
        m = KNOTEN.match(z)
        if m and not PFEIL.search(z) and not z.strip().startswith("subgraph "):
            if m.group(1) in definiert:
                doppelt.append(m.group(1))
            definiert.add(m.group(1))
    if doppelt:
        fehler.append(f"{name}: doppelte Knoten-IDs {doppelt}")
    klassen = {m.group(1) for z in zeilen if (m := KLASSE_DEF.match(z))}
    for ref in KLASSE_REF.findall(text):
        if ref not in klassen:
            fehler.append(f"{name}: Klasse {ref} nicht definiert")
    for z in zeilen:
        s = z.strip()
        if s.startswith("style "):
            ziel = s.split()[1]
            if ziel not in definiert:
                fehler.append(f"{name}: style-Ziel {ziel} nicht definiert")
            continue
        if not PFEIL.search(z):
            continue
        ohne = KANTENLABEL.sub("", s)
        for teil in PFEIL.split(ohne):
            knoten = teil.strip()
            if not re.fullmatch(r"[A-Z][A-Z0-9_]*", knoten):
                fehler.append(f"{name}: Kante nicht als reine IDs: {s}")
            elif knoten not in definiert:
                fehler.append(f"{name}: Kanten-Endpunkt {knoten} nicht definiert")
    klein = text.lower()
    for wort in VERBOTEN:
        if wort in klein:
            fehler.append(f"{name}: verbotener Begriff {wort!r}")
    if TESTZAHL.search(text):
        fehler.append(f"{name}: hartcodierte Testzahl (gehoert in die Status-Tabelle)")
    if URL_MAIL.search(text):
        fehler.append(f"{name}: URL oder E-Mail in der Karte")
    return fehler


def main():
    fehler = []
    dateien = sorted(KARTEN.glob("*.mmd"))
    if len(dateien) != ERWARTET:
        fehler.append(f"{len(dateien)} Karten statt {ERWARTET}: {[d.name for d in dateien]}")
    texte = []
    for d in dateien:
        t = d.read_text(encoding="utf-8")
        texte.append(t)
        fehler.extend(pruefe_karte(d.name, t))
    if DOKU.exists():
        bloecke = re.findall(r"```mermaid\n(.*?)```", DOKU.read_text(encoding="utf-8"), re.DOTALL)
        if bloecke != texte:
            fehler.append("KARTENFAMILIE.md: Bloecke nicht zeichenidentisch zu den .mmd-Dateien (Reihenfolge 00-12)")
    else:
        fehler.append("docs/KARTENFAMILIE.md fehlt")
    if fehler:
        print("\n".join(fehler))
        return 1
    print(f"OK: {len(dateien)} Karten strukturell geprueft, IDs eindeutig, "
          "Kantenziele und Klassen definiert, Bloecke identisch. "
          "Kein Parser-, kein Render-Beweis.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
