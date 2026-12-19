"""Recherche limitée aux volumes agrégés de questions. Aucun message envoyé."""
from urllib.parse import urlencode
from rentabilite import observe, read, STATE, DAY
import time, json, subprocess

TOPICS = {
    'web': [('wordpress','hosting'), ('migration','hosting'), ('hosting','cost')],
    'vente': [('shopify','pricing'), ('woocommerce','shopify'), ('shopify','payment')],
    'voyage': [('versailles','tickets'), ('louvre','tickets'), ('paris','guided tour')],
    'seo': [('seo','tools'), ('semrush','cost'), ('seo','audit')]
}


def update(state, now):
    book = state.setdefault('acquisition',{})
    options = []
    for i, group in enumerate(zip(*TOPICS.values())):
        for index,(title,q) in enumerate(group):
            sector=list(TOPICS)[index]
            key=sector+'-'+str(i)
            record=book.get(key,{})
            if record.get('after',0)>now:
                continue
            options.append((record.get('time',0),index,sector,key,title,q))
    for _,_,sector,key,title,q in sorted(options,key=lambda row:row[0])[:2]:
        params=dict(site='travel' if sector=='voyage' else 'webmasters',title=title,q=q,
                    filter='total',fromdate=now-2*365*DAY,todate=now)
        url='https://api.stackexchange.com/2.3/search/advanced?'+urlencode(params)
        row=dict(time=now,sector=sector,url=url,title=title,term=q)
        try:
            row['total']=observe(url)
            row['after']=now+(7 if row['total'] else 28)*DAY
        except (OSError,ValueError,TypeError,AttributeError,subprocess.SubprocessError):
            row.update(error=True,after=now+DAY)
        book[key]=row
        time.sleep(1)
    return state


if __name__=='__main__':
    from marches import cycle
    from selection import choisir
    now = int(time.time())
    state = cycle(update(read(STATE),now),now)
    # Aucune preuve privée ni autorisation de diffusion dans le dépôt public.
    state["veille_marches"]["commercial"] = choisir([], now)
    STATE.write_text(json.dumps(state,ensure_ascii=False,indent=2)+'\n')
