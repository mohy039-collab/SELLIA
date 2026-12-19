"""Veille publique SELLIA. Ne conserve ni dossier de consultation ni coordonnées."""
import collections, concurrent.futures, datetime as dt, html, json, math, os, re, subprocess, unicodedata, urllib.parse
from pathlib import Path

BASE = 'https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/records'
GROUPS = {
 'Numérique':['CRM','hébergement des sites','hébergement web','hébergement infogérance','hébergement de sites'],
 'Équipement':['vélos','mobilier','photocopieurs'],
 'Services':['gardiennage','nettoyage des locaux','collecte des déchets'],
}
def norm(s):
 return ' '.join(re.findall('[a-z0-9]+',unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode()))

def fetch(url):
 for attempt in range(2):
  result=subprocess.run(['curl','-fsSL','--proto','=https','--max-time','45','--max-filesize','6000000','--compressed',url],capture_output=True)
  if not result.returncode:return result.stdout.decode(errors='replace')
 raise ValueError('lecture indisponible')

def check(pair):
 url,words=pair
 try:
  text=re.sub('<[^>]*>',' ',re.sub(r'<(script|style).*?</\1>','',fetch(url),flags=re.S|re.I))
  plain=norm(html.unescape(text))
  return all(norm(w) in plain for w in words)
 except ValueError:return False

def search(terms):
 where='datelimitereponse>now() and ('+' or '.join("objet like '"+t+"'" for t in terms)+')'
 url=BASE+'?'+urllib.parse.urlencode(dict(select='idweb,objet,dateparution,datelimitereponse,nature',where=where,order_by='dateparution desc',limit=100))
 try:return json.loads(fetch(url))['results']
 except (ValueError,KeyError):return None

def tokens(text):
 return set(w.rstrip('s') for w in norm(text).split() if len(w)>3 or w=='crm')

def model(docs):
 # Coefficients IDF réestimés sur les avis de chaque cycle.
 counts=collections.Counter(w for d in docs for w in tokens(d))
 def weight(w):return (1+math.log((1+len(docs))/(1+counts[w])))**2
 def size(words):return sum(map(weight,words))
 def similarity(a,b):
  x,y=tokens(a),tokens(b)
  return round(100*size(x&y)/math.sqrt(max(1,size(x)*size(y))),1)
 return similarity

def valid(r,now):
 try:return (r['nature']=='APPEL_OFFRE' and re.fullmatch(r'\d{2}-\d{1,8}',r['idweb']) and
   dt.date.fromisoformat(r['dateparution'])<=now.date() and dt.datetime.fromisoformat(r['datelimitereponse'])>now and
   not re.search(r'annulation|sans suite|nettoyage du mobilier|assistance a maitrise|etude |pre collecte|conteneurs|colonnes|fluviale',norm(r['objet'])))
 except (KeyError,ValueError,TypeError):return False

def run():
 now=dt.datetime.now(dt.timezone.utc)
 old=json.loads(Path('feed.json').read_text()) if Path('feed.json').exists() else {}
 catalog=json.loads(Path('offres.json').read_text())
 history=old.get('history',{})
 commercial=old.get('commercial',{})
 focus=old.get('next','Numérique')
 queries={**GROUPS,'Focus':GROUPS[focus][:1]}
 checks={o['url']:o['proof'] for o in catalog}
 checks.update({o['program']:o['terms'] for o in catalog if o.get('program')})
 with concurrent.futures.ThreadPoolExecutor(4) as pool:
  pages=dict(zip(queries,pool.map(search,queries.values())))
  verified=dict(zip(checks,pool.map(check,checks.items())))
 if not all(pages[k] is not None for k in GROUPS):raise RuntimeError('BOAMP incomplet, publication annulée')
 docs={r['idweb']:r for page in pages.values() for r in page or [] if valid(r,now)}
 similarity=model([r['objet'] for r in docs.values()])
 rows=[]
 for key,r in docs.items():
  matches=[]
  for i,o in enumerate(catalog):
   if not verified[o['url']] or not re.search(o['pattern'],norm(r['objet'])):continue
   score=similarity(r['objet'],o['keywords'])
   if score>0:matches.append(dict(offer=i,score=score))
  if matches:
   # Les libellés des avis ne sont jamais republiés automatiquement.
   matches.sort(key=lambda m:-m['score'])
   rows.append(dict(id=key,date=r['dateparution'],end=r['datelimitereponse'],matches=matches))
 ids={x['id'] for x in rows}
 if len(rows)<10 and len(old.get('rows',[]))>=10:raise RuntimeError('Couverture insuffisante')
 if not rows:raise RuntimeError('Aucune preuve')
 with_program={r['id'] for r in rows if any(verified.get(catalog[m['offer']]['program']) for m in r['matches'])}
 for k in GROUPS:
  total,hit=history.get(k,[0,0])
  sample={r['idweb'] for r in pages[k] if valid(r,now)}
  commercial[k]=round(commercial.get(k,0)*.8)+len(sample&with_program)
  history[k]=[round(total*.8)+len(sample),round(hit*.8)+len(sample&ids)]
 # Bonus d'exploration pour les groupes moins ciblés.
 visits=old.get('visits',{})
 visits[focus]=visits.get(focus,0)+1
 def priority(k):
  total,hit=history[k]
  return (hit+1+4*commercial[k])/(total+2)+math.sqrt(2*math.log(1+sum(visits.values()))/(1+visits.get(k,0)))
 following=max(GROUPS,key=priority)
 report=dict(commercial=commercial,time=now.isoformat(),history=history,visits=visits,focus=focus,next=following,
  query=GROUPS[following][0],count=len(docs),rows=rows,offers=catalog,verified=verified,
  run=os.getenv('GITHUB_RUN_ID',''),focusOK=pages['Focus'] is not None)
 Path('feed.json').write_text(json.dumps(report,ensure_ascii=False,indent=1)+'\n')
 print(len(docs),len(rows),'sources indisponibles',[k for k,v in verified.items() if not v])
if __name__=='__main__':run()
