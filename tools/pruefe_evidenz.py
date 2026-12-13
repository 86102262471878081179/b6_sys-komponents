"""Evidenzdatei gegen echte Code-/Testpfade und Testnamen pruefen."""
from __future__ import annotations
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def validate(data=None, root=ROOT):
    root = Path(root)
    if data is None:
        data = json.loads((root/"registry/komponenten_evidenz.json").read_text(encoding="utf-8"))
    errors=[]
    registry=json.loads((root/"registry/clean_registry.json").read_text(encoding="utf-8"))
    ids={e["id"] for e in registry["entries"]}
    seen=set()
    for c in data.get("components",[]):
        cid=c.get("id","?")
        if cid in seen: errors.append(f"{cid}: doppelte ID")
        seen.add(cid)
        if c.get("status")=="real":
            for key in ("code","tests"):
                p=root/str(c.get(key,""))
                if not c.get(key) or not p.is_file(): errors.append(f"{cid}: {key}-Pfad fehlt")
            tp=root/str(c.get("tests",""))
            text=tp.read_text(encoding="utf-8") if tp.is_file() else ""
            if not c.get("test_names"): errors.append(f"{cid}: keine Testnamen")
            for name in c.get("test_names",[]):
                if f"def {name}(" not in text: errors.append(f"{cid}: Test {name} fehlt")
    for b in data.get("registry_bindings",[]):
        if b.get("registry_id") not in ids: errors.append("Bindung an unbekannte Registry-ID")
        if b.get("component_id") not in seen: errors.append("Bindung an unbekannte Komponente")
    return errors

if __name__=="__main__":
    errs=validate()
    print("Evidenz gueltig" if not errs else "\n".join(errs))
    raise SystemExit(1 if errs else 0)
