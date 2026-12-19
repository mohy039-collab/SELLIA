"""Recherche économique en lecture seule. Pas de contact ni de transaction."""
import datetime as dt
import hashlib
import controle
import json
import os
import subprocess
from pathlib import Path
from urllib.parse import urlencode

DAY = 86400
MODEL_HASH = '74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db'
STATE = Path('memoire.json')


def read(file):
    return json.loads(Path(file).read_text())


def gross(cents):
    return (cents * 8 + 50) // 100


def candidates():
    catalog = {p['name']:p for p in read('programmes.json')}
    results = {}
    for case in read('preuves.json'):
        p = catalog[case['program']]
        if p['block'] != 'Dossier' or p['name'] != 'Viator' or not p['rate'].startswith('8 %'):
            continue
        key = case['source'].split('-')[-1]
        results[key] = dict(name=p['name'], term=case['term'], site='travel',
                            intent=case['title'], recent=case['recent'],
                            amount=gross(case['cents']), currency='EUR')
    # Les scénarios B2B servent uniquement à rechercher la demande manquante.
    for name, site, term, amount in [
        ('Shopify','webmasters','Shopify',15000),
        ('Semrush','webmasters','Semrush',20000),
        ('Kinsta','webmasters','Kinsta',5000),
        ('Bluehost','webmasters','Bluehost',6500),
        ('Printful','webmasters','Printful',0),
        ('Razer','superuser','Razer',0),
        ('Auto Europe','travel','car rental',0),
        ('Skillshare','crafts','Skillshare',0),
        ('Omio','travel','Omio',0),
        ('DataCamp','datascience','DataCamp',0)
    ]:
        item = catalog[name]
        results[name] = dict(name=name, term=term, site=site, intent=item['client'],
                             recent=False, amount=amount, currency='USD')
    return results


def plan(items, memory, now):
    # Une requête identique n’est pas rejouée pour deux offres d’une même ville.
    unique = {}
    for key, c in items.items():
        topic = c['site'] + ':' + c['term']
        prev = memory.get(topic,{})
        if not c['amount'] or prev.get('after',0) > now:
            continue
        score = (4 if c['recent'] else 0) + (2 if c['amount'] else 0)
        score += min(prev.get('total',0),3) - prev.get('attempts',0)
        if topic not in unique or unique[topic][0] < score:
            unique[topic] = (score,key)
    top = sorted(unique.values(), reverse=True)
    # Inclure un secteur moins documenté même si les réservations dominent.
    sample = top[:3]
    if len(top)>3:
        sample.append(next((v for v in top[3:] if items[v[1]]['name']!='Viator'),top[-1]))
    return [dict(id=k, sujet=items[k]['intent'], programme=items[k]['name'],
                 reservation=items[k]['recent'], commission=(str(items[k]['amount']/100)+' '+items[k]['currency'] if items[k]['amount'] else 'inconnue'),
                 questions=memory.get(items[k]['site']+':'+items[k]['term'],{}).get('total'))
            for _,k in sample]


def choose(options):
    path = Path(os.getenv('SELLIA_MODEL','modele.gguf'))
    try:
        with path.open('rb') as src:
            if hashlib.file_digest(src,'sha256').hexdigest() != MODEL_HASH:
                raise ValueError()
        result = subprocess.run(['node','ia/choix.mjs',str(path.resolve())],
            input=json.dumps(options,ensure_ascii=False),capture_output=True,text=True,
            check=True,timeout=140)
        decision = json.loads(result.stdout.strip().splitlines()[-1])
        if (decision['dossier'] not in {x['id'] for x in options}
            or decision['angle'] not in ['comparatif','guide','simulation']
            or decision['frein'] not in ['prix','disponibilité','conditions']):
            raise ValueError()
        return {k:decision[k] for k in ('dossier','angle','frein')},True
    except (OSError,ValueError,TypeError,KeyError,IndexError,subprocess.SubprocessError):
        return dict(dossier=options[0]['id'],angle='comparatif',frein='conditions'),False


def observe(url):
    data = subprocess.run(['curl','-fsS','--max-time','25','--compressed',
                           '--max-filesize','10000',url],capture_output=True,check=True)
    result = json.loads(data.stdout)
    if type(result.get('total')) is not int or result['total']<0:
        raise ValueError()
    return result['total']


def run():
    now = int(dt.datetime.now(dt.timezone.utc).timestamp())
    state = read(STATE) if STATE.exists() else dict(memory={},events=[])
    checks = state.setdefault('checks',{})
    control = controle.check(read('programmes.json'),checks,now)
    items = {k:v for k,v in candidates().items()
             if checks.get(v['name'],{}).get('result') != 'Barème à relire'}
    options = plan(items,state['memory'],now)
    if not options:
        state['events'] = [dict(time=now,run=os.getenv('GITHUB_RUN_ID',''),control=control,idle=True)]+state['events'][:119]
        state['next'] = []
        STATE.write_text(json.dumps(state,ensure_ascii=False,indent=2)+'\n')
        return
    decision, ai = choose(options)
    item = items[decision['dossier']]
    topic = item['site']+':'+item['term']
    prev = state['memory'].get(topic,{})
    params = dict(site=item['site'],title=item['term'],filter='total',fromdate=now-365*DAY,todate=now)
    url = 'https://api.stackexchange.com/2.3/search/advanced?'+urlencode(params)
    event = dict(time=now,run=os.getenv('GITHUB_RUN_ID',''),topic=topic,url=url,
                 control=control,ai=ai,options=options,**decision)
    record = dict(prev,attempts=prev.get('attempts',0)+1)
    try:
        total = observe(url)
        record.update(total=total,after=now+(7 if total else 28)*DAY)
        event.update(total=total)
    except (OSError,ValueError,TypeError,AttributeError,subprocess.SubprocessError):
        event.update(error='Lecture de l’API impossible')
        record.update(after=now+DAY)
    state['memory'][topic] = record
    state['events'] = [event]+state['events'][:119]
    state['next'] = plan(items,state['memory'],now)
    state['snapshot'] = {k:v['amount'] for k,v in items.items() if v['name']=='Viator'}
    STATE.write_text(json.dumps(state,ensure_ascii=False,indent=2)+'\n')
    print(topic,decision,ai,event.get('total',event.get('error')))


if __name__ == '__main__':
    run()
