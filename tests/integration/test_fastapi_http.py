"""HTTP-Integrationstests fuer api/app.py, in-process mit dem TestClient.

Getrennt von tests/unit: Die Unit-Tests bleiben reine Standardbibliothek
und laufen ohne FastAPI. Diese Datei braucht die Testabhaengigkeiten aus
api/requirements-test.txt (FastAPI plus httpx nur fuer den TestClient;
httpx ist kein Laufzeitbedarf der API). Fehlen sie, ueberspringen sich
alle Tests hier sichtbar (skip), statt einen Erfolg vorzutaueschen.

Aus dem Repo-Root, mit installierten Testabhaengigkeiten:
    python -B -m unittest discover -s tests/integration -v

Kein Port, kein Netzwerkdienst, kein uvicorn-Start, keine Secrets:
FastAPI TestClient laeuft in-process. Bewiesen wird damit nur die
HTTP-Schicht im Prozess, kein Serverbetrieb und kein Deploy.

Bekannte Warnung (Lauf 2026-12-12, Starlette 1.10.0):
StarletteDeprecationWarning, httpx mit starlette.testclient sei
deprecated, man solle httpx2 installieren. Getestet ist hier httpx;
httpx2 wird erst uebernommen, wenn es in einem eigenen Lauf gruen war.
"""
import importlib.util
import os
import sys
import unittest
from pathlib import Path

HAVE = all(importlib.util.find_spec(m) for m in ("fastapi", "pydantic", "httpx"))
ROOT = Path(__file__).resolve().parents[2]


@unittest.skipUnless(HAVE, "fastapi/pydantic/httpx nicht installiert - HTTP nicht getestet")
class FastApiHttpTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        sys.path.insert(0, str(ROOT))
        # Unkonfigurierte Kette und enge Standard-CORS-Liste testen,
        # unabhaengig von der Umgebung des Aufrufers.
        os.environ.pop("B6_CHAIN_PATH", None)
        os.environ.pop("B6_CORS_ORIGINS", None)
        from fastapi.testclient import TestClient
        from api.app import app
        cls.client = TestClient(app)

    def test_health(self):
        r = self.client.get("/health")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["status"], "ok")

    def test_policy_deny_allow_review(self):
        cases = {"publish_secrets_publicly": "deny",
                 "build_document_index": "allow",
                 "unbekannte_aktion_xyz": "review"}
        for action, expected in cases.items():
            r = self.client.post("/policy/check", json={"action": action})
            self.assertEqual(r.status_code, 200, action)
            self.assertEqual(r.json()["outcome"], expected, action)

    def test_policy_validation(self):
        self.assertEqual(self.client.post("/policy/check", json={"action": ""}).status_code, 422)
        # Nur Leerzeichen: Pydantic laesst es durch, Engine wirft ValueError -> 422
        self.assertEqual(self.client.post("/policy/check", json={"action": "   "}).status_code, 422)

    def test_hash(self):
        r = self.client.post("/hash", json={"text": "b6_sys"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.json()["sha3_512"]), 128)
        too_long = self.client.post("/hash", json={"text": "x" * 100_001})
        self.assertEqual(too_long.status_code, 422)

    def test_chain_unconfigured(self):
        r = self.client.get("/chain/verify")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json(), {"configured": False, "valid": None})


if __name__ == "__main__":
    unittest.main()
