# GitHub-Sicherheit — Checkliste (nicht ausgeführt)

Stand: 2026-12-12, nur lokal in diesem Paket vorbereitet. **Nichts hiervon
ist ausgeführt:** kein Push, keine Konto- oder Repo-Einstellung geändert,
kein Dienst aktiviert, keine Kosten. Jede Zeile braucht vor der Umsetzung
eine ausdrückliche Freigabe von Thomas und danach eine Verifikation am
tatsächlichen Repo — erst dann darf sie als erledigt gelten. Keine
Secret-Werte in dieser Datei oder in Berichten dazu.

## 0. Blocker zuerst: Workflow-Recht (403)

- [ ] `.github/workflows/python-tests.yml` liegt nur lokal. Laut
      Aufgabenkontext lehnte GitHub das Schreiben der Workflow-Datei
      früher mit 403 ab: `.github/workflows/` braucht eine eigene
      Workflows-Berechtigung der App/des Tokens, normales Repo-Schreiben
      reicht nicht. Kontoseitig nicht geprüft — Ursache naheliegend,
      nicht bewiesen.
- [ ] Sicherer Weg, nur mit Freigabe: entweder legt Thomas die Datei im
      GitHub-Webinterface selbst an, oder er gibt der App ausdrücklich
      das Workflows-Recht und danach folgt ein einzelner, freigegebener
      Push. Keine weiteren Workflows aus Altbeständen übernehmen,
      solange es den geprüften Code dazu nicht gibt.
- [ ] Ersten Actions-Lauf abwarten und das Ergebnis lesen (Unit-Tests,
      Registry-Validator, FastAPI-Integration, JS-Tests falls
      vorhanden). Bei Rot nicht „CI läuft“ behaupten.

## 1. Abhängigkeiten: Dependabot

- [ ] `.github/dependabot.yml` liegt lokal bereit (pip für `/` und
      `/api`, github-actions für `/`, wöchentlich, je max. 5 offene
      Vorschläge). Wirksam erst nach freigegebenem Push.
- [ ] Keine Auto-Merges: Jeder Vorschlag wird gelesen, Tests laufen
      dazu, Merge nur mit Freigabe. Besonders FastAPI/Starlette/httpx:
      Starlette meldet httpx für den TestClient als deprecated
      (Empfehlung httpx2, hier noch ungetestet) — Wechsel erst nach
      eigenem grünen Lauf, nicht per Bot-Klick.
- [ ] Dependabot-Sicherheitswarnungen im Repo prüfen/aktivieren, falls
      für dieses Repo verfügbar; Verfügbarkeit und Stand im Konto
      verifizieren statt annehmen.

## 2. Secrets: Scanning und Push Protection

- [ ] Secret Scanning für das Repo prüfen/aktivieren, falls verfügbar
      (Sichtbarkeit/Plan im Konto verifizieren); Funde nur als Kategorie
      und Ort berichten, nie den Wert kopieren.
- [ ] Push Protection prüfen/aktivieren, falls verfügbar, damit
      erkannte Secret-Muster schon beim Push stoppen statt hinterher
      aufzuräumen. Ausnahmen nur bewusst und dokumentiert.
- [ ] **Alte Secret-Historie, generisch:** Aus früheren Audits ist
      bekannt, dass ältere Stände in der Git-Historie bzw. in
      Quell-Repos Secret-ähnliche Muster enthalten können. Das Entfernen
      aus dem aktuellen Stand löscht die Historie nicht. Nötig ist eine
      Prüfung durch Thomas und, wo ein Wert echt war, **Rotation beim
      jeweiligen Anbieter** — alte Werte nicht wiederverwenden, nicht in
      neue Dateien, Berichte oder Chats übernehmen.
- [ ] Historie umschreiben (Force-Push/Filter) nur nach gesonderter
      Abwägung und Freigabe: Es bricht Klone und Verweise und macht eine
      bereits gesehene Historie nicht ungesehen; Rotation geht vor.
- [ ] Neue Zugangsdaten nur über die dafür vorgesehenen sicheren Wege
      (Konto-/Secret-Einstellungen), nie im Repo, nie als Default im Code.

## 3. Code Scanning

- [ ] Code Scanning (z. B. CodeQL für Python und JavaScript) als
      Möglichkeit prüfen: Verfügbarkeit hängt von Sichtbarkeit/Plan ab
      und wurde hier nicht im Konto geprüft. Erst mit Freigabe einrichten,
      dann ersten Lauf lesen.
- [ ] Ehrliche Erwartung: Scanning findet Muster, es zertifiziert nichts
      und ersetzt weder Tests noch die manuelle Prüfung der
      Monolith-Quellen. Keine Claims aus einem grünen Scan ableiten.
- [ ] Funde einzeln abarbeiten oder begründet als Fehlalarm schließen,
      nicht pauschal wegklicken.

## 4. Branch-Schutz — Abwägung statt Automatismus

- [ ] Nutzen: Schutz für `main` kann Force-Pushes und Löschen verhindern
      und, sobald CI wirklich läuft, grüne Tests vor dem Merge verlangen.
- [ ] Kosten/Risiko im Ein-Personen-Betrieb: Pflicht-Reviews oder
      Pflicht-Checks, die es noch nicht gibt, können Thomas selbst
      aussperren oder jeden kleinen Fix blockieren. Verfügbarkeit je nach
      Sichtbarkeit/Plan im Konto prüfen.
- [ ] Empfehlung zur Entscheidung, nicht ausgeführt: erst CI einbauen und
      grün sehen, dann schlank anfangen (Force-Push/Löschen von `main`
      sperren), Pflicht-Checks erst danach und nur für Jobs, die stabil
      grün laufen. Keine Regel, die einen zweiten Menschen voraussetzt,
      solange es den nicht gibt.

## 5. Rechte und Umgebung

- [ ] App-/Token-Rechte eng halten: Workflows-Recht nur, wenn der
      CI-Einbau es wirklich braucht; `contents: read` im Workflow bleibt.
- [ ] Keine Secrets in Actions, Devcontainer oder Testdateien; die
      vorbereiteten Jobs und der Devcontainer kommen ohne aus.
- [ ] Öffentliche Beschreibung/README nach jeder Aktivierung gegen den
      echten Stand prüfen — aktiviert ist nur, was im Repo verifiziert ist.

## Freigabe-Regel

Reihenfolge je Punkt: Freigabe von Thomas → einzelne Änderung → Ergebnis
am Repo lesen → hier abhaken mit Datum. Bis dahin bleibt alles offen und
darf nirgends als vorhanden dargestellt werden.
