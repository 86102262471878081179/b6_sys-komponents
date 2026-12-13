"""Ein lesender b6_sys-Dienstkern, nur Standardbibliothek.

FastAPI und MCP-stdio sind duenne Adapter hierauf. Kein Deploy, deshalb
sind oeffentliche Endpunkte ausdruecklich None.
"""
from __future__ import annotations
import json
from collections import Counter
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
MAX_LIMIT=100

class KernFehler(ValueError): pass

class B6Kern:
    def __init__(self, root=ROOT):
        self.root=Path(root)
        self.entries=json.loads((self.root/"registry/clean_registry.json").read_text(encoding="utf-8"))["entries"]
        self.evidenz=json.loads((self.root/"registry/komponenten_evidenz.json").read_text(encoding="utf-8"))
    def health(self): return {"status":"ok","service":"b6_sys-komponents","read_only":True,
                              "deploy_endpoints":{"rest":None,"mcp_http":None}}
    def status(self):
        return {"registry_eintraege":len(self.entries),
                "registry_status":dict(Counter(e["status"] for e in self.entries)),
                "registry_codebindungen":len(self.evidenz["registry_bindings"]),
                "belegte_komponenten":sum(c["status"]=="real" for c in self.evidenz["components"]),
                "deploy_endpoints":{"rest":None,"mcp_http":None}}
    def search(self, query="", ring=None, status=None, type=None, limit=20):
        if not isinstance(query,str) or len(query)>200: raise KernFehler("query: String bis 200 Zeichen")
        if not isinstance(limit,int) or isinstance(limit,bool) or not 1<=limit<=MAX_LIMIT:
            raise KernFehler(f"limit: 1 bis {MAX_LIMIT}")
        q=query.casefold().strip(); out=[]
        for e in self.entries:
            if ring is not None and e["ring"]!=str(ring): continue
            if status is not None and e["status"]!=status: continue
            if type is not None and e["type"]!=type: continue
            if q and q not in " ".join(str(e.get(k,"")) for k in ("id","name","domain")).casefold(): continue
            out.append(e)
        return {"total":len(out),"entries":out[:limit]}
    def entry(self, entry_id):
        if not isinstance(entry_id,str) or len(entry_id)>80: raise KernFehler("ungueltige ID")
        for e in self.entries:
            if e["id"]==entry_id: return e
        raise KernFehler("Eintrag nicht gefunden")
    def rings(self): return {"rings":dict(sorted(Counter(e["ring"] for e in self.entries).items()))}
    def components(self): return self.evidenz

TOOLS={
 "b6_health":lambda k,a:k.health(), "b6_status":lambda k,a:k.status(),
 "b6_registry_search":lambda k,a:k.search(**a),
 "b6_registry_entry":lambda k,a:k.entry(a.get("id")),
 "b6_rings":lambda k,a:k.rings(), "b6_components":lambda k,a:k.components()}

def handle_jsonrpc(req, kern=None):
    """JSON-RPC-2.0-Teilmenge fuer MCP initialize/ping/tools; kein SDK."""
    k=kern or B6Kern(); rid=req.get("id") if isinstance(req,dict) else None
    def err(code,msg): return {"jsonrpc":"2.0","id":rid,"error":{"code":code,"message":msg}}
    if not isinstance(req,dict) or req.get("jsonrpc")!="2.0" or not isinstance(req.get("method"),str):
        return err(-32600,"Invalid Request")
    method,params=req["method"],req.get("params") or {}
    if not isinstance(params,dict): return err(-32602,"params muss Objekt sein")
    try:
        if method=="initialize":
            result={"protocolVersion":params.get("protocolVersion","2025-03-26"),
                    "capabilities":{"tools":{}},"serverInfo":{"name":"b6_sys","version":"0.1.0"}}
        elif method=="ping": result={}
        elif method=="tools/list":
            result={"tools":[{"name":n,"description":"Lesender b6_sys-Kern","inputSchema":{"type":"object"}} for n in TOOLS]}
        elif method=="tools/call":
            name,args=params.get("name"),params.get("arguments") or {}
            if name not in TOOLS or not isinstance(args,dict): return err(-32602,"unbekanntes Werkzeug oder Argumente")
            data=TOOLS[name](k,args)
            result={"content":[{"type":"text","text":json.dumps(data,ensure_ascii=False)}],"structuredContent":data}
        else: return err(-32601,"Method not found")
    except (KernFehler,TypeError) as e: return err(-32602,str(e))
    return {"jsonrpc":"2.0","id":rid,"result":result}
