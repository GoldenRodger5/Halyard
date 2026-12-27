"""Validate a private, review-only daily episode slate. Never publish or schedule."""
from __future__ import annotations
import argparse, collections, datetime as dt, json, pathlib, re
from zoneinfo import ZoneInfo
GOOD_STATES={'pitch','script_draft','review_candidate','held','owner_approved'}
def assess(d,canon=None):
 errors=[]
 def need(ok,msg):
  if not ok:errors.append(msg)
 try:
  start=dt.date.fromisoformat(d['start_date']); days=d['days']; ppd=d['posts_per_day']
  need(type(days)==int and 1<=days<=14,'days must be integer 1..14')
  need(ppd==2,'this slate is two videos per day')
  timezone=ZoneInfo(d['timezone']);need(d['timezone']=='America/New_York','timezone must be Eastern')
  need(d.get('paid_cents')==0,'paid spend not authorized in this ledger')
  if errors:return errors
  expected={str(start+dt.timedelta(days=i)) for i in range(days)}
  episodes=d['episodes'];counts=collections.Counter(str(x.get('date')) for x in episodes)
  need(set(counts)==expected and all(counts[x]==ppd for x in expected),'exactly two distinct daily slots')
  ids=set();times=set();roles={c['id'] for c in canon.get('cast',[])} if canon else None
  for e in episodes:
   id=e.get('id','?');need(isinstance(id,str) and bool(re.fullmatch(r'[a-z0-9-]+',id)) and id not in ids,'duplicate/invalid episode id: '+str(id));ids.add(id)
   when=dt.datetime.combine(dt.date.fromisoformat(e['date']),dt.time.fromisoformat(e['time']),timezone)
   need(when not in times,'duplicate posting slot');times.add(when)
   need(e.get('timezone')==d['timezone'],'timezone mismatch: '+id)
   need(e.get('publication')=='hold','publication must stay held: '+id)
   need(e.get('state') in GOOD_STATES,'unknown state: '+id)
   need(e.get('canonical_arc')=='no automatic advancement','canon change not authorized: '+id)
   need(bool(e.get('premise')) and bool(e.get('title')) and bool(e.get('theme')),'missing story intent: '+id)
   fact=e.get('fact',{});src=fact.get('source','')
   need(all(isinstance(fact.get(k),str) and fact[k].strip() for k in ('claim','scope','source')) and src.startswith('https://'),'missing sourced fact: '+id)
   cast=e.get('cast',[]);need(len(cast)>=2 and (roles is None or all(r in roles for r in cast)),'invalid cast: '+id)
   lines=e.get('lines',[]);need(len(lines)>=6 and all(l.get('who') in cast and bool(l.get('text')) for l in lines),'missing dialogue or cast mismatch: '+id)
   need(bool(e.get('caption')) and 1<=len(e.get('hashtags',[]))<=6,'invalid caption/tag count: '+id)
  for date in sorted(expected):
   pair=sorted(t for t in times if str(t.date())==date)
   if len(pair)==2:need((pair[1]-pair[0]).total_seconds()>=3600,'daily slots too close: '+date)
 except (TypeError,ValueError,KeyError,AttributeError) as err:errors.append('invalid slate: '+str(err))
 return errors
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('slate',type=pathlib.Path);p.add_argument('--canon',type=pathlib.Path);a=p.parse_args();d=json.loads(a.slate.read_text());canon=json.loads(a.canon.read_text()) if a.canon else None
 err=assess(d,canon);print(json.dumps({'structural_valid':not err,'issues':err,'episodes':len(d.get('episodes',[])),'publication':'HOLD — no scheduler side effects','note':'Evidence and exact export/voice/owner review still required per studio.py'},indent=2));return int(bool(err))
if __name__=='__main__':raise SystemExit(main())
