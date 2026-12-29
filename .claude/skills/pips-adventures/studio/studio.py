"""Pip studio review ledger. Stdlib only, no publishing, networking or paid calls."""
from __future__ import annotations
import argparse, hashlib, html, json, os, re, sys, tempfile
from pathlib import Path

GATES=("story","fact","casting","storyboard","motion","audio","export","independent","owner")
HEX=re.compile(r"^[0-9a-f]{64}$")
SLUG=re.compile(r"^[a-z0-9][a-z0-9-]{0,79}$")
def sha(p:Path)->str:
    with p.open("rb") as f:
        h=hashlib.sha256()
        for block in iter(lambda:f.read(1024*1024),b""): h.update(block)
    return h.hexdigest()
def read(p): return json.loads(Path(p).read_text())
def write(p,obj):
    p=Path(p); p.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(prefix=".studio-",dir=p.parent)
    try:
        with os.fdopen(fd,"w") as f: json.dump(obj,f,indent=2,ensure_ascii=False);f.write("\n")
        os.replace(tmp,p)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)
def inside(root,p):
    candidate=(root/p).resolve()
    if not candidate.is_relative_to(root.resolve()): raise ValueError("artifact leaves private workspace")
    if not candidate.is_file(): raise ValueError(f"missing artifact: {p}")
    return candidate
def istext(v):return isinstance(v,str) and bool(v.strip())
def template(slug,title,day):
    return {"schema":2,"slug":slug,"title":title,"day":day,"revision":1,"status":"draft",
            "premise":"","share_reason":"","cast":[],"story_beats":[],"fact":None,"shots":[],
            "voice_candidates":{},"voice_locks":{},"gate":{k:None for k in GATES},
            "media":None,"feedback":[],"paid_cents":0,"publication":"never_automatic"}
