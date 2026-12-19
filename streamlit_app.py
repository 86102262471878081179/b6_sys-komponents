"""b6_sys-komponents — elitaere Streamlit-Arbeitsfassung (2026-12-13).

Lokale Arbeitsfassung des Elite-Designpakets. Zielpfad bei spaeterer,
getrennt gepruefter Anwendung: ``streamlit_app.py`` im Root von
``b6_sys-komponents`` (Branch ``main``).

Grundsaetze:
- Beleg vor Behauptung: Zahlen werden zur Laufzeit aus ``status.json`` und
  ``registry/clean_registry.json`` relativ zum Repository-Root gelesen und
  immer mit Quelle und Stand angezeigt. Die Registry-Datei traegt kein
  eigenes Datum; genau das steht dann auch an der Zahl.
- Fehlt eine Datei oder ist sie fehlerhaft, erscheint der Fehlergrund
  sichtbar (rot) — es werden keine alten oder erfundenen Werte gezeigt.
- Keine Mock-Bloecke, keine Platzhalter-Komponenten, keine externen
  Scripts, Fonts oder Tracker, keine Netzwerkaufrufe aus der App.
  Links sind nur echte Anker zu den in ``status.json`` belegten Zielen
  und werden gegen eine exakte Erlaubnisliste geprueft.
- Einzige externe Abhaengigkeit: Streamlit (siehe requirements.txt).
- Die Werkzeuge (Policy-Check, Hash-Werkzeuge, CALM-Pruefung, Architektur)
  nutzen wie bisher die getestete Repo-Logik in
  ``sparten/05_oberflaeche/app_logik.py``; laesst sie sich nicht laden,
  zeigt die Seite den Fehlergrund statt einer Attrappe.
"""
import importlib.util
import json
import sys
from collections import Counter
from datetime import date
from html import escape
from pathlib import Path

import streamlit as st

ROOT = Path(__file__).resolve().parent
STATUS_REL = "status.json"
REGISTRY_REL = "registry/clean_registry.json"
LOGIK_REL = "sparten/05_oberflaeche/app_logik.py"

# Exakt die in status.json (Stand 2026-12-12) belegten Ziele. Steht zur
# Laufzeit etwas anderes in der Datei, wird kein Link gebaut, sondern der
# Abweichungsgrund gezeigt.
BELEGTE_LINKS = {
    "webador": ("Webador — b6_sys-komponents",
                "https://www.koenigkoeniglegaltechnologieblacksixstrategiedecaomni-co.com/"),
    "vercel_demo": ("Vercel — Plattform",
                    "https://black-six-matrix.vercel.app/"),
    "github": ("GitHub — b6_sys-komponents",
               "https://github.com/86102262471878081179/b6_sys-komponents"),
}

ZAHLEN_LABELS = {
    "drive_klassifiziert": "Drive-Einträge klassifiziert",
    "sortiert": "Dateien chronologisch sortiert",
    "modul_index": "Einträge im Modul-Index",
    "pruefrollen": "Prüfrollen (Arbeitsmethode)",
    "seiten_regel_matrix": "Seiten Regel-Matrix",
    "seiten_system_doku": "Seiten System-Dokumentation",
    "bibliotheken": "Bibliotheken",
    "policy_regeln": "Policy-Regeln",
}
TEST_LABELS = {
    "python_unit": "Python-Unit-Tests",
    "javascript": "JavaScript-Tests",
    "fastapi_http_in_process": "FastAPI-HTTP-Tests (in-process, nicht deployt)",
}


# --------------------------------------------------------------------------
# Daten laden: nie stillschweigend. Rueckgabe ist immer (daten, fehler).
# --------------------------------------------------------------------------
def load_json(rel_path):
    path = ROOT / rel_path
    try:
        raw = path.read_text(encoding="utf-8")
    except FileNotFoundError:
        return None, f"Datei fehlt: {rel_path}"
    except OSError as exc:
        return None, f"Datei nicht lesbar: {rel_path} ({exc.__class__.__name__})"
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        return None, f"Ungültiges JSON in {rel_path}: Zeile {exc.lineno}, Spalte {exc.colno}"
    if not isinstance(data, dict):
        return None, f"Unerwartete Struktur in {rel_path}: kein JSON-Objekt"
    return data, None


