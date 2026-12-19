import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from colab_register_zelle import lade_lexikon, sprich

base = pathlib.Path(__file__).parent
lex = json.loads((base / "lexicon.json").read_text(encoding="utf-8"))
stil = json.loads((base / "stil.json").read_text(encoding="utf-8"))
eintraege = lade_lexikon(str(base / "lexicon.json"))

def test_eintraege_vollstaendig():
    assert len(lex["eintraege"]) >= 30
    for e in lex["eintraege"]:
        for feld in ("schreibform", "aussprache", "ipa", "betonung", "tts", "stilregel", "verboten"):
            assert e[feld], (e, feld)

def test_kanon():
    formen = {e["schreibform"] for e in lex["eintraege"]}
    for pflicht in ("Cybrrø", "Cybrraria", "Blacky", "Madame Muse", "Dampfsperre", "qeS", "SGB VIII"):
        assert pflicht in formen

def test_sprich():
    out = sprich("Cybrrø, Madame Muse, qeS, B6_COLAB_START", eintraege)
    assert "Zübro" in out and "Madamm Mühs" in out
    assert "qualifizierte elektronische Signatur" in out
    assert "B sechs Kolab Start" in out
    assert "Cybrrø" not in out

def test_sprich_laengster_treffer():
    out = sprich("Chef, Lagebericht: Lage", eintraege)
    assert out.startswith("Chef, Lagebericht:")

def test_stil():
    assert stil["chef_lagebericht"]["beginn"] == "Chef, Lagebericht:"
    assert stil["namensregel"]["zweifel"] == "EXTERN"
    assert "BELEG" in stil["kategorien"]

if __name__ == "__main__":
    for name, fn in sorted(dict(globals()).items()):
        if name.startswith("test_"):
            fn(); print("OK", name)
    print("Alle Tests grün:", len(lex["eintraege"]), "Einträge")
