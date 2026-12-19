import unittest
from unittest.mock import patch
import controle
import rentabilite as r


class Economics(unittest.TestCase):
    def test_rounding(self):
        self.assertEqual(r.gross(9947),796)
        self.assertEqual(r.gross(1900),152)
        self.assertEqual(r.gross(0),0)

    def test_catalogue(self):
        programs=r.read('programmes.json')
        self.assertGreaterEqual(len(set(x['name'] for x in programs)),30)
        for p in programs:
            self.assertTrue(all(p.values()))
            self.assertTrue(all(u.startswith('https://') and '?' not in u for u in p['sources']))

    def test_evidence(self):
        rows=r.read('preuves.json')
        self.assertEqual(len(set(x['source'] for x in rows)),12)
        for x in rows:
            self.assertGreater(x['lead'],0)
            self.assertTrue(x['supplier'] and x['plan'] and x['target'])
            self.assertNotIn('?',x['source'])

    def test_no_rate(self):
        self.assertEqual(r.plan({'x':dict(site='travel',term='car rental',amount=0)}, {},0),[])

    def test_memory(self):
        x=r.candidates()
        options=r.plan(x,{},100)
        self.assertTrue(options)
        self.assertEqual(r.plan(x,{c['site']+':'+c['term']:dict(after=200) for c in x.values()},100),[])

    def test_ai_fallback(self):
        with patch.dict('os.environ',{'SELLIA_MODEL':'absent.gguf'}):
            answer,ai=r.choose([{'id':'one'}])
        self.assertFalse(ai)
        self.assertEqual(answer['dossier'],'one')

    def test_robots(self):
        with patch('controle.get',return_value='User-agent: *\nDisallow: /') as get:
            self.assertIn('écartée',controle.verify('https://example.org/a',['8%']))
            self.assertEqual(get.call_count,1)

    def test_changed_rate(self):
        with patch('controle.get',side_effect=['User-agent: *\nAllow: /','<p>4%</p>']):
            self.assertEqual(controle.verify('https://example.org/a',['8%']),'Barème à relire')

    def test_cooldown(self):
        memory={}
        with patch('controle.verify',return_value='Lecture indisponible'):
            a=controle.check(r.read('programmes.json'),memory,0)
            b=controle.check(r.read('programmes.json'),memory,1)
        self.assertNotEqual(a['name'],b['name'])
