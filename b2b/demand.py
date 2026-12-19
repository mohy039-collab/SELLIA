"""Observation de besoins réels sur données ouvertes BOAMP.
Aucun contact, aucun profil personnel, aucune opportunité affiliée déduite.
"""
import json
import re
import unicodedata
from datetime import datetime, timezone
from urllib.parse import urlsplit, parse_qs, urlencode
from urllib.request import Request, urlopen
from b2b.hunter import TERMS, source

SOURCE_POLICY = {
    "boamp": {"lecture": "api_ouverte", "usage": "veille_marche_uniquement",
              "conditions": "https://www.data.gouv.fr/dataservices/api-bulletin-officiel-des-annonces-des-marches-publics-boamp"},
    "go4worldbusiness": {"lecture": "bloquee_automatisation", "usage": "aucune_importation",
                          "conditions": "https://www.go4worldbusiness.com/terms"},
    "alibaba_rfq": {"lecture": "en_attente_autorisation", "usage": "aucune_importation",
                    "conditions": "https://seller.alibaba.com/rfq"},
    "sellia_inbound": {"lecture": "a_mettre_en_service", "usage": "demande_volontaire",
                       "conditions": None},
}

def normalized(text):
    return "".join(c for c in unicodedata.normalize("NFD", text.lower())
                   if not unicodedata.combining(c))

def classify(niche, title):
    t = normalized(title)
    if niche not in TERMS:
        return "hors_perimetre"
    if re.search(r"dechets|ordures|collecte|recyclables|sensibilisation|colonnes aeriennes|assurance|transport et tri", t):
        return "hors_perimetre"
    if niche == "papeterie":
        if re.search(r"prestations d.impression|impression de supports|faconnage|gadgets", t):
            return "a_revoir"
        if re.search(r"fournitures? (?:et accessoires )?de bureau|papeterie", t):
            return "demande_publique_documentee"
    if niche == "presentoirs":
        if re.search(r"rayonnages? mobiles?|installation|pose|amenagement", t):
            return "a_revoir"
        if re.search(r"presentoirs?|rayonnages?", t):
            return "demande_publique_documentee"
    if niche == "emballages_expedition":
        if re.search(r"contact alimentaire|alimentaire|medical", t):
            return "a_revoir"
        if re.search(r"cartons?|caisses? carton|emballages? d.exp[eé]dition", t):
            return "demande_publique_documentee"
    return "a_revoir"

def query(niche):
    u = urlsplit(source(niche))
    p = {k:v[0] for k,v in parse_qs(u.query).items()}
    p.update(select="idweb,objet,datelimitereponse,dateparution", limit=30, order_by="datelimitereponse asc")
    return u._replace(query=urlencode(p)).geturl()

def fetch_rows(url):
    req=Request(url,headers={"User-Agent":"SelliaObservation/1.0","Accept":"application/json"})
    with urlopen(req, timeout=15) as result:
        if result.geturl() != url:
            raise ValueError("Redirection refusée")
        raw=result.read(262145)
    if len(raw)>262144:
        raise ValueError("Réponse trop grande")
    payload=json.loads(raw)
    if type(payload.get("total_count")) is not int or payload["total_count"]<0 or not isinstance(payload.get("results"),list):
        raise ValueError("Réponse invalide")
    return payload

def analyze(payload,niche,now):
    rows=payload["results"]
    total=payload["total_count"]
    if type(total) is not int or total<0 or not isinstance(rows,list) or len(rows)>30 or len(rows)>total:
        raise ValueError("Données invalides")
    statuses={"hors_perimetre":0,"a_revoir":0,"demande_publique_documentee":0,"invalides":0}
    refs=[]
    seen=set()
    for item in rows:
        try:
            ref=item["idweb"]
            title=item["objet"]
            deadline=datetime.fromisoformat(item["datelimitereponse"].replace("Z","+00:00"))
            published=datetime.strptime(item["dateparution"],"%Y-%m-%d").date()
            if not isinstance(ref,str) or not re.fullmatch(r"\d{2}-\d+",ref) or not isinstance(title,str) or not title.strip() or deadline<=now or published>now.date() or ref in seen:
                raise ValueError("Avis invalide")
        except (ValueError,TypeError,KeyError,AttributeError):
            statuses["invalides"]+=1
            continue
        seen.add(ref)
        status=classify(niche,title)
        statuses[status]+=1
        # Pas de titre libre, nom, adresse, contact ou données d'acheteur conservés.
        if status!="hors_perimetre":
            refs.append({"reference":ref,"source":"https://www.boamp.fr/pages/avis/?q=idweb:"+ref,
                         "parution":published.isoformat(),"date_limite":deadline.isoformat(),"classe":status,
                         "contact_autorise":False,"affiliation_eligible":False})
    return {"total_brut":total,"avis_examined":len(rows),"classes":statuses,
            "echantillon_tronque":len(rows)<total,"references":refs,
            "prospects_affilies":0}

def cycle(fetch=fetch_rows, now=None):
    now=now or datetime.now(timezone.utc)
    out={"observe_utc":now.isoformat(),"mode":"veille_publique","sources":SOURCE_POLICY,
         "prospects_affilies":0,"contacts":0,"commissions_encaissees":0,"niches":{}}
    for niche in TERMS:
        url=query(niche)
        try:
            out["niches"][niche]={"statut":"observe","source_api":url,**analyze(fetch(url),niche,now)}
        except (OSError,ValueError,TypeError,KeyError,AttributeError):
            out["niches"][niche]={"statut":"indisponible","source_api":url,"total_brut":None}
    return out

if __name__=="__main__":
    print(json.dumps(cycle(),ensure_ascii=False,indent=2))
