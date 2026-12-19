from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(**pw.devices['Pixel 5'])
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(sys.argv[1])
 p.wait_for_selector('details')
 print(p.locator('#notice').inner_text(),flush=True)
 assert p.locator('details').count()==12
 assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
 p.screenshot(path='veille.png')
 p.locator('summary').first.tap()
 assert p.locator('details').first.locator('a').count()==5
 p.locator('details').first.evaluate('(node)=>node.scrollIntoView()')
 p.wait_for_timeout(500)
 p.screenshot(path='crm.png')
 for label in ['Détections','Commissions','Journal']:
  p.get_by_role('button',name=label).tap()
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
 assert 'Exécution GitHub' in p.locator('#content').inner_text()
 p.get_by_text('Simulation →').tap()
 p.wait_for_selector('article')
 p.get_by_text('Démarrer').tap()
 p.wait_for_selector('text=En veille')
 print(errors)
 assert not errors
 b.close()