def stand_und_alter(status):
    """(stand_text, alter_text) aus status.json; ehrlich bei Luecken."""
    if not status:
        return "kein Stand (status.json nicht gelesen)", "Alter unbekannt"
    stand = status.get("stand")
    if not isinstance(stand, str) or not stand.strip():
        return "kein Stand in status.json", "Alter unbekannt"
    try:
        tage = (date.today() - date.fromisoformat(stand.strip())).days
    except ValueError:
        return stand.strip(), "Alter nicht berechenbar (Datum unlesbar)"
    if tage < 0:
        return stand.strip(), f"Stand liegt {abs(tage)} Tage in der Zukunft"
    return stand.strip(), ("von heute" if tage == 0 else f"{tage} Tag(e) alt")


def registry_counts(entries):
    return {
        "gesamt": len(entries),
        "status": Counter(str(e.get("status", "")) for e in entries),
        "typ": Counter(str(e.get("type", "")) for e in entries),
        "mit_beleg": sum(1 for e in entries if str(e.get("evidence", "")).strip()),
    }


def registry_abgleich(status, counts):
    """Abweichungen zwischen status.json und frisch gezaehlter Registry."""
    erwartet = (status or {}).get("registry")
    if not isinstance(erwartet, dict) or counts is None:
        return []
    ist = {
        "eintraege": counts["gesamt"],
        "dokumentiert": counts["status"].get("dokumentiert", 0),
        "geplant": counts["status"].get("geplant", 0),
        "entitaeten": counts["typ"].get("entity", 0),
        "notebooks": counts["typ"].get("notebook", 0),
    }
    return [f"{k}: status.json sagt {erwartet[k]}, Registry zählt {v}"
            for k, v in ist.items() if k in erwartet and erwartet[k] != v]


def load_logik():
    """Repo-Logik fuer die Werkzeuge; (modul, fehler), nie eine Attrappe."""
    name = "b6_app_logik"
    if name in sys.modules:
        return sys.modules[name], None
    path = ROOT / LOGIK_REL
    if not path.is_file():
        return None, f"Logik-Datei fehlt: {LOGIK_REL}"
    try:
        spec = importlib.util.spec_from_file_location(name, path)
        module = importlib.util.module_from_spec(spec)
        sys.modules[name] = module
        spec.loader.exec_module(module)
    except Exception as exc:  # Fehlergrund zeigen, Seite nicht vortaeuschen
        sys.modules.pop(name, None)
        return None, f"Logik nicht ladbar ({LOGIK_REL}): {exc.__class__.__name__}: {exc}"
    return module, None


# --------------------------------------------------------------------------
# Design: elitaeres Black Metallic, gross, weiss/silber. Nur Systemschriften,
# kein externes CSS, keine Nutzerdaten im Stylesheet.
# --------------------------------------------------------------------------
st.set_page_config(page_title="b6_sys-komponents", layout="wide",
                   initial_sidebar_state="auto")
