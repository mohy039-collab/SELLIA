import unittest
from b2b.audience import query,cycle
class AudienceTests(unittest.TestCase):
    def test_scoped(self):
        self.assertIn("nature_juridique=5499%2C5710",query("47.91A"))
        self.assertIn("departement=39",query("47.62Z","39"))
    def test_unknown(self):
        with self.assertRaises(ValueError):query("47.11B")
    def test_no_contact(self):
        d=cycle(lambda _:10000)
        self.assertEqual(len(d["resultats"]),8)
        self.assertEqual(d["intentions_confirmees"],0)
        self.assertEqual(d["contacts"],0)
        self.assertTrue(all(x["possiblement_plafonne"] for x in d["resultats"]))
    def test_failure(self):
        def fail(_):raise OSError()
        self.assertTrue(all(x["total_reponse"] is None for x in cycle(fail)["resultats"]))
if __name__=="__main__":unittest.main()
