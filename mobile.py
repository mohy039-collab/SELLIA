from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = browser.new_page(**pw.devices['Pixel 5'])
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto(sys.argv[1])
    p.wait_for_selector('details')
    print(p.locator('#notice').inner_text(), flush=True)
    assert p.locator('details').count() == 12
    assert '7,96' in p.locator('details').first.inner_text()
    p.screenshot(path='economique.png')
    p.locator('summary').first.tap()
    p.locator('details').first.evaluate('(n)=>n.scrollIntoView()')
    p.wait_for_timeout(400)
    p.screenshot(path='offre.png')
    for label in ['Partenaires','Pistes','Décisions IA']:
        p.get_by_role('button', name=label).tap()
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if label == 'Partenaires':
            assert p.locator('details').count() == 32
            p.locator('#sector').select_option(label='Automobile')
            assert p.locator('details').count() == 1
        if label == 'Pistes':
            assert 'Shopify' in p.locator('#content').inner_text()
    assert 'Cycle GitHub' in p.locator('#content').inner_text()
    p.locator('section').nth(1).evaluate('(n)=>n.scrollIntoView()')
    p.screenshot(path='decisions.png')
    p.get_by_text('Simulation →').tap()
    p.wait_for_selector('article')
    p.get_by_text('Démarrer').tap()
    p.wait_for_selector('text=En veille')
    assert not errors, errors
    browser.close()
