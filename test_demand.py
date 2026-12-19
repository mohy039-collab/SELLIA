import unittest
from datetime import datetime, timezone
from b2b.demand import classify, analyze, cycle, query, SOURCE_POLICY

NOW=datetime(2026,12,20,tzinfo=timezone.utc)
def row(title,ref="26-12345",**kwargs):
    return dict(idweb=ref,objet=title,datelimitereponse="2027-01-08T15:00:00+00:00",
                dateparution="2026-12-01",courriel="not-saved@example.invalid") | kwargs
def bundle(*rows):
    return {"total_count":len(rows),"results":list(rows)}
class DemandTests(unittest.TestCase):
    def test_false_positives(self):
        for title in ["Transport et tri des cartons recyclables","Fourniture de sacs pour la collecte des emballages ménagers","Prestations de sensibilisation au tri des emballages","Acquisition de colonnes aériennes pour emballages"]:
            self.assertEqual(classify("emballages_expedition",title),"hors_perimetre")
    def test_real_need(self):
        self.assertEqual(classify("papeterie","Achat de fournitures de bureau"),"demande_publique_documentee")
    def test_installation(self):
        self.assertEqual(classify("presentoirs","Fourniture et installation de rayonnages"),"a_revoir")
    def test_food(self):
        self.assertEqual(classify("emballages_expedition","Cartons contact alimentaire"),"a_revoir")
    def test_no_contact(self):
        data=analyze(bundle(row("Achat de fournitures de bureau")),"papeterie",NOW)
        self.assertEqual(data["prospects_affilies"],0)
        self.assertFalse(data["references"][0]["contact_autorise"])
        self.assertFalse(data["references"][0]["affiliation_eligible"])
        self.assertNotIn("courriel",data["references"][0])
        self.assertNotIn("objet",data["references"][0])
    def test_expired(self):
        data=analyze(bundle(row("Achat de papeterie",datelimitereponse="2026-12-19T15:00:00+00:00")),"papeterie",NOW)
        self.assertEqual(data["classes"]["invalides"],1)
    def test_duplicate(self):
        data=analyze(bundle(row("Achat de papeterie"),row("Achat de papeterie")),"papeterie",NOW)
        self.assertEqual(len(data["references"]),1)
    def test_no_future_publication(self):
        data=analyze(bundle(row("Achat de papeterie",dateparution="2027-02-01")),"papeterie",NOW)
        self.assertEqual(data["classes"]["invalides"],1)
    def test_truncated(self):
        data=analyze({"total_count":50,"results":[row("Achat de papeterie")]},"papeterie",NOW)
        self.assertTrue(data["echantillon_tronque"])
    def test_failure_is_unknown(self):
        def bad(_): raise OSError()
        self.assertTrue(all(x["total_brut"] is None for x in cycle(bad,NOW)["niches"].values()))
    def test_private_platform_blocked(self):
        self.assertEqual(SOURCE_POLICY["go4worldbusiness"]["usage"],"aucune_importation")
        self.assertEqual(SOURCE_POLICY["alibaba_rfq"]["usage"],"aucune_importation")
    def test_query_no_contacts(self):
        self.assertIn("select=idweb%2Cobjet%2Cdatelimitereponse%2Cdateparution",query("papeterie"))
if __name__=="__main__": unittest.main()
