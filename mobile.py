from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=b.new_page(**pw.devices['Pixel 5'])
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.goto(sys.argv[1])
    p.wait_for_selector('#examples button')
    p.screenshot(path='conseiller.png',full_page=True)
    def tap(txt):
        p.get_by_role('button',name=txt).first.tap()
    def ask(t):
        p.locator('textarea').fill(t)
        p.locator('form button').tap()
    def size():
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    size()
    ask('Je veux visiter Paris pour 65 € en tout')
    p.wait_for_selector('#questions h2')
    ask('2')
    p.wait_for_selector('article.best')
    assert 'Paris à pied' in p.locator('article.best').inner_text()
    assert '40 €' in p.locator('article.best').inner_text()
    size()
    p.screenshot(path='comparaison.png',full_page=True)
    tap('Essayer chez le vendeur')
    tap('Simuler la vente')
    tap('Confirmer la commission')
    tap('Simuler l’encaissement')
    p.wait_for_selector('text=Commission encaissée')
    assert 'encaissé : 4 €' in p.locator('section').inner_text()
    p.screenshot(path='attribution.png',full_page=True)
    if '/essai/' not in sys.argv[1]:
        p.goto(sys.argv[1])
        ask('une boutique multilingue pour 40 euros')
        p.wait_for_selector('text=Aucune offre compatible')
        assert not p.locator('article button').count()
        tap('Nouvelle recherche')
        tap('Comparer mon SEO')
        ask('140')
        p.wait_for_selector('article.best')
        assert 'Balise Plus' in p.locator('article.best').inner_text()
        tap('Essayer chez le vendeur')
        tap('Annuler')
        p.wait_for_selector('text=Annulation')
    assert not errors,errors
    print('Parcours mobile validé',p.url)
    b.close()
