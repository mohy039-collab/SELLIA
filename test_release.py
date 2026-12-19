import tempfile,unittest
from pathlib import Path
from b2b.release.prepare import build,status,ASSETS
class ReleaseTests(unittest.TestCase):
    def test_fail_closed(self):
        s=status()
        self.assertFalse(s["publication_autorisee"])
        self.assertFalse(s["monetisation_autorisee"])
        self.assertEqual(s["budget_autorise_eur"],0)
        self.assertTrue(all(x["statut"]=="non_valide" for x in s["validations"].values()))
    def test_assets_only(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/"local-preview"
            m=build(p)
            self.assertEqual(set(x.name for x in p.iterdir()),set(ASSETS)|{"_headers","robots.txt"})
            self.assertEqual(len(m["sha256"]),6)
            self.assertIn("noindex",(p/"_headers").read_text())
            self.assertIn("connect-src 'none'",(p/"_headers").read_text())
            self.assertIn("Disallow: /",(p/"robots.txt").read_text())
    def test_no_overwrite(self):
        with tempfile.TemporaryDirectory() as t:
            with self.assertRaises(FileExistsError):build(Path(t))
if __name__=="__main__":unittest.main()
