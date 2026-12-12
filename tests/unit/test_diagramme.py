import importlib.util
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location(
    "pruefe_diagramme", ROOT / "tools" / "pruefe_diagramme.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

DATEIEN = sorted(mod.PFLICHT)


def text(name):
    return (mod.DIAGRAMM_DIR / name).read_text(encoding="utf-8")


class DiagrammTests(unittest.TestCase):
    def test_genau_vier_karten(self):
        self.assertEqual(
            [d.name for d in sorted(mod.DIAGRAMM_DIR.glob("*.mmd"))], DATEIEN)

    def test_struktur_jeder_karte(self):
        # Kopf, Balancen, subgraph/end, definierte Endpunkte,
        # Pflichtknoten, keine Claims/Testzahl/Secrets.
        for name in DATEIEN:
            with self.subTest(name=name):
                self.assertEqual(mod.pruefe_text(name, text(name)), [])

    def test_pflichtknoten_je_karte(self):
        for name, pflicht in mod.PFLICHT.items():
            for knoten in pflicht:
                with self.subTest(name=name, knoten=knoten):
                    self.assertIn(knoten, text(name))

    def test_bloecke_identisch_zu_mmd(self):
        markdown = mod.DIAGRAMME_MD.read_text(encoding="utf-8")
        self.assertEqual(mod.mermaid_bloecke(markdown),
                         [text(n) for n in DATEIEN])

    def test_gesamtpruefung_und_lesart(self):
        self.assertEqual(mod.pruefe_alles(), [])
        markdown = mod.DIAGRAMME_MD.read_text(encoding="utf-8")
        self.assertIn("kein Render-Beweis", markdown)
        self.assertIn("SVG/PNG gibt", markdown)

    def test_keine_testzahl_und_keine_verbotenen_begriffe(self):
        alle = [text(n) for n in DATEIEN]
        alle.append(mod.DIAGRAMME_MD.read_text(encoding="utf-8"))
        for inhalt in alle:
            self.assertIsNone(mod.TESTZAHL.search(inhalt))
            for wort in mod.VERBOTEN:
                self.assertNotIn(wort, inhalt.lower())

    def test_deploy_bleibt_ehrlich_und_neutral(self):
        deploy = text("03_deploy.mmd")
        self.assertIn("alter Backend-Service (live, Quelle)", deploy)
        self.assertIn("nicht deployt", deploy)
        self.assertIn("nicht gepusht", deploy)
        self.assertIn("fehlgeschlagen", deploy)
        self.assertIn("suspendiert", deploy)

    def test_pruefer_faengt_fehler(self):
        gut = text("04_pruefablauf.mmd")
        faelle = {
            "kopf": gut.replace("flowchart TD", "graph TD", 1),
            "klammer": gut.replace('FRAGE["', 'FRAGE["(', 1),
            "end": gut.replace("\n  end\n", "\n", 1),
            "endpunkt": gut + "  FRAGE --> GIBT_ES_NICHT\n",
            "claim": gut + f'  EXTRA["{mod.VERBOTEN[0]}"]\n',
            "testzahl": gut + f'  EXTRA["{9} Tests grün"]\n',
            "pflicht": gut.replace("Steelman", "Rolle"),
        }
        for fall, kaputt in faelle.items():
            with self.subTest(fall=fall):
                self.assertTrue(mod.pruefe_text("04_pruefablauf.mmd", kaputt))

    def test_werkzeug_cli(self):
        lauf = subprocess.run(
            [sys.executable, "-B", str(ROOT / "tools" / "pruefe_diagramme.py")],
            capture_output=True, text=True, timeout=30)
        self.assertEqual(lauf.returncode, 0, lauf.stdout + lauf.stderr)
        self.assertIn("Kein Parser-", lauf.stdout)


if __name__ == "__main__":
    unittest.main()
