"""Gemeinsame Status-/Evidenzquelle aus Registry, Evidenz und Testdateien erzeugen."""
from __future__ import annotations
import ast, json, re
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]

def _py_tests(folder):
    n=0
    for p in sorted((ROOT/folder).glob("test_*.py")):
        tree=ast.parse(p.read_text(encoding="utf-8"))
        n+=sum(isinstance(x,(ast.FunctionDef,ast.AsyncFunctionDef)) and x.name.startswith("test_") for x in ast.walk(tree))
    return n

def build():
    base=json.loads((ROOT/"status.json").read_text(encoding="utf-8"))
    entries=json.loads((ROOT/"registry/clean_registry.json").read_text(encoding="utf-8"))["entries"]
    ev=json.loads((ROOT/"registry/komponenten_evidenz.json").read_text(encoding="utf-8"))
    base["schema"]="b6.status_erweitert.v1"
    base["registry"]={"eintraege":len(entries),
      "entitaeten":Counter(e["type"] for e in entries)["entity"],
      "notebooks":Counter(e["type"] for e in entries)["notebook"],
      "dokumentiert":Counter(e["status"] for e in entries)["dokumentiert"],
      "geplant":Counter(e["status"] for e in entries)["geplant"],
      "real_ohne_code_beleg":Counter(e["status"] for e in entries).get("real",0),
      "codebindungen":len(ev["registry_bindings"])}
    base["tests"]={"python_unit":_py_tests("tests/unit"),
      "fastapi_http_in_process":_py_tests("tests/integration"),
      "javascript":len(re.findall(r"(?m)^test\(", (ROOT/"tests/js/logik.test.js").read_text(encoding="utf-8")))}
    base["erweiterung"]={"belegte_komponenten":sum(c["status"]=="real" for c in ev["components"]),
      "komponenten":ev["components"],"dokumenten_eingang":"lokal, getestet",
      "dienstkern":"lesend, getestet","deploy_endpoints":{"rest":None,"mcp_http":None}}
    return base

if __name__=="__main__":
    out=ROOT/"status_erweitert.json"
    out.write_text(json.dumps(build(),ensure_ascii=False,indent=1,sort_keys=True)+"\n",encoding="utf-8")
    print(out.name)
