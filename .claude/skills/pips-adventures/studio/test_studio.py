import copy, tempfile, unittest
from pathlib import Path
from studio import template, readiness, sha, inside, check, write, read, GATES, fingerprint
class StudioTests(unittest.TestCase):
 def setUp(self):
  self.t=tempfile.TemporaryDirectory(); self.r=Path(self.t.name);self.d=template("test","Test",16)
  self.d.update(premise="Original scene",share_reason="A specific joke",cast=["pip"],builder="builder",
    story_beats=[{"change":str(i),"want":"goal"} for i in range(4)],
    fact={"claim":"claim","scope":"limits","visual":"physical demonstration","source":"https://extension.example/fact"},
    shots=[{"start":0,"end":5,"camera":"medium","action":"gesture","reaction":"look","continuity":"matched"}])
  (self.r/'evidence').write_text('evidence');self.art={"path":"evidence","sha256":sha(self.r/'evidence')}
  self.d["media"]=self.art;self.d["voice_locks"]["pip"]={"approved_by":"Isaac","decision":"match","reference":self.art,"model":"local","settings":{},"human_listened":True}
  for g in GATES:self.d["gate"][g]={"result":"pass","revision":1,"draft_sha256":fingerprint(self.d),"reviewer":"Isaac" if g=="owner" else "reviewer","evidence":self.art,"export_sha256":self.art["sha256"],"human_listened":True}
 def tearDown(self):self.t.cleanup()
 def test_gates(self):
  x=readiness(self.d,self.r);self.assertEqual(x["holds"],[]);self.assertTrue(x["owner_review_complete"]);self.assertFalse(x["may_publish"])
 def test_hash_changes(self):
  (self.r/'evidence').write_text('replacement');self.assertFalse(readiness(self.d,self.r)["owner_review_complete"])
 def test_voice_candidate_not_approval(self):
  self.d["voice_locks"]={};self.d["voice_candidates"]={"pip":{"reference":self.art}};self.assertIn("voice lock missing/unverified: pip",readiness(self.d,self.r)["holds"])
 def test_stale_revision(self):
  self.d["revision"]=2;self.assertIn("owner: evidence missing, failed or stale",readiness(self.d,self.r)["holds"])
 def test_edit_invalidates_approval(self):
  self.d["premise"]="Changed but revision forgotten";self.assertIn("owner: evidence missing, failed or stale",readiness(self.d,self.r)["holds"])
 def test_no_self_review(self):
  self.d["gate"]["independent"]["reviewer"]="builder";self.assertIn("independent: builder cannot self-approve",readiness(self.d,self.r)["holds"])
 def test_no_human_listen(self):
  self.d["gate"]["audio"]["human_listened"]=False;self.assertIn("audio: human listening required",readiness(self.d,self.r)["holds"])
 def test_paid(self):
  self.d["paid_cents"]=10;self.assertIn("no paid spend authorized",check(self.d,self.r))
 def test_artifact_escape(self):
  with self.assertRaises(ValueError): inside(self.r,"../other")
 def test_contiguous(self):
  self.d["shots"][0]["start"]=1;self.assertIn("shot 1: noncontiguous timing",check(self.d,self.r))
 def test_fact_and_canon(self):
  self.d["fact"]=None;self.assertIn("one sourced fact object",check(self.d,self.r));self.assertIn("cast must use canon ids",check(self.d,self.r,{"cast":[{"id":"onion"}]}))
 def test_atomic_write(self):
  p=self.r/"x.json";write(p,self.d);self.assertEqual(read(p),self.d)
if __name__=="__main__":unittest.main()
