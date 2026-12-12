# Sauberer Release-Entwurf (nur lokal, Draft auf GitHub unangetastet)

Stand: 2026-12-12. Dies ist ein lokal vorbereiteter Ersatztext, keine
Veröffentlichung. Der bestehende Release-Draft auf GitHub wurde nicht
geändert, nicht gelöscht und nicht veröffentlicht und darf so nicht
veröffentlicht werden. **Kein Commit ist hier behauptet:** Dieses Paket
ist ein lokaler Stand; welcher Commit einmal getaggt wird, ist vor einem
Tag am Repo zu prüfen und erst dann hier einzutragen. Die Testzahl stammt aus `status.json` und ist vor einem Tag
am verifizierten Stand erneut zu prüfen.

---

## Vorschlag: b6_sys-komponents v0.1.0 — getesteter Python-Kern

Basis: der vor dem Tag verifizierte Commit auf `main` (hier bewusst nicht
eingetragen; lokale Pakete und parallele Arbeit können den Stand noch
ändern).

Was real und getestet ist (65 Unit-Tests, Python 3.12, plus
die unten genannten Integrationstests):

- Policy-Engine: exakte Aktionsnamen, 5 Regeln, deny vor review vor allow,
  Unbekanntes geht in review. Scannt keine Inhalte.
- Bereinigte Registry: 114 Einträge (91 Entitäten, 23 Notebook-Einträge;
  98 dokumentiert, 16 geplant, 0 real ohne Code-Beleg), mit Validator.
- Backend-Kern als reine Standardbibliothek: LRU-Cache, SHA3-Hashkette mit
  Verify (macht Änderung erkennbar, verhindert sie nicht), AST-Ausdruck
  ohne `eval`, Registry-Parser ohne eingebettete Daten.
- CALM-Identifier-Validator, Agenten-Registry-Loader (1 Eintrag, `planned`).
- API-Logik (`api/service.py`) in den Unit-Tests; die FastAPI-HTTP-Schicht
  ist lokal in-process getestet: 5/5 Integrationstests mit dem TestClient
  (Health, Policy deny/allow/review, leere und Nur-Leerzeichen-Action
  422, Hash samt Limit, unkonfigurierte Kette), Lauf 2026-12-12 mit
  Python 3.12.3, FastAPI 0.168.0, httpx 0.29.0 nur als Testabhängigkeit.
  Kein uvicorn-Start, kein Port, kein öffentlicher Dienst, keine
  Authentifizierung — nur lokal binden.
- Saubere Streamlit-App (`streamlit_app.py`): Daten nur aus diesem
  Repository, Funktionen lokal in der Sitzung, einzige externe
  Abhängigkeit Streamlit. Live in Streamlit Community Cloud und live
  geprüft: https://xrsql5e6gy8yu8yappfgymc.streamlit.app/ Start lokal auch mit
  `streamlit run streamlit_app.py`.
- Statische Vercel-Demo ohne Tracking: Plattform-Seite mit lokalen
  Browser-Werkzeugen und Architekturkarte mit ehrlichem Status. Demo und
  Darstellung, kein Backend und kein Kundenportal.

Was es nicht ist: keine Kundenplattform, kein Shop, keine Rechtsberatung,
keine Zertifizierung, kein WORM-/Kernel-/Post-Quantum-/Konsens-Anspruch,
keine Zahlungs-, OCR- oder externen KI-Funktionen. Keine Assets nötig:
GitHubs Source-Archiv des Tags genügt; keine ZIP von Hand, keine
Lizenzschlüssel, keine Preise.

Lizenz: proprietär, alle Rechte vorbehalten, soweit Dateien nichts
anderes ausweisen.

---

## Checkliste vor Tag/Veröffentlichung (menschliche Freigabe)

- [ ] Lokales Paket erst mit Freigabe einbauen/pushen; danach den zu
      taggenden Commit am Repo verifizieren und hier eintragen — vorher
      keinen HEAD behaupten.
- [ ] Testzahl aus einem frischen Lauf auf genau diesem Commit
      gegen `status.json` prüfen; Integrationstests und Registry-Validator ebenfalls neu
      laufen lassen.
- [ ] Secret-/Sensitiv-Scan des zu taggenden Stands (keine Werte in
      Bericht); alte Historie/Rotation nach
      `docs/GITHUB_SICHERHEIT_CHECKLISTE.md` klären.
- [ ] Alten Draft erst nach Freigabe löschen oder ersetzen — nicht still,
      nicht in diesem Schritt.
- [ ] Tag `v0.1.0` nur auf den verifizierten Commit; keine Hand-Assets.
- [ ] Links nur auf existierende Ziele (Repo, Vercel-Demo, Streamlit-App)
      und einmal lesen; Streamlit-Live-Status vor dem Tag erneut prüfen.
- [ ] Keine Test-Lizenz, keine Preise, keine unbelegten Claims.