st.markdown(
    """
    <style>
    .stApp { background:
        radial-gradient(1200px 500px at 50% -10%, #2a2113 0%, rgba(38,42,50,0) 60%),
        linear-gradient(165deg, #0a0a0a 0%, #12100b 55%, #1c1810 100%);
        color: #f2ede3; }
    .block-container { padding-top: 2.4rem; padding-bottom: 4rem; max-width: 1440px; }
    h1, h2 { font-family: Georgia, "Times New Roman", serif !important;
             color: #f7f1e3 !important; letter-spacing: .015em; }
    h1 { font-size: clamp(2.4rem, 7vw, 4.6rem) !important; line-height: 1.04 !important; }
    h2 { font-size: clamp(1.7rem, 4.5vw, 2.5rem) !important;
         border-bottom: 1px solid #8a7142; padding-bottom: .45rem; }
    h3 { color: #efe6d2 !important; font-size: 1.25rem !important;
         letter-spacing: .06em; text-transform: uppercase; }
    p, li, label, [data-testid="stCaptionContainer"] { color: #e9e4d8; }
    [data-testid="stCaptionContainer"] { font-size: .95rem; }
    .b6-eyebrow { letter-spacing: .34em; text-transform: uppercase; color: #c9a45c;
                  font-size: .82rem; margin-bottom: .6rem; }
    .b6-rule { height: 2px; margin: 1.1rem 0 1.4rem 0; border: 0;
               background: linear-gradient(90deg, #f2ede3, #a8894f 45%, rgba(125,133,149,0)); }
    .b6-stand { border: 1px solid #8a7142; border-left: 6px solid #f2ede3;
                background: linear-gradient(150deg, #1d1912, #100e0a);
                padding: 1rem 1.2rem; border-radius: 14px; font-size: 1.02rem; }
    [data-testid="stMetric"] {
        background: linear-gradient(155deg, #262017 0%, #171410 58%, #0d0b08 100%);
        border: 1px solid #9a7f4c; border-top: 3px solid #c9a45c;
        border-radius: 14px; padding: 1.2rem 1.25rem 1rem 1.25rem; }
    [data-testid="stMetricValue"] { font-family: Georgia, "Times New Roman", serif;
        font-size: clamp(2.2rem, 6vw, 3.4rem); color: #f7f1e3; }
    [data-testid="stMetricLabel"] { color: #d8c9a3; letter-spacing: .08em;
        text-transform: uppercase; font-size: .82rem; }
    section[data-testid="stSidebar"] { background: #0c0a07; border-right: 1px solid #6f5a33; }
    section[data-testid="stSidebar"] label { min-height: 52px; display: flex;
        align-items: center; font-size: 1.08rem; }
    .stButton button, .stDownloadButton button, [data-testid="stLinkButton"] a {
        min-height: 54px; padding: .8rem 1.3rem; font-size: 1.05rem; font-weight: 600;
        color: #0d0b08 !important; border: 1px solid #f2ede3; border-radius: 14px;
        background: linear-gradient(180deg, #e3c98a, #c9a45c); text-decoration: none; }
    .stButton button:hover, .stDownloadButton button:hover,
    [data-testid="stLinkButton"] a:hover { background: #f7f1e3; }
    input, textarea, [data-baseweb="select"] > div {
        background: #100e0a !important; color: #f2ede3 !important;
        border-color: #8a7142 !important; font-size: 1.05rem !important; }
    [data-testid="stDataFrame"] { border: 1px solid #8a7142; border-radius: 14px; }
    hr { border-color: #8a7142; }
    a { color: #f7f1e3; text-decoration: underline; text-underline-offset: 3px; }
    @media (max-width: 640px) {
        .block-container { padding: 1.4rem 1rem 3rem 1rem; }
        .b6-eyebrow { letter-spacing: .18em; }
        [data-testid="stMetric"] { padding: 1rem; }
    }
    </style>
    """,
    unsafe_allow_html=True,
)

status, status_fehler = load_json(STATUS_REL)
registry, registry_fehler = load_json(REGISTRY_REL)
entries = None
if registry is not None:
    if isinstance(registry.get("entries"), list):
        entries = [e for e in registry["entries"] if isinstance(e, dict)]
        if len(entries) != len(registry["entries"]):
            registry_fehler = (f"{REGISTRY_REL}: "
                               f"{len(registry['entries']) - len(entries)} Einträge "
                               "sind keine Objekte und werden nicht gezählt")
    else:
        registry_fehler = f"{REGISTRY_REL} ohne entries-Liste"
        registry = None
counts = registry_counts(entries) if entries is not None else None
STAND, ALTER = stand_und_alter(status)
QUELLE_STATUS = f"Quelle: {STATUS_REL} · Stand: {STAND} ({ALTER})"
QUELLE_REGISTRY = (f"Quelle: {REGISTRY_REL}, zur Laufzeit gezählt · "
                   "Datei trägt kein eigenes Datum · "
                   f"Abgleich gegen {STATUS_REL}, Stand: {STAND} ({ALTER})")


def fehler_banner():
    for fehler in (status_fehler, registry_fehler):
        if fehler:
            st.error(f"Datenfehler — kein Ersatzwert wird gezeigt. {fehler}")
    for abweichung in registry_abgleich(status, counts):
        st.error(f"Abweichung zwischen den Quellen: {abweichung}")


