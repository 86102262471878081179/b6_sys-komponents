"""MCP-stdio-Adapter ohne SDK: eine JSON-RPC-Nachricht je Zeile.

Nur die in api.kern getestete Teilmenge initialize/ping/tools.
Notifications ohne id werden nicht beantwortet.
"""
import json, sys
from api.kern import B6Kern, handle_jsonrpc

def main():
    kern=B6Kern()
    for line in sys.stdin:
        if not line.strip(): continue
        try: req=json.loads(line)
        except json.JSONDecodeError:
            print(json.dumps({"jsonrpc":"2.0","id":None,"error":{"code":-32700,"message":"Parse error"}}),flush=True); continue
        if isinstance(req,dict) and "id" not in req: continue
        print(json.dumps(handle_jsonrpc(req,kern),ensure_ascii=False),flush=True)

if __name__=="__main__": main()
