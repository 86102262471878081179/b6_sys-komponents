import copy, hashlib, importlib.util, json, sys, tempfile, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]; sys.path.insert(0,str(ROOT))
from api.kern import B6Kern, KernFehler, handle_jsonrpc
def load(name,path):
    s=importlib.util.spec_from_file_location(name,ROOT/path); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
EV=load("pruefe_evidenz","tools/pruefe_evidenz.py")
ING=load("dokumenten_eingang","sparten/02_dokumente/dokumenten_eingang.py")
GEN=load("generiere_status","tools/generiere_status.py")
class T(unittest.TestCase):
    def test_evidenz_gueltig(self): self.assertEqual(EV.validate(),[])
    def test_evidenz_fehlender_pfad(self):
        d=json.loads((ROOT/"registry/komponenten_evidenz.json").read_text()); d=copy.deepcopy(d)
        d["components"][0]["code"]="gibt/es/nicht.py"; self.assertTrue(EV.validate(d))
        d["components"][0]["test_names"]=["test_fehlt_xyz"]; self.assertTrue(any("fehlt" in e for e in EV.validate(d)))
    def test_keine_kuenstliche_registry_bindung(self):
        d=json.loads((ROOT/"registry/komponenten_evidenz.json").read_text())
        self.assertEqual(d["registry_bindings"],[]); self.assertGreaterEqual(len(d["components"]),8)
    def test_ingest_hashes_und_keine_inhalte(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/"neutral.txt"; p.write_bytes(b"alpha\n"); m=ING.inspect_file(p)
            self.assertEqual(m["sha256"],hashlib.sha256(b"alpha\n").hexdigest())
            self.assertEqual(len(m["sha3_512"]),128); self.assertNotIn("alpha",json.dumps(m)); self.assertNotIn("neutral",json.dumps(m))
            self.assertEqual(p.read_bytes(),b"alpha\n")
    def test_ingest_duplikat(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/"a.txt"; p.write_text("x"); led=Path(t)/"l.json"
            self.assertFalse(ING.record_file(p,led)["duplikat"]); self.assertTrue(ING.record_file(p,led)["duplikat"])
            self.assertEqual(len(json.loads(led.read_text())["records"]),1)
    def test_ingest_mismatch_quarantaene(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/"a.pdf"; p.write_bytes(b"\x89PNG\r\n\x1a\nrest"); m=ING.inspect_file(p)
            self.assertTrue(m["quarantaene"]); self.assertIn("endung_magic_mismatch",m["gruende"])
    def test_ingest_leer_und_zu_gross(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/"a.txt"; p.write_bytes(b""); self.assertIn("leer",ING.inspect_file(p)["gruende"])
            p.write_bytes(b"1234"); self.assertIn("zu_gross",ING.inspect_file(p,max_bytes=3)["gruende"])
    def test_kern_health_status_null_endpunkte(self):
        k=B6Kern(); self.assertEqual(k.health()["deploy_endpoints"],{"rest":None,"mcp_http":None})
        self.assertEqual(k.status()["registry_eintraege"],114)
    def test_kern_suche_und_limits(self):
        k=B6Kern(); self.assertEqual(k.search("ent-0000")["total"],1)
        self.assertEqual(len(k.search(limit=3)["entries"]),3); self.assertEqual(k.search(status="geplant",limit=100)["total"],16)
    def test_kern_eintrag_ringe_komponenten(self):
        k=B6Kern(); self.assertEqual(k.entry("ENT-0000")["id"],"ENT-0000")
        self.assertEqual(sum(k.rings()["rings"].values()),114); self.assertTrue(k.components()["components"])
    def test_kern_fehler(self):
        k=B6Kern()
        for f in (lambda:k.search(limit=0),lambda:k.search(limit=101),lambda:k.search("x"*201),lambda:k.entry("NOPE")):
            with self.assertRaises(KernFehler): f()
    def test_jsonrpc_tools(self):
        r=handle_jsonrpc({"jsonrpc":"2.0","id":1,"method":"tools/list"}); self.assertEqual(len(r["result"]["tools"]),6)
        r=handle_jsonrpc({"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"b6_status","arguments":{}}})
        self.assertEqual(r["result"]["structuredContent"]["registry_eintraege"],114)
    def test_jsonrpc_fehler_und_initialize(self):
        self.assertEqual(handle_jsonrpc({"x":1})["error"]["code"],-32600)
        self.assertEqual(handle_jsonrpc({"jsonrpc":"2.0","id":1,"method":"nope"})["error"]["code"],-32601)
        self.assertIn("serverInfo",handle_jsonrpc({"jsonrpc":"2.0","id":1,"method":"initialize"})["result"])
    def test_generierte_statusquelle(self):
        built=GEN.build(); saved=json.loads((ROOT/"status_erweitert.json").read_text())
        self.assertEqual(built,saved); self.assertEqual(saved["registry"]["codebindungen"],0)
        L=load("b6_app_logik_erw","sparten/05_oberflaeche/app_logik.py")
        self.assertEqual(L.load_status_erweitert(),saved)
if __name__=="__main__": unittest.main()
