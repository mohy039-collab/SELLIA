"""Veille de marché agrégée, jamais une liste de prospects.
La source BOAMP libre permet d'observer les demandes publiques. Aucune candidature.
"""
import json
from datetime import datetime, timezone
from urllib.parse import urlencode
from urllib.request import Request, urlopen

BASE = "https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/records"
TERMS = {
    "emballages_expedition": ("cartons d'emballage", "emballages", "cartons"),
    "presentoirs": ("présentoirs", "rayonnages"),
    "papeterie": ("papeterie", "fournitures de bureau"),
}

def source(niche):
    terms = TERMS[niche]
    where = "datelimitereponse>now() and (" + " or ".join(
        'objet like "' + term + '"' for term in terms) + ")"
    return BASE + "?" + urlencode({"select": "idweb", "limit": 1, "where": where})

def read_count(url):
    request = Request(url, headers={"User-Agent": "SelliaObservation/1.0", "Accept": "application/json"})
    with urlopen(request, timeout=15) as result:
        if result.geturl() != url:
            raise ValueError("Redirection refusée")
        raw = result.read(131073)
    if len(raw) > 131072:
        raise ValueError("Réponse trop grande")
    payload = json.loads(raw)
    count = payload.get("total_count")
    if type(count) is not int or count < 0:
        raise ValueError("Total invalide")
    return count

def observe(fetch=read_count):
    output = {"date": datetime.now(timezone.utc).isoformat(), "mode": "observation_agregee",
              "prospects_confirmes": 0, "contact_autorise": False, "niches": {}}
    for niche in TERMS:
        url = source(niche)
        row = {"source": url, "nature": "signal de marché public, non prospect affilié"}
        try:
            count = fetch(url)
            if type(count) is not int or count < 0:
                raise ValueError("Total invalide")
            row.update(total=count, statut="observe")
        except (OSError, ValueError, TypeError, AttributeError):
            row.update(total=None, statut="indisponible")
        output["niches"][niche] = row
    return output

if __name__ == "__main__":
    print(json.dumps(observe(), ensure_ascii=False, indent=2))
