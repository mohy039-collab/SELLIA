import datetime as dt
import json
from pathlib import Path
import unittest
from veille import valid, model, norm

class Observation(unittest.TestCase):
 def setUp(self):
  self.now=dt.datetime.now(dt.timezone.utc)
  self.r=dict(nature='APPEL_OFFRE',idweb='26-12345',objet='CRM',dateparution=self.now.date().isoformat(),datelimitereponse=(self.now+dt.timedelta(days=1)).isoformat())
 def test_active(self):
  self.assertTrue(valid(self.r,self.now))
 def test_closed(self):
  self.r['datelimitereponse']=self.now.isoformat()
  self.assertFalse(valid(self.r,self.now))
 def test_cancelled(self):
  self.r['objet']='Annulation de la consultation'
  self.assertFalse(valid(self.r,self.now))
 def test_award(self):
  self.r['nature']='ATTRIBUTION'
  self.assertFalse(valid(self.r,self.now))
 def test_normalization(self):
  self.assertEqual(norm('VÉLOS-électriques'),'velos electriques')
 def test_similarity(self):
  score=model(['Hébergement web','CRM'])
  self.assertGreater(score('outil CRM','CRM'),score('outil CRM','hébergement'))
 def test_evidence(self):
  data=json.loads(Path('feed.json').read_text())
  ids={r['id'] for r in data['rows']}
  self.assertEqual(len(ids),len(data['rows']))
  notes=json.loads(Path('dossiers.json').read_text())
  self.assertGreaterEqual(len(notes),10)
  self.assertTrue(set(notes)<=ids)
  for r in data['rows']:
   self.assertEqual(set(r),{'id','date','end','matches'})
   for m in r['matches']:
    self.assertTrue(data['verified'][data['offers'][m['offer']]['url']])
