import hashlib, re
from datetime import date
import streamlit as st

st.set_page_config(page_title="B6 Werkzeuge", page_icon="🔮", layout="wide")
st.title("🔮 B6 Werkzeuge")
st.caption("Wir beraten nicht. Wir entscheiden nichts. Wir informieren.")
st.warning("⚠️ Datenschutz-Gate: Diese App läuft über Streamlit Cloud, NICHT lokal. Uploads/Text gehen an Streamlit-Server. Nichts Echtes eingeben: keine Namen, Aktenzeichen, Gesundheitsdaten, Originale. Nur anonymisiert, Personen nur Herr M. / Frau S.")
st.link_button("🌐 Bürgerplattform (Webador)", "https://www.koenigkoeniglegaltechnologieblacksixstrategiedecaomni-co.com/buergerplattform")
st.link_button("🧭 Komponenten-Cockpit (Webador)", "https://www.koenigkoeniglegaltechnologieblacksixstrategiedecaomni-co.com/b6-sys-komponenten-cockpit")
st.link_button("🛠️ Werkzeuge & Bibliothek (Vercel)", "https://black-six-matrix.vercel.app/")
st.link_button("💻 Code & Register (GitHub)", "https://github.com/86102262471878081179/b6_sys-komponents")
st.caption("CENTER ist PIN-geschützt und wird hier nicht öffentlich verlinkt. Render-API: nur Health öffentlich, Rest versiegelt.")

tab1, tab2, tab3 = st.tabs(["📦 MD-Kompressor 50 Quellen", "🧭 Bürgerplattform Sparten", "🔎 Dokumenten-Prüfer"])

with tab1:
    st.subheader("50 Quellen → 1 komprimiertes MD")
    st.write("Text/Markdown hochladen oder einfügen. Ergebnis: ein MD mit Manifest S001–S050, SHA-256 je Quelle, Trennlinien. Originale bleiben Beweis, MD ist Arbeitsquelle.")
    files = st.file_uploader("Quellen (.txt, .md)", type=["txt","md"], accept_multiple_files=True)
    pasted = st.text_area("Oder Text einfügen (eine Quelle)", height=160)
    paket = st.text_input("Paketname", "Z1-002_PAKET-A")
    if st.button("MD bauen"):
        sources=[]
        for f in (files or [])[:50]:
            data=f.getvalue(); sources.append((f.name, data.decode("utf-8",errors="replace"), hashlib.sha256(data).hexdigest()))
        if pasted.strip():
            sources.append(("eingefuegter-text.txt", pasted, hashlib.sha256(pasted.encode()).hexdigest()))
        if not sources:
            st.warning("Keine Quelle.")
        else:
            out=[f"# {paket}\n\nStand: {date.today().isoformat()} · Quellen: {len(sources)}\n\n## Manifest\n\n| Nr | Original | SHA-256 |\n|---|---|---|"]
            for i,(n,t,h) in enumerate(sources,1): out.append(f"| S{i:03d} | {n} | `{h}` |")
            for i,(n,t,h) in enumerate(sources,1):
                out.append(f"\n---\n\n## S{i:03d} – {n}\n\nSHA-256: `{h}`\n\n{t}\n")
            md="\n".join(out)
            st.success(f"{len(sources)} Quellen → 1 MD, {len(md)} Zeichen")
            st.download_button("MD herunterladen", md, file_name=f"{paket}_Stand-{date.today().isoformat()}_v1.md", mime="text/markdown")
            st.text_area("Vorschau", md[:8000], height=300)

