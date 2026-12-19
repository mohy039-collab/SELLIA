import unittest
from datetime import date, timedelta
from b2b.engine import qualify, compare, alibaba_estimate
from b2b.hunter import observe, source

def src():
    return dict(url="https://example.invalid/fixture", date=date.today().isoformat(), usage_autorise=True)

def need():
    return dict(source=src(), niche="emballages_expedition", halal="revue_documentee",
                risque="revue_documentee", type_signal="besoin_exprime", opposition=False,
                quantite=1000, budget_eur=2000, echeance=(date.today()+timedelta(days=30)).isoformat())

def offer(ident="A", commission=0, **kwargs):
    return dict(id=ident, source=src(), moq=500, devise="EUR", conformite="revue_documentee",
                prix_unitaire="0.70", transport="200", droits="20", dedouanement="30",
                tva_non_recuperable="0", autres_frais="50", commission=commission) | kwargs

class B2B(unittest.TestCase):
    def test_need(self):
        self.assertEqual(qualify(need())["statut"], "a_etudier")
        self.assertFalse(qualify(need())["contact_autorise"])
    def test_signal(self):
        self.assertEqual(qualify(need() | {"type_signal":"ouverture"})["statut"],"bloque")
    def test_permission(self):
        self.assertEqual(qualify(need() | {"source":{"url":"https://example.invalid"}})["statut"],"bloque")
    def test_halal(self):
        self.assertEqual(qualify(need() | {"halal":"inconnu"})["statut"],"bloque")
    def test_opposition(self):
        self.assertEqual(qualify(need() | {"opposition":True})["statut"],"bloque")
    def test_bad_qty(self):
        for v in [0,-1,True,"1000"]:
            self.assertEqual(qualify(need() | {"quantite":v})["statut"],"bloque")
    def test_compare_unbiased(self):
        self.assertEqual(compare(need(),[offer("A",100),offer("B",0,transport="100")])["offres"],
                         [{"id":"B","total_eur":"900.00"},{"id":"A","total_eur":"1000.00"}])
    def test_subcent_unit_price(self):
        self.assertEqual(compare(need(),[offer(prix_unitaire="0.705")])["offres"][0]["total_eur"],"1005.00")
    def test_unknown_shipping(self):
        q=offer(); del q["transport"]
        self.assertEqual(len(compare(need(),[q])["refusees"]),1)
    def test_moq(self):
        self.assertEqual(len(compare(need(),[offer(moq=2000)])["refusees"]),1)
    def test_currency(self):
        self.assertEqual(len(compare(need(),[offer(devise="USD")])["refusees"]),1)
    def test_budget(self):
        self.assertEqual(len(compare(need(),[offer(transport="2000")])["refusees"]),1)
    def test_invalid_money(self):
        for v in ["NaN","Infinity","-10",None]:
            self.assertEqual(len(compare(need(),[offer(transport=v)])["refusees"]),1)
    def test_commission_boundaries(self):
        for base,new,old in [(4900,"392.00","147.00"),(5000,"300.00","100.00"),
                             (10000,"300.00","100.00"),(10001,"400.00","200.00")]:
            self.assertEqual(alibaba_estimate(base,"new")["estimation_usd"],new)
            self.assertEqual(alibaba_estimate(base,"existing")["estimation_usd"],old)
    def test_bonus(self):
        self.assertEqual(alibaba_estimate(500,"new",True)["estimation_usd"],"60.00")
        self.assertEqual(alibaba_estimate(499,"new",True)["estimation_usd"],"39.92")
    def test_no_fake_revenue(self):
        self.assertEqual(alibaba_estimate(3000,"new")["commission_encaissee_usd"],"0.00")
    def test_no_unknown_buyer(self):
        with self.assertRaises(ValueError): alibaba_estimate(1000,"unknown")
    def test_aggregate(self):
        data=observe(lambda _:7)
        self.assertEqual(data["prospects_confirmes"],0)
        self.assertFalse(data["contact_autorise"])
        self.assertEqual([x["total"] for x in data["niches"].values()],[7]*3)
    def test_unavailable(self):
        def fail(_): raise OSError()
        self.assertTrue(all(x["total"] is None for x in observe(fail)["niches"].values()))
    def test_invalid_total(self):
        self.assertTrue(all(x["statut"]=="indisponible" for x in observe(lambda _:True)["niches"].values()))
    def test_source(self):
        self.assertIn("select=idweb",source("papeterie"))
        with self.assertRaises(KeyError): source("arbitrary")
if __name__=="__main__": unittest.main()