def fingerprint(d):
    # Bind every gate to creative content, including cast settings, not mutable review records.
    fields={k:d.get(k) for k in ("schema","slug","title","day","revision","builder","premise","share_reason","cast","story_beats","fact","shots","voice_candidates","voice_locks","script")}
    return hashlib.sha256(json.dumps(fields,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
def check(d,root,canon=None):
    issues=[]
    def need(c,t):
        if not c: issues.append(t)
    need(d.get("schema")==2,"schema must be 2")
    need(isinstance(d.get("slug"),str) and bool(SLUG.fullmatch(d["slug"])),"invalid slug")
    need(d.get("paid_cents")==0,"no paid spend authorized")
    need(d.get("publication")=="never_automatic","never automatic publication")
    need(istext(d.get("builder")),"builder identity required")
    need(istext(d.get("title")) and istext(d.get("premise")) and istext(d.get("share_reason")),"title/premise/share reason")
    rev=d.get("revision");need(type(rev) is int and rev>0,"positive integer revision")
    cast=d.get("cast",[]);need(isinstance(cast,list) and bool(cast) and all(istext(c) for c in cast),"cast required")
    if canon is not None and isinstance(cast,list):
        known={c["id"] for c in canon["cast"]}
        need(all(isinstance(c,str) and c in known for c in cast),"cast must use canon ids")
    beats=d.get("story_beats",[])
    need(isinstance(beats,list) and 4<=len(beats)<=10 and all(istext(b.get("change")) and istext(b.get("want")) for b in beats if isinstance(b,dict)) and all(isinstance(b,dict) for b in beats),"4–10 changing story beats with wants")
    fact=d.get("fact"); need(isinstance(fact,dict),"one sourced fact object")
    if isinstance(fact,dict):
        need(istext(fact.get("claim")) and istext(fact.get("scope")) and istext(fact.get("visual")),"fact claim, scope and visual demonstration")
        u=fact.get("source","");need(isinstance(u,str) and u.startswith("https://"),"fact source URL")
    shots=d.get("shots",[]);need(isinstance(shots,list) and bool(shots),"shot plan")
    if isinstance(shots,list):
        prev=0.0
        for i,s in enumerate(shots):
            try:
                a,b=s["start"],s["end"];need(type(a) in (int,float) and type(b) in (int,float) and abs(a-prev)<.001 and b>a,f"shot {i+1}: noncontiguous timing")
                prev=b;need(all(istext(s.get(t)) for t in ("camera","action","reaction","continuity")) ,f"shot {i+1}: blocking/continuity")
            except (KeyError,TypeError,ValueError):issues.append(f"shot {i+1}: malformed")
    return issues
def file_ok(root,entry):
    if not isinstance(entry,dict) or not isinstance(entry.get("sha256"),str) or not HEX.fullmatch(entry["sha256"]):return False
    try:return sha(inside(root,entry.get("path","")))==entry["sha256"]
    except (OSError,ValueError,TypeError):return False
def readiness(d,root,canon=None):
    structure=check(d,root,canon);holds=list(structure);media=d.get("media")
    actual=file_ok(root,media);export_hash=media.get("sha256") if actual else None
    candidates=d.get("voice_candidates",{});locks=d.get("voice_locks",{})
    for c in d.get("cast",[]) if isinstance(d.get("cast"),list) else []:
        if not isinstance(c,str):continue
        lock=locks.get(c) if isinstance(locks,dict) else None
        if (not isinstance(lock,dict) or lock.get("approved_by")!="Isaac" or
            not istext(lock.get("decision")) or not file_ok(root,lock.get("reference")) or
            not istext(lock.get("model")) or not isinstance(lock.get("settings"),dict) or
            lock.get("human_listened") is not True):
            holds.append(f"voice lock missing/unverified: {c}")
    if not actual:holds.append("exact export missing or hash mismatch")
    gates=d.get("gate",{});rev=d.get("revision")
    for g in GATES:
        e=gates.get(g) if isinstance(gates,dict) else None
        if not isinstance(e,dict) or e.get("result")!="pass" or e.get("revision")!=rev or e.get("draft_sha256")!=fingerprint(d) or not istext(e.get("reviewer")) or not file_ok(root,e.get("evidence")):
            holds.append(f"{g}: evidence missing, failed or stale");continue
        if g in ("audio","export","independent","owner") and (not export_hash or e.get("export_sha256")!=export_hash):holds.append(f"{g}: exact export hash not bound")
        if g in ("casting","audio") and e.get("human_listened") is not True:holds.append(f"{g}: human listening required")
        if g=="owner" and e.get("reviewer")!="Isaac":holds.append("owner: explicit Isaac approval required")
        if g=="independent" and e.get("reviewer")==d.get("builder"):holds.append("independent: builder cannot self-approve")
    return {"structural_issues":structure,"holds":holds,"draft_sha256":fingerprint(d),"owner_review_complete":not holds,"may_publish":False,
            "note":"Review ledger only. Scheduler/publication are external, separately approved operations."}
def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__); sub=p.add_subparsers(dest="cmd",required=True)
    q=sub.add_parser("init");q.add_argument("workspace",type=Path);q.add_argument("slug");q.add_argument("title");q.add_argument("--day",type=int)
    for name in ("status","validate","review","board"):
        q=sub.add_parser(name);q.add_argument("manifest",type=Path);q.add_argument("--canon",type=Path,default=Path(__file__).resolve().parent.parent/"series.json")
        if name=="board":q.add_argument("--out",type=Path,required=True)
    q=sub.add_parser("artifact");q.add_argument("workspace",type=Path);q.add_argument("path",type=Path)
    a=p.parse_args(argv)
    try:
        if a.cmd=="init":
            if not SLUG.fullmatch(a.slug):raise ValueError("invalid slug")
            dest=a.workspace.resolve()/a.slug/"manifest.json"
            if dest.exists(): raise ValueError("draft already exists; no overwrite")
            write(dest,template(a.slug,a.title,a.day));print(dest);return 0
        if a.cmd=="artifact":
            x=inside(a.workspace,a.path);print(json.dumps({"path":str(x.relative_to(a.workspace.resolve())),"sha256":sha(x)}));return 0
        d=read(a.manifest);root=a.manifest.resolve().parent;canon=read(a.canon) if a.canon.is_file() else None
        r=readiness(d,root,canon)
        if a.cmd=="board":
            render_board(d,r,a.out);print(a.out);return 0
        print(json.dumps(r,indent=2,ensure_ascii=False))
        return 1 if (a.cmd=="validate" and r["structural_issues"]) or (a.cmd=="review" and r["holds"]) else 0
    except (OSError,ValueError,KeyError,TypeError,json.JSONDecodeError) as e:print(f"studio: {e}",file=sys.stderr); return 2
def render_board(d,r,out):
    esc=html.escape
    gates="".join(f"<li><strong>{esc(g.title())}</strong><span>{'Hold' if any(h.startswith(g+':') for h in r['holds']) else 'Recorded'}</span></li>" for g in GATES)
    beats="".join(f"<li>{esc(b.get('change',''))}</li>" for b in d.get("story_beats",[]) if isinstance(b,dict))
    holds="".join(f"<li>{esc(t)}</li>" for t in r["holds"]) or "<li>Review recorded; no automatic publish.</li>"
    body=f"""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Pip Studio — {esc(d.get('title','Draft'))}</title>
<style>body{{background:#131a17;color:#f1eee3;font:16px system-ui;margin:0}}main{{max-width:1050px;margin:auto;padding:40px 24px}}header{{border-bottom:1px solid #3d4941;padding-bottom:24px}}h1{{font-size:clamp(30px,5vw,57px);letter-spacing:-2px;line-height:1.05;margin:12px 0}}small{{color:#a7baa7}}.grid{{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:24px}}section{{background:#202c25;border:1px solid #37463c;border-radius:18px;padding:24px}}h2{{font-size:19px;margin:0 0 15px}}ul,ol{{padding-left:20px;line-height:1.6}}.gates{{list-style:none;padding:0}}.gates li{{display:flex;justify-content:space-between;border-bottom:1px solid #37463c;padding:12px 3px}}span{{color:#efb87b}}p{{line-height:1.6;color:#d7ded5}}@media(max-width:680px){{.grid{{grid-template-columns:1fr}}main{{padding:26px 16px}}}}</style><main><header><small>HALYARD / PIP STUDIO · REVIEW ONLY</small><h1>{esc(d.get('title','Draft'))}</h1><p>{esc(d.get('premise',''))}</p></header><div class=grid><section><h2>Production gates</h2><ul class=gates>{gates}</ul></section><section><h2>Story beats</h2><ol>{beats}</ol><h2>Why share it</h2><p>{esc(d.get('share_reason',''))}</p></section><section style="grid-column:1/-1"><h2>Outstanding review</h2><ul>{holds}</ul></section></div></main>"""
    out.parent.mkdir(parents=True,exist_ok=True);out.write_text(body)
if __name__=="__main__":raise SystemExit(main())