def kopf():
    st.markdown(
        '<div class="b6-eyebrow">b6_sys · Black Six Strategie · Deca Omni</div>',
        unsafe_allow_html=True)
    st.title("b6_sys-komponents")
    from siegel_kopf import render_siegel_kopf
    render_siegel_kopf(st)
    st.markdown('<hr class="b6-rule">', unsafe_allow_html=True)
    st.markdown(
        f'<div class="b6-stand"><strong>Beleg vor Behauptung.</strong> '
        f'Jede Zahl auf dieser Seite kommt zur Laufzeit aus den '
        f'Repository-Dateien, mit Quelle und Stand. '
        f'Stand der Statusquelle: <strong>{escape(STAND)}</strong> '
        f'({escape(ALTER)}). Das ist der dokumentierte Stand, '
        f'keine frische Live-Prüfung anderer Dienste.</div>',
        unsafe_allow_html=True)
    fehler_banner()


def zahl_tabelle(werte, labels, quelle, stand):
    return [{"Größe": labels.get(k, k), "Wert": v, "Quelle": quelle, "Stand": stand}
            for k, v in werte.items() if isinstance(v, (int, float))]


def uebersicht():
    st.header("Übersicht")

    st.subheader("Quellenstand")
    st.dataframe([
        {"Datei": STATUS_REL,
         "Zustand": "gelesen" if status else "FEHLER",
         "Stand": STAND, "Alter": ALTER,
         "Fehlergrund": status_fehler or "—"},
        {"Datei": REGISTRY_REL,
         "Zustand": "gelesen" if entries is not None else "FEHLER",
         "Stand": "kein eigenes Datum in der Datei", "Alter": "unbekannt",
         "Fehlergrund": registry_fehler or "—"},
    ], hide_index=True, use_container_width=True)

    if counts is not None:
        st.subheader("Registry — frisch gezählt")
        cols = st.columns(4)
        for col, (label, wert) in zip(cols, [
                ("Registry-Einträge", counts["gesamt"]),
                ("Dokumentiert", counts["status"].get("dokumentiert", 0)),
                ("Geplant", counts["status"].get("geplant", 0)),
                ("Mit Code-Beleg", counts["mit_beleg"])]):
            col.metric(label, wert)
            col.caption(QUELLE_REGISTRY)
        st.caption("Kein Eintrag zählt als real, solange er nicht eindeutig "
                   "an getesteten Code gebunden ist. Notebook-Einträge sind "
                   "benannte Registry-Einträge, keine physischen Knoten.")
    else:
        st.error(f"Registry-Zahlen nicht verfügbar. {registry_fehler or 'Unbekannter Fehler'}")

    if status:
        zahlen = status.get("belegte_zahlen")
        if isinstance(zahlen, dict) and zahlen:
            st.subheader("Belegte Zahlen")
            st.dataframe(zahl_tabelle(zahlen, ZAHLEN_LABELS, STATUS_REL, STAND),
                         hide_index=True, use_container_width=True)
            st.caption(QUELLE_STATUS)
        tests = status.get("tests")
        if isinstance(tests, dict) and tests:
            st.subheader("Tests — dokumentierter Stand, kein Lauf in dieser App")
            st.dataframe(zahl_tabelle(tests, TEST_LABELS, STATUS_REL, STAND),
                         hide_index=True, use_container_width=True)
            st.caption(QUELLE_STATUS + ". Diese App führt keine Tests aus und "
                       "behauptet kein frisches Testergebnis.")

        komponenten = status.get("komponenten")
        if isinstance(komponenten, dict) and komponenten:
            st.subheader("Maschinen-Komponenten — Status im Wortlaut der Quelle")
            st.dataframe(
                [{"Komponente": k, "Status laut Quelle": v,
                  "Quelle": STATUS_REL, "Stand": STAND}
                 for k, v in komponenten.items()],
                hide_index=True, use_container_width=True)
            st.caption(
                "Zustände bleiben getrennt: „live“ heißt hier live laut "
                f"{STATUS_REL} vom {STAND}, nicht heute neu geprüft. "
                "Getestet/lokal, dokumentiert, geplant und Experiment sind "
                "keine Live-Aussagen. Eine blockierte Komponente weist die "
                "Quelle nicht aus; was sie nicht ausweist, ist hier "
                "ungeprüft, nicht erledigt.")
        grenzen = status.get("grenzen")
        if isinstance(grenzen, list) and grenzen:
            st.subheader("Grenzen")
            for grenze in grenzen:
                st.write(f"- {grenze}")
            st.caption(QUELLE_STATUS + ". Keine Zertifizierung, kein WORM-, "
                       "Kernel- oder Post-Quantum-Laufzeitanspruch ohne "
                       "Nachweis in Code und Tests.")
        links_sektion(status)
    else:
        st.error(f"Statuszahlen, Komponenten und Links nicht verfügbar. "
                 f"{status_fehler or 'Unbekannter Fehler'}")


