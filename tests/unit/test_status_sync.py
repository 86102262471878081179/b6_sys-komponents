"""Statusquelle gegen Registry, Teststand und aktuelle Texte pruefen."""
import json
import re
import unittest
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATUS = json.loads((ROOT / "status.json").read_text(encoding="utf-8"))
AKTUELL = ["README.md", "index.html", "docs/ARCHITEKTUR.md",
           "docs/WEBADOR_TEXT.md", "docs/RELEASE_ENTWURF.md",
           "sparten/05_oberflaeche/streamlit_architektur.py",
           "sparten/05_oberflaeche/app_logik.py"]


def text(name):
    return (ROOT / name).read_text(encoding="utf-8")


class StatusSyncTests(unittest.TestCase):
    def test_registry_zahlen_stimmen(self):
        reg = json.loads(text("registry/clean_registry.json"))
        e = reg["entries"]
        s = STATUS["registry"]
        self.assertEqual(len(e), s["eintraege"])
        self.assertEqual(Counter(x["type"] for x in e)["entity"], s["entitaeten"])
        self.assertEqual(Counter(x["status"] for x in e)["dokumentiert"], s["dokumentiert"])
        self.assertEqual(Counter(x["status"] for x in e)["geplant"], s["geplant"])

    def test_unit_testzahl_ist_der_echte_bestand(self):
        suite = unittest.TestLoader().discover(str(ROOT / "tests/unit"))
        self.assertEqual(suite.countTestCases(), STATUS["tests"]["python_unit"])

    def test_texte_nennen_nur_die_status_testzahl(self):
        n = str(STATUS["tests"]["python_unit"])
        for name in AKTUELL:
            t = text(name)
            self.assertNotIn("__UNIT_TESTS__", t, name)
            for zahl in re.findall(r"(\d+) (?:Unit-Tests|Tests grün|Tests,|Tests\))", t):
                self.assertEqual(zahl, n, name)
        for name in AKTUELL[:4]:
            self.assertIn(n, text(name), name)
        self.assertIn(f"<b>{n}</b>", text("index.html"))

    def test_nur_neue_projekt_email(self):
        mail = STATUS["kontakt_email"]
        self.assertEqual(mail, "deca.omni.allianz@gmail.com")
        gefunden = set()
        for p in ROOT.rglob("*"):
            if p.is_file() and "__pycache__" not in p.parts and p.suffix in {
                    ".md", ".html", ".json", ".py", ".js", ".txt", ".yml", ".toml"}:
                gefunden |= set(re.findall(
                    r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}",
                    p.read_text(encoding="utf-8", errors="ignore")))
        self.assertEqual(gefunden, {mail})
        for name in ("README.md", "PRIVACY.md", "SECURITY.md",
                     "docs/WEBADOR_TEXT.md", "index.html"):
            self.assertIn(mail, text(name), name)

    def test_fastapi_und_links_ehrlich(self):
        for name in AKTUELL:
            t = text(name)
            self.assertNotIn("nur Syntax", t, name)
            self.assertNotIn("nicht laufzeitgetestet", t, name)
        self.assertIn("in-process", STATUS["komponenten"]["fastapi_http"])
        self.assertIn("live", STATUS["komponenten"]["streamlit_app"])
        self.assertNotIn("nicht deployt", STATUS["komponenten"]["streamlit_app"])
        self.assertIn("nicht deployt", STATUS["komponenten"]["fastapi_http"])
        self.assertEqual(STATUS["links"]["streamlit"], "https://xrsql5e6gy8yu8yappfgymc.streamlit.app/")
        self.assertIn("Streamlit live", text("index.html"))
        self.assertIn(STATUS["links"]["streamlit"], text("index.html"))
        for url in STATUS["links"].values():
            self.assertTrue(url.startswith("https://"))


if __name__ == "__main__":
    unittest.main()