SPARTEN_WISSEN = {
 "Jura": {
  "zweck": "Geprüfte Rechtsquellen, Normenregister, Checklisten",
  "status": "geprüft: 38 Quellen, 33 Rechtsstände geklärt, 5 offen, 253 Normen",
  "bausteine": [
   "Quellenarchiv 38",
   "Normenregister 253",
   "Rechtsstände 33/5",
   "Dokumenten-Prüfer",
   "Fristen-Checklisten"
  ],
  "quellen": "gesetze-im-internet.de, recht.nrw.de, EUR-Lex",
  "offen": [
   "5 Rechtsstände offen: DRiG, GGO, SGB IX, RiStBV, PDV 100",
   "53 Norm-Kandidaten offen"
  ]
 },
 "Medizin": {
  "zweck": "Unterlagen ordnen, Arztfragen vorbereiten, keine Diagnose",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Befund-Ordner",
   "Arztfragen",
   "Pflegegrad-Fragen",
   "Notfallnummern 112/116117",
   "Gesundheitsdaten-Gate"
  ],
  "quellen": "gesund.bund.de, IQWiG, G-BA",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Inkasso": {
  "zweck": "Inkassoschreiben verstehen, Fristen/Kosten sehen",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Forderungs-Kern",
   "Kostenprüfung",
   "Verjährung als Frage",
   "P-Konto-Info",
   "Widerspruchs-Checkliste"
  ],
  "quellen": "BMJ, RDG-Register, gesetze-im-internet",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Crypto Security": {
  "zweck": "Betrug/Phishing erkennen, Seeds schützen",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Scam-Checkliste",
   "Seed-Regel: nie tippen",
   "Wallet-Typen",
   "Phishing-Muster",
   "Notfall-Stop"
  ],
  "quellen": "BSI, BaFin-Warnungen",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Finanzwesen": {
  "zweck": "Übersicht über Kosten/Konten, keine Anlageberatung",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Fixkosten",
   "Gebührenfallen",
   "Kredit-Begriffe",
   "Haushaltsplan",
   "Warnlisten"
  ],
  "quellen": "BaFin, Bundesbank, Verbraucherzentrale",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Behördenwesen": {
  "zweck": "Zuständigkeit, Formulare, Fristen, Wege",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Zuständigkeits-Finder",
   "Fristen",
   "Formular-Check",
   "Widerspruchsweg allgemein",
   "XJustiz-Landkarte"
  ],
  "quellen": "bund.de, Behörden, SGB amtlich",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Arbeit & Organisationspsychologie": {
  "zweck": "Arbeitsorganisation, Belastung, Führung verstehen",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Belastungsfaktoren",
   "Arbeitszeit",
   "Teamprozesse",
   "Konfliktwege",
   "Gefährdungsbeurteilung Begriff"
  ],
  "quellen": "BAuA, DGUV, BMAS",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Psychologie": {
  "zweck": "Begriffe und Hilfswege, keine Therapie/Diagnose",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Hilfsnummern",
   "Begriffsregister",
   "Selbstfürsorge allgemein",
   "Therapieplatz-Suche Weg",
   "Krisenhinweis"
  ],
  "quellen": "BZgA, gesund.bund.de, Telefonseelsorge",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Pharma": {
  "zweck": "Amtliche Arzneimittelquellen lesen",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Beipackzettel-Aufbau",
   "Zulassung",
   "Wechselwirkung als Arztfrage",
   "Medikamentenliste lokal",
   "Warnungen"
  ],
  "quellen": "BfArM, EMA, PharmNet.Bund",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Krankenkasse": {
  "zweck": "Leistungen, Anträge, Widerspruch allgemein",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Leistungsarten",
   "Antragswege",
   "Fristen",
   "Widerspruch allgemein",
   "Hilfsmittel"
  ],
  "quellen": "GKV-Spitzenverband, BMG, SGB V",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Rente": {
  "zweck": "Rentenarten, Zeiten, Anträge allgemein",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Rentenarten",
   "Versicherungszeiten",
   "Antrags-Checkliste",
   "Beratungsstellen",
   "Erwerbsminderung Begriff"
  ],
  "quellen": "Deutsche Rentenversicherung, SGB VI",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "KI Know How": {
  "zweck": "KI verstehen, sicher nutzen, Grenzen kennen",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Prompt-Grundlagen",
   "Halluzination prüfen",
   "Datenschutz-Gate",
   "Quellen prüfen",
   "Werkzeugwahl"
  ],
  "quellen": "BSI, EU AI Act EUR-Lex, BMJ",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Wohnen/Miete": {
  "zweck": "Mietvertrag, Nebenkosten, Rechte allgemein",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Nebenkostenarten",
   "Kaution Begriff",
   "Mängel dokumentieren",
   "Fristen",
   "Beratungsstellen"
  ],
  "quellen": "BMJ, Verbraucherzentrale, BGB",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Arbeit": {
  "zweck": "Arbeitsvertrag, Lohn, Kündigung allgemein",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Vertrags-Check",
   "Lohnabrechnung lesen",
   "Urlaub/Krankheit",
   "Kündigung Begriff",
   "Jobcenter/Arbeitsagentur Wege"
  ],
  "quellen": "BMAS, Bundesagentur, BGB",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Bildung": {
  "zweck": "Schule, Ausbildung, Förderung Wege",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Bildungswege",
   "BAföG Begriff",
   "Ausbildungsvertrag",
   "Zeugnisse ordnen",
   "Förderstellen"
  ],
  "quellen": "BMBF, KMK, BAföG-Amt",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Familie/Kinder": {
  "zweck": "Kindergeld, Elterngeld, Jugendamt Wege",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Kindergeld",
   "Elterngeld",
   "Kita/Schule Wege",
   "Jugendamt Rolle",
   "Checklisten"
  ],
  "quellen": "Familienportal Bund, BMFSFJ",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Senioren": {
  "zweck": "Pflege, Vorsorge, Alltagshilfen",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Vorsorgevollmacht Begriff",
   "Pflegegrade",
   "Alltagshilfen",
   "Betrugs-Schutz",
   "Beratungsstellen"
  ],
  "quellen": "BMFSFJ, MD Bund, gesund.bund.de",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Verkehr": {
  "zweck": "Führerschein, Bußgeld, ÖPNV allgemein",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Bußgeldverfahren allgemein",
   "Punkte Begriff",
   "Fristen",
   "ÖPNV-Rechte allgemein",
   "Unfall-Checkliste"
  ],
  "quellen": "BMV, KBA, ADAC nur Verweis",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Energie": {
  "zweck": "Strom/Gas Verträge, Kosten, Hilfe",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Vertrags-Check",
   "Zählerstände",
   "Preisbestandteile",
   "Sperrung Hilfewege",
   "Energiesparen"
  ],
  "quellen": "Bundesnetzagentur, Verbraucherzentrale",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Umwelt": {
  "zweck": "Umweltinfos, Entsorgung, Schadstoffe allgemein",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Entsorgungswege",
   "Gefahrenpiktogramme",
   "Luft/Wasser Daten",
   "Meldewege",
   "Haushaltsstoffe"
  ],
  "quellen": "Umweltbundesamt, BAuA",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Verbraucherschutz": {
  "zweck": "Verträge, Widerruf, Betrug erkennen",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Widerruf Begriff",
   "Abofallen",
   "Online-Kauf Check",
   "Gewährleistung Begriff",
   "Beschwerdewege"
  ],
  "quellen": "Verbraucherzentrale, BMJ, BSI",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Digitalisierung": {
  "zweck": "Konten, Passwörter, digitale Behördengänge",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Passwort/2FA",
   "Phishing",
   "BundID Weg",
   "Backups",
   "Datenschutz Einstellungen"
  ],
  "quellen": "BSI, BundID, BMI",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Versicherung": {
  "zweck": "Versicherungsarten, Schäden, Fristen allgemein",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Haftpflicht Begriff",
   "Schaden melden Check",
   "Vertragsfristen",
   "Kündigung Begriff",
   "Warnungen"
  ],
  "quellen": "BaFin, Verbraucherzentrale",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Steuern": {
  "zweck": "Steuerarten, Fristen, ELSTER Wege, keine Steuerberatung",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Steuerarten",
   "Fristen allgemein",
   "ELSTER Weg",
   "Belege ordnen",
   "Beratungsstellen"
  ],
  "quellen": "BMF, ELSTER, Finanzamt",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Teilhabe/Behinderung": {
  "zweck": "Schwerbehinderung, Hilfen, Barrierefreiheit",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "GdB Begriff",
   "Nachteilsausgleiche",
   "Hilfsmittel",
   "Barrierefreiheit",
   "Beratungsstellen EUTB"
  ],
  "quellen": "BMAS, Versorgungsämter, SGB IX",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Physik": {
  "zweck": "Einheiten, Messen, Alltagsphysik",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Einheiten",
   "Umrechnungen",
   "Messen/Fehler",
   "Energie Begriffe",
   "Sicherheit"
  ],
  "quellen": "PTB, Open-Access Uni",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Chemie": {
  "zweck": "Haushaltsstoffe, Piktogramme, SDB lesen",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Piktogramme",
   "Sicherheitsdatenblatt",
   "Lagerung allgemein",
   "Entsorgung",
   "Keine Experiment-Anleitungen"
  ],
  "quellen": "BAuA, UBA, ECHA Verweis",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Labor": {
  "zweck": "Laborwerte Begriffe, Befunde ordnen, keine Diagnose",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Befund-Aufbau",
   "Einheiten",
   "Referenzbereich Begriff",
   "Arztfragen",
   "Gate Gesundheitsdaten"
  ],
  "quellen": "gesund.bund.de, IQWiG",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Polizei": {
  "zweck": "Anzeige, Notruf, Rechte allgemein informieren",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "112 Notruf",
   "Anzeige Weg",
   "Zeugenrolle allgemein",
   "Opferhilfe WEISSER RING",
   "Dokumentieren"
  ],
  "quellen": "Polizei NRW/Bund, BKA, StPO amtlich",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Rettungsdienst": {
  "zweck": "Notfall erkennen, 112, Erste Hilfe allgemein",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "112 wählen",
   "Erste Hilfe Grundlagen Verweis",
   "Notfalldaten ordnen",
   "116117 Abgrenzung",
   "AED Begriff"
  ],
  "quellen": "BZgA, DRK, gesund.bund.de",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 },
 "Feuerwehr": {
  "zweck": "Brandschutz, Rauchmelder, Notruf",
  "status": "in Vorbereitung, nicht freigegeben",
  "bausteine": [
   "Rauchmelder",
   "Fluchtwege",
   "112",
   "Feuerlöscher Begriffe",
   "Prävention"
  ],
  "quellen": "BBK, Feuerwehrverbände",
  "offen": [
   "offizielle Quellen je Baustein eintragen und datieren",
   "keine Freigabe ohne Thomas"
  ]
 }
}
with tab2:
    st.subheader("Bürgerplattform Sparten-Cockpit — 31 Sparten")
    q=st.text_input("Sparte suchen")
    namen=[n for n in SPARTEN_WISSEN if q.lower() in n.lower()]
    wahl=st.selectbox("Sparte wählen", namen) if namen else None
    cols=st.columns(3)
    for i,s in enumerate(namen):
        cols[i%3].metric(s, "geprüft" if s=="Jura" else "in Vorbereitung")
    if wahl:
        d=SPARTEN_WISSEN[wahl]
        st.markdown(f"### {wahl}")
        st.write(d["zweck"]); st.info(d["status"])
        st.write("**Wissensbausteine:**")
        for b in d["bausteine"]: st.write("- "+b)
        st.write("**Offizielle Quellenarten:** "+d["quellen"])
        st.write("**Offene Punkte:**")
        for o in d["offen"]: st.write("- "+o)
        st.caption("Gate: keine echten Daten an externe APIs. Keine Beratung, nur Information.")

