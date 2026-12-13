"""Lokaler Dokumenten-Eingang: nur Metadaten, kein Inhalt, kein Dateiname.

Hash ist kein Beweis fuer Echtheit oder Inhalt. Magic-Erkennung deckt nur
wenige Formate ab; Unbekanntes wird nicht als sicher behauptet.
"""
from __future__ import annotations
import argparse, hashlib, json, mimetypes, os, tempfile
from pathlib import Path

MAGIC=[(b"%PDF-","application/pdf"),(b"\x89PNG\r\n\x1a\n","image/png"),
       (b"\xff\xd8\xff","image/jpeg"),(b"PK\x03\x04","application/zip"),
       (b"GIF8","image/gif")]
MAX_BYTES=100_000_000

def _magic(head):
    for sig,mime in MAGIC:
        if head.startswith(sig): return mime
    s=head.lstrip()
    if s.startswith(b"<?xml"): return "application/xml"
    if s[:1] in (b"{",b"["): return "application/json"
    try:
        head.decode("utf-8"); return "text/plain"
    except UnicodeDecodeError: return None

def _ledger(path):
    if not path or not Path(path).exists(): return {"records":[]}
    d=json.loads(Path(path).read_text(encoding="utf-8"))
    if not isinstance(d.get("records"),list): raise ValueError("Ledger ohne records-Liste")
    return d

def inspect_file(path, ledger_path=None, max_bytes=MAX_BYTES):
    p=Path(path)
    if not p.is_file(): raise FileNotFoundError("Datei nicht gefunden")
    size=p.stat().st_size
    h256,h3,head=hashlib.sha256(),hashlib.sha3_512(),b""
    with p.open("rb") as f:
        while chunk:=f.read(1024*1024):
            if not head: head=chunk[:512]
            h256.update(chunk); h3.update(chunk)
    ext=p.suffix.lower()
    guessed=mimetypes.guess_type("x"+ext)[0] if ext else None
    magic=_magic(head) if size else None
    reasons=[]
    if size==0: reasons.append("leer")
    if size>max_bytes: reasons.append("zu_gross")
    # ZIP-Container (docx/epub) nicht faelschlich als Mismatch werten.
    if guessed and magic and guessed!=magic and magic!="application/zip" and not (guessed.startswith("text/") and magic=="text/plain"):
        reasons.append("endung_magic_mismatch")
    if size and magic is None: reasons.append("format_unbekannt")
    sha=h256.hexdigest()
    duplicate=any(r.get("sha256")==sha for r in _ledger(ledger_path)["records"])
    return {"sha256":sha,"sha3_512":h3.hexdigest(),"bytes":size,"endung":ext or None,
            "mime_endung":guessed,"mime_magic":magic,"duplikat":duplicate,
            "quarantaene":bool(reasons),"gruende":reasons}

def record_file(path, ledger_path, max_bytes=MAX_BYTES):
    meta=inspect_file(path,ledger_path,max_bytes)
    if not meta["duplikat"]:
        data=_ledger(ledger_path); data["records"].append(meta)
        target=Path(ledger_path); target.parent.mkdir(parents=True,exist_ok=True)
        fd,tmp=tempfile.mkstemp(dir=target.parent,suffix=".tmp")
        try:
            with os.fdopen(fd,"w",encoding="utf-8") as f: json.dump(data,f,ensure_ascii=False,indent=1)
            os.replace(tmp,target)
        finally:
            if os.path.exists(tmp): os.unlink(tmp)
    return meta

if __name__=="__main__":
    a=argparse.ArgumentParser(); a.add_argument("datei"); a.add_argument("--ledger")
    x=a.parse_args()
    print(json.dumps(record_file(x.datei,x.ledger) if x.ledger else inspect_file(x.datei),ensure_ascii=False))
