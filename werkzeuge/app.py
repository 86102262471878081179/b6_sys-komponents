import hashlib, re
from datetime import date
import streamlit as st

st.set_page_config(page_title="B6 Werkzeuge", page_icon="🔮", layout="wide")
st.title("🔮 B6 Werkzeuge")
st.caption("Wir beraten nicht. Wir entscheiden nichts. Wir informieren. Alle Verarbeitung lokal in dieser Sitzung, keine externe KI.")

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

SPARTEN=["Jura (geprüft)","Medizin","Inkasso","Crypto Security","Finanzwesen","Behördenwesen","Arbeit & Organisationspsychologie","Psychologie","Pharma","Krankenkasse","Rente","KI Know How","Wohnen/Miete","Arbeit","Bildung","Familie/Kinder","Senioren","Verkehr","Energie","Umwelt","Verbraucherschutz","Digitalisierung","Versicherung","Steuern","Teilhabe/Behinderung","Physik","Chemie","Labor","Polizei","Rettungsdienst","Feuerwehr"]
with tab2:
    st.subheader("Bürgerplattform Sparten-Cockpit")
    q=st.text_input("Sparte suchen")
    shown=[s for s in SPARTEN if q.lower() in s.lower()]
    cols=st.columns(3)
    for i,s in enumerate(shown):
        cols[i%3].metric(s, "geprüft" if "geprüft" in s else "in Vorbereitung")
    st.info("Jura: 38 Quellen, 33 Rechtsstände geklärt, 5 offen, 253 Normen. Andere Sparten erst nach Quellen/Register/Prüfung freigeben.")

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