def links_sektion(status):
    st.subheader("Belegte Ziele — echte Links")
    links = status.get("links") if isinstance(status.get("links"), dict) else {}
    for schluessel, (label, erwartet) in BELEGTE_LINKS.items():
        ist = links.get(schluessel)
        if ist == erwartet:
            st.link_button(label, erwartet)
            st.caption(f"Direkt: {erwartet} · {QUELLE_STATUS}")
        elif ist is None:
            st.error(f"{label}: kein Link in {STATUS_REL} ausgewiesen — "
                     "es wird keiner erfunden.")
        else:
            st.error(f"{label}: Link in {STATUS_REL} weicht vom belegten Ziel "
                     "ab und wird nicht verlinkt, bis die Abweichung geprüft ist.")


def registry_seite():
    st.header("Registry")
    if entries is None:
        st.error(f"Registry nicht verfügbar. {registry_fehler or 'Unbekannter Fehler'}")
        return
    st.caption(QUELLE_REGISTRY + ". Bereinigte Registry; Tabelle vor Bild, "
               "Namen und Zahlen exakt aus der Datei.")
    search = st.text_input("Suche in ID, Name, Bereich")

    def optionen(feld):
        return sorted({str(e.get(feld, "")) for e in entries if str(e.get(feld, ""))})

    cols = st.columns(4)
    typen = cols[0].multiselect("Typ", optionen("type"))
    stati = cols[1].multiselect("Status", optionen("status"))
    ringe = cols[2].multiselect("Ring", optionen("ring"))
    quellen = cols[3].multiselect("Quelle", optionen("source"))
    nadel = search.strip().casefold()
    gefunden = []
    for e in entries:
        if typen and str(e.get("type", "")) not in typen:
            continue
        if stati and str(e.get("status", "")) not in stati:
            continue
        if ringe and str(e.get("ring", "")) not in ringe:
            continue
        if quellen and str(e.get("source", "")) not in quellen:
            continue
        if nadel and nadel not in " ".join(
                str(e.get(k, "")) for k in ("id", "name", "domain")).casefold():
            continue
        gefunden.append(e)
    st.metric("Treffer", len(gefunden))
    st.caption(QUELLE_REGISTRY)
    spalten = ["id", "name", "type", "status", "ring", "source", "domain",
               "evidence", "possible_match"]
    st.dataframe([{k: e.get(k, "") for k in spalten} for e in gefunden],
                 hide_index=True, use_container_width=True)
    cap = registry.get("capacity_note") if registry else None
    if isinstance(cap, dict) and cap:
        st.caption(f"{cap.get('pending_slots', 0)} leere Pending-Slots nur als "
                   f"Kapazitätsnotiz, keine Einträge; fehlende IDs: "
                   f"{', '.join(str(i) for i in cap.get('missing_ids', []))}. "
                   + QUELLE_REGISTRY)


def werkzeug_logik():
    logik, fehler = load_logik()
    if fehler:
        st.error(f"Werkzeug nicht verfügbar — keine Attrappe. {fehler}")
    return logik


