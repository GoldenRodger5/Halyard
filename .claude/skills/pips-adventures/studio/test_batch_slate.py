import unittest,copy
from batch_slate import assess
def fixture():
 cast=['pip','onion'];return {'start_date':'2026-12-26','days':1,'posts_per_day':2,'timezone':'America/New_York','paid_cents':0,'episodes':[{'id':f'episode-{i}','date':'2026-12-26','time':t,'timezone':'America/New_York','publication':'hold','state':'script_draft','canonical_arc':'no automatic advancement','premise':'one desire and obstacle','title':'Episode','theme':'relationships','fact':{'claim':'fact','source':'https://example.org/source','scope':'demo'},'cast':cast,'lines':[{'who':cast[n%2],'text':'original line'} for n in range(7)],'caption':'Story','hashtags':['#Original']} for i,t in enumerate(['12:00','20:00'])]}
class SlateTests(unittest.TestCase):
 def test_valid(self):self.assertEqual(assess(fixture()),[])
 def test_no_schedule(self):
  d=fixture();d['episodes'][0]['publication']='publish';self.assertTrue(any('publication' in x for x in assess(d)))
 def test_two_per_day(self):
  d=fixture();d['episodes'].pop();self.assertTrue(assess(d))
 def test_time(self):
  d=fixture();d['episodes'][1]['time']='12:20';self.assertTrue(any('too close' in x for x in assess(d)))
 def test_fact_and_cast(self):
  d=fixture();d['episodes'][0]['fact']['source']='bad';self.assertTrue(any('sourced fact' in x for x in assess(d)))
  self.assertTrue(any('invalid cast' in x for x in assess(d,{'cast':[{'id':'pip'}]})))
 def test_canon(self):
  d=fixture();d['episodes'][0]['canonical_arc']='advance';self.assertTrue(any('canon change' in x for x in assess(d)))
 def test_paid(self):
  d=fixture();d['paid_cents']=1;self.assertTrue(any('paid' in x for x in assess(d)))
if __name__=='__main__':unittest.main()
