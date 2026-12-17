"""Link-Waechter Jura-Modul: HEAD-Pruefung, Drift melden, nichts raten."""
import json, os, urllib.request, urllib.error
BASE=os.path.dirname(os.path.abspath(__file__))
def load_links(path=None):
    with open(path or os.path.join(BASE,"links.json"),encoding="utf-8") as f:
        return json.load(f)["links"]
def check_link(url, opener=None):
    req=urllib.request.Request(url,method="HEAD",headers={"User-Agent":"B6-Link-Waechter"})
    try:
        resp=(opener or urllib.request.urlopen)(req,timeout=15)
        return getattr(resp,"status",200)
    except urllib.error.HTTPError as e:
        return e.code
    except Exception:
        return 0
def main():
    links=load_links(); bad=[]
    for l in links:
        code=check_link(l["url"]); print(l["code"],code,l["url"])
        if code!=200: bad.append((l["code"],code))
    print("OK keine Drift" if not bad else f"DRIFT {bad}")
    return 0 if not bad else 1
if __name__=="__main__":
    raise SystemExit(main())