with tab3:
    st.subheader("Dokumenten-Prüfer (heuristisch, keine Rechtsberatung)")
    text=st.text_area("Dokumententext einfügen", height=260)
    if st.button("Prüfen"):
        checks={
            "Aktenzeichen/Geschäftsnummer": bool(re.search(r"\b\d+\s*(?:Js|Gs|K|O|AR|BvR)\s*\d+/\d+", text)),
            "Datum": bool(re.search(r"\b\d{1,2}\.\d{1,2}\.\d{4}\b", text)),
            "Behörde/Gericht": bool(re.search(r"Gericht|Staatsanwaltschaft|Behörde|Amt|Senat|Kammer", text)),
            "Rechtsgrundlage (§/Art.)": bool(re.search(r"§|Art\.", text)),
            "Rechtsbehelf": bool(re.search(r"Beschwerde|Widerspruch|Rechtsbehelf|Klage", text, re.I)),
            "Unterschrift/gez.": bool(re.search(r"gez\.|Unterschrift|ausgefertigt", text, re.I)),
        }
        score=round(100*sum(checks.values())/len(checks))
        st.metric("Vollständigkeit heuristisch", f"{score}%")
        for k,v in checks.items(): st.write(("✅ " if v else "❌ ")+k)
        st.caption("Fehlt heißt: im eingefügten Text nicht gefunden, nicht automatisch falsch. Original/Akte entscheidet.")
