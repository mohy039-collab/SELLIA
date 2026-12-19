"""Observation agrégée des secteurs privés, aucun prospect qualifié ni contact."""
import json
from datetime import datetime, timezone
from urllib.parse import urlencode
from urllib.request import Request, urlopen

BASE="https://recherche-entreprises.api.gouv.fr/search"
SECTORS={
    "47.91A":"Vente à distance généraliste",
    "47.91B":"Vente à distance spécialisée",
    "47.62Z":"Journaux et papeterie",
    "46.49Z":"Grossistes autres biens domestiques",
}

def query(code, department=None):
    if code not in SECTORS or department not in (None,"39"):
        raise ValueError("Périmètre non autorisé")
    # Deux catégories de sociétés uniquement, pas de personnes physiques visées.
    p=dict(activite_principale=code,etat_administratif="A",nature_juridique="5499,5710",per_page=1)
    if department:
        p["departement"]=department
    return BASE+"?"+urlencode(p)

def count(url):
    with urlopen(Request(url,headers={"User-Agent":"SelliaObservation/1.0","Accept":"application/json"}),timeout=15) as result:
        if result.geturl()!=url:
            raise ValueError("Redirection")
        raw=result.read(262145)
    if len(raw)>262144:
        raise ValueError("Réponse trop grande")
    payload=json.loads(raw)
    n=payload.get("total_results")
    if type(n) is not int or n<0:
        raise ValueError("Compteur invalide")
    # Ne rien conserver des résultats individuels.
    return n

def cycle(fetch=count):
    rows=[]
    for dep in (None,"39"):
        for code,label in SECTORS.items():
            url=query(code,dep)
            row={"naf":code,"secteur":label,"zone":"France" if dep is None else "Jura (39)",
                "source":url,"nature":"sociétés actives dans deux catégories juridiques; aucune intention d'achat"}
            try:
                n=fetch(url)
                if type(n) is not int or n<0:
                    raise ValueError()
                row.update(total_reponse=n,statut="observe",possiblement_plafonne=n>=10000)
            except (OSError,ValueError,TypeError,AttributeError):
                row.update(total_reponse=None,statut="indisponible")
            rows.append(row)
    return {"observe_utc":datetime.now(timezone.utc).isoformat(),"contacts":0,
            "intentions_confirmees":0,"prospects_affilies":0,"resultats":rows}

if __name__=="__main__":
    print(json.dumps(cycle(),ensure_ascii=False,indent=2))
