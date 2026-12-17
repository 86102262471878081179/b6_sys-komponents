# GitHub-Anleitung Jura-Modul
Nur öffentliche, gate-saubere Dateien pushen. Keine Secrets, keine echten Namen/Aktenzeichen, keine privaten PDFs.
1. Repo wählen/anlegen (z. B. b6_sys-komponents, Ordner jura-modul/).
2. Dateien: README.md, MODUL-GESAMT.md/.pdf, module/, links.json, waechter_links.py, test_waechter_links.py, Jura_Modul.ipynb, MERMAID.md, VERCEL.md, WEBADOR.md, .gitignore.
3. Vor Push: `python3 waechter_links.py` und Tests laufen lassen, Diff prüfen.
4. Commit-Text: `Jura-Modul: Echtzeit-Gesetzeslinks 17.12.2026`.
5. Tokens/PINs niemals in Repo, Chat oder Foto — Thomas trägt Secrets selbst ein.
