# B6 Lexica Register-Zelle für Colab (erste Zellen nach Namenskopf)
# Lädt lexicon.json lokal oder aus GitHub raw, stellt sprich(text) bereit.
# Keine echten Personennamen/Aktenzeichen in diesem Package.
import json, pathlib, re, urllib.request

LEXICON_URL = "https://raw.githubusercontent.com/86102262471878081179/b6_sys-komponents/main/b6-lexica-sprache/lexicon.json"

def lade_lexikon(pfad=None):
    if pfad and pathlib.Path(pfad).exists():
        daten = json.loads(pathlib.Path(pfad).read_text(encoding="utf-8"))
    elif pathlib.Path("lexicon.json").exists():
        daten = json.loads(pathlib.Path("lexicon.json").read_text(encoding="utf-8"))
    else:
        with urllib.request.urlopen(LEXICON_URL, timeout=15) as r:
            daten = json.loads(r.read().decode("utf-8"))
    eintraege = sorted(daten["eintraege"], key=lambda e: -len(e["schreibform"]))
    return eintraege

EINTRAEGE = []

def sprich(text, eintraege=None):
    """Schreibform -> TTS-Ersatzschreibung, längste Treffer zuerst."""
    eintraege = eintraege if eintraege is not None else EINTRAEGE
    out = text
    for e in eintraege:
        muster = re.escape(e["schreibform"])
        out = re.sub(muster, e["tts"], out)
    return out

if __name__ == "__main__":
    EINTRAEGE = lade_lexikon()
    probe = "Chef, Lagebericht: Cybrrø und Madame Muse, qeS nach StPO, B6_COLAB_START meldet sich."
    print(probe)
    print(sprich(probe))
