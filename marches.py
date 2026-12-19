"""Veille publique sans contact, sans données client et sans exécution commerciale."""
import json, re, subprocess, unicodedata
from datetime import datetime, timezone
from urllib.parse import urlencode

BASE = 'https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/records'
THEMES = {
    'CRM': ['CRM', 'relation client', 'relation usager'],
    'Web': ['CMS', 'WordPress', 'site internet', 'site web', 'hébergement web', 'infogérance web', 'infogérance écosystème web'],
    'Courriel': ['emailing', 'newsletter', 'routage électronique'],
    'Commerce': ['e-commerce', 'boutique en ligne', 'vente en ligne'],
    'Visibilité': ['référencement naturel', 'SEO'],
    'Création': ['Adobe', 'création graphique'],
    'Sécurité': ['VPN', 'accès distant'],
    'Formation': ['data science', 'formation python', 'formation en intelligence artificielle'],
    'Traduction': ['traduction'],
}
REFUS = r'\b(alcool|vins?|casino|paris sportifs|tabac|credit|emprunt|assurance|pornographie|loterie|banque|jeux de hasard|usure)\b'


def normal(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c))


def source():
    terms = [f'objet like "{w}"' for words in THEMES.values() for w in words]
    return BASE+'?'+urlencode(dict(select='idweb,objet,datelimitereponse,nomacheteur',
        where='datelimitereponse>now() and ('+' or '.join(terms)+')',
        order_by='datelimitereponse asc',limit=100))


def lire():
    raw = subprocess.check_output(['curl','-fsS','--compressed','--max-time','20',
                                   '--max-filesize','1000000',source()],timeout=25)
    return json.loads(raw)


def analyser(data, now, ancien):
    pistes = {}
    vus = set()
    for item in data['results']:
        ref = item['idweb']
        titre = item['objet'] or ''
        fin = datetime.fromisoformat(item['datelimitereponse'].replace('Z','+00:00'))
        if fin.timestamp() <= now or not re.fullmatch(r'\d{2}-\d+',ref):
            continue
        if re.search(REFUS, normal(titre+' '+(item['nomacheteur'] or ''))):
            continue
        cle = (normal(titre),normal(item['nomacheteur'] or ''),fin)
        if cle in vus or ('cms' in normal(titre) and not re.search(
                r'web|internet|hebergement|logiciel|wordpress|drupal|contenu',normal(titre))):
            continue
        vus.add(cle)
        for domaine, mots in THEMES.items():
            if any(re.search(r'\b'+re.escape(normal(m))+r'\b',normal(titre)) for m in mots):
                pistes[ref] = dict(marche=domaine,fin=fin.isoformat())
                break
    scores = {m:sum(p['marche']==m for p in pistes.values()) for m in THEMES}
    derniere = ancien.get('recherche',{})
    choix = max((m for m in scores if scores[m]),default=None,
                key=lambda m:(now-derniere.get(m,0)>=86400,scores[m],-derniere.get(m,0)))
    if choix:
        derniere = {**derniere,choix:now}
    return dict(date=now,total_brut=data['total_count'],echantillon=len(data['results']),
                pistes=pistes,demande=scores,priorite_recherche=choix,recherche=derniere,
                statut='Étude uniquement. Dossiers, usage et contrats non validés.')


def cycle(state, now):
    ancien = state.get('veille_marches',{})
    try:
        state['veille_marches'] = analyser(lire(),now,ancien)
    except (OSError,ValueError,TypeError,KeyError,AttributeError,subprocess.SubprocessError):
        state['veille_marches'] = dict(date=now,erreur='Source indisponible',
            priorite_recherche=None,recherche=ancien.get('recherche',{}))
    return state


if __name__ == '__main__':
    data = lire()
    print(json.dumps(analyser(data,int(datetime.now(timezone.utc).timestamp()),{}),ensure_ascii=False,indent=2))
