import unittest
from unittest.mock import patch
from marches import analyser, cycle
from selection import choisir, CONTROLES

T=1797710000
A=dict.fromkeys(CONTROLES,True)
A.update(marche='Web',programme='A',canal='seo',depense=0,description='site vitrine',
         preuve='test',version='a',version_verifiee='a',revue_utc=T,etat='rapproché',
         clos=True,suivi_ok=True,justificatif='test',clics=300,valides=2,recu=900,reprises=0,cout_complet=300)
B=dict(A,marche='CRM',programme='B',recu=800)

class Tests(unittest.TestCase):
    def test_bascule(self):
        for motif in [dict(valides=0,recu=0),dict(reprises=700),dict(contrat=False),dict(version='b')]:
            self.assertEqual(choisir([dict(A,**motif),B],T,'Web')['marche'],'CRM')
        self.assertEqual(choisir([A,B],T,'Web')['decision'],'maintien')

    def test_blocage(self):
        for k in CONTROLES:
            self.assertEqual(choisir([dict(A,**{k:None})],T)['decision'],'suspension')
        for d in [dict(description='prêt à intérêt'),dict(canal='Ads'),dict(depense=1),
                  dict(clos=False),dict(etat='simulation'),dict(revue_utc=T-604800),dict(suivi_ok=False)]:
            self.assertEqual(choisir([dict(A,**d)],T)['decision'],'suspension')

    def test_indisponible(self):
        with patch('marches.lire',side_effect=ValueError):
            self.assertIsNone(cycle({},T)['veille_marches']['priorite_recherche'])

    def test_dedoublonner(self):
        d=dict(total_count=5,results=[dict(idweb='26-'+str(i),objet=t,nomacheteur='x',
            datelimitereponse='2027-01-01T10:00:00+00:00') for i,t in enumerate(
            ['CMS hospitalier','site web','site web','CRM','CRM casino'])])
        a=analyser(d,T,{})
        self.assertEqual(len(a['pistes']),2)
        self.assertNotEqual(a['priorite_recherche'],analyser(d,T+43200,a)['priorite_recherche'])