def architektur_seite():
    st.header("Architektur")
    logik = werkzeug_logik()
    if logik is None:
        return
    st.caption("Mensch entscheidet · Maschine bereitet vor · veröffentlicht "
               "nur mit Freigabe. Geplantes sichtbar getrennt. Quelle: "
               "Repo-Logik und docs/ARCHITEKTUR.md.")
    for title, items in logik.architektur.SPARTEN:
        st.subheader(title)
        for item in items:
            st.write("- " + item)
    st.subheader("Mermaid-Quelle")
    st.caption("Streamlit rendert Mermaid nicht nativ; kein externes Script, "
               "deshalb die unveränderte Quelle aus docs/ARCHITEKTUR.md.")
    st.code(logik.architektur.mermaid_source(), language="mermaid")


def policy_seite():
    st.header("Policy-Check")
    logik = werkzeug_logik()
    if logik is None:
        return
    st.caption("Echte Engine aus core/runtime-governance: exakte Aktionsnamen, "
               "deny vor review vor allow, unbekannt geht in review. "
               "Sie scannt keine Inhalte und erkennt keine Secrets selbst.")
    st.dataframe(logik.policy_rules(), hide_index=True, use_container_width=True)
    choice = st.selectbox("Bekannte Aktion", logik.policy_actions() + ["Eigene Aktion …"])
    action = st.text_input("Aktionsname") if choice == "Eigene Aktion …" else choice
    if st.button("Prüfen") and action.strip():
        result = logik.policy_check(action.strip())
        st.metric("Ergebnis", result["outcome"])
        st.json(result)


def hash_seite():
    st.header("Hash-Werkzeuge")
    logik = werkzeug_logik()
    if logik is None:
        return
    st.caption("Lokal in dieser Sitzung. Hashes sind keine Signatur und kein "
               "Identitätsnachweis; die Kette macht Änderungen erkennbar, "
               "verhindert sie nicht. Kein WORM. Nach Sitzungsende ist sie weg, "
               "außer du exportierst sie.")
    text = st.text_area("Text", height=160)
    if st.button("Hashes berechnen"):
        try:
            st.json(logik.hash_text(text))
        except ValueError as exc:
            st.error(str(exc))
    upload = st.file_uploader("Oder Datei hashen (wird nicht gespeichert)")
    if upload is not None:
        st.json(logik.hash_bytes(upload.getvalue()))
    st.divider()
    st.subheader("Sitzungs-Hashkette")
    records = st.session_state.setdefault("chain", [])
    label = st.text_input("Bezeichnung des Eintrags")
    if st.button("Text oben als Hash anhängen"):
        try:
            logik.chain_append(records, label, text)
            st.success("Angehängt. Gespeichert ist nur der Hash, nicht der Text.")
        except ValueError as exc:
            st.error(str(exc))
    cols = st.columns(2)
    cols[0].metric("Einträge", len(records))
    cols[1].metric("Kette gültig", "ja" if logik.chain_verify(records) else "NEIN")
    if records:
        st.dataframe(records, hide_index=True, use_container_width=True)
        st.download_button("Kette als JSON exportieren",
                           json.dumps(records, ensure_ascii=False, indent=2),
                           file_name="b6_hashkette.json", mime="application/json")


def calm_seite():
    st.header("CALM-Prüfung")
    logik = werkzeug_logik()
    if logik is None:
        return
    st.caption("Identifier-Validator aus sparten/03_pruefung: B6_-Präfix, "
               "UPPER_SNAKE_CASE, verbotene Zeichenklassen. "
               "Kein Zertifizierungsnachweis.")
    identifier = st.text_input("Identifier", placeholder="B6_SYS_CORE_ENGINE")
    if st.button("Prüfen") and identifier.strip():
        result = logik.calm_check(identifier)
        st.metric("Gültig", "ja" if result["valid"] else "NEIN")
        for violation in result["violations"]:
            st.write("- " + violation)


kopf()
page = st.sidebar.radio(
    "Bereich",
    ["Übersicht", "Registry", "Architektur", "Policy-Check",
     "Hash-Werkzeuge", "CALM-Prüfung"],
)
st.sidebar.caption("Alles aus diesem Repository. Kein Netzwerk aus der App, "
                   "keine Falldaten, keine Secrets.")
st.sidebar.caption(QUELLE_STATUS)

{"Übersicht": uebersicht, "Registry": registry_seite,
 "Architektur": architektur_seite, "Policy-Check": policy_seite,
 "Hash-Werkzeuge": hash_seite, "CALM-Prüfung": calm_seite}[page]()
