"""Qualification et chiffrage B2B. Pas de contact, achat, paiement ni lien affilié."""
from datetime import date
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from urllib.parse import urlsplit

NICHES = {
    "emballages_expedition": "Emballages hors contact alimentaire",
    "presentoirs": "Présentoirs non électriques",
    "papeterie": "Fournitures de bureau simples",
}
CENT = Decimal("0.01")

def amount(value):
    if isinstance(value, bool):
        raise ValueError("Montant invalide")
    try:
        v = Decimal(str(value))
    except (InvalidOperation, ValueError):
        raise ValueError("Montant invalide") from None
    if not v.is_finite() or v < 0:
        raise ValueError("Montant invalide")
    return v

def money(value):
    return amount(value).quantize(CENT, rounding=ROUND_HALF_UP)

def quantity(value):
    if type(value) is not int or value <= 0:
        raise ValueError("Quantité invalide")
    return value

def source_ok(source):
    try:
        url = urlsplit(source["url"])
        return (url.scheme == "https" and bool(url.hostname)
                and not url.username and not url.password
                and source["usage_autorise"] is True
                and date.fromisoformat(source["date"]) <= date.today())
    except (KeyError, ValueError, TypeError, AttributeError):
        return False

def qualify(record):
    reasons = []
    if not source_ok(record.get("source", {})):
        reasons.append("source ou droit de réutilisation non établi")
    if record.get("niche") not in NICHES:
        reasons.append("niche hors périmètre initial")
    if record.get("halal") != "revue_documentee" or record.get("risque") != "revue_documentee":
        reasons.append("conformité religieuse ou produit non examinée")
    if record.get("type_signal") != "besoin_exprime":
        reasons.append("signal de marché, pas une intention d'achat confirmée")
    if record.get("opposition") is not False:
        reasons.append("opposition non écartée")
    try:
        quantity(record.get("quantite"))
        if money(record.get("budget_eur")) <= 0:
            raise ValueError()
        if date.fromisoformat(record["echeance"]) < date.today():
            raise ValueError()
    except (ValueError, KeyError, TypeError):
        reasons.append("quantité, budget ou échéance non qualifiés")
    return {"statut": "a_etudier" if not reasons else "bloque",
            "raisons": reasons, "mode": "etude", "contact_autorise": False}

def quote_total(quote, count):
    """Coût livré avant TVA récupérable ; TVA non récupérable incluse si connue."""
    count = quantity(count)
    if count < quantity(quote["moq"]):
        raise ValueError("MOQ non atteint")
    if quote.get("devise") != "EUR":
        raise ValueError("Conversion EUR documentée requise")
    if quote.get("conformite") != "revue_documentee" or not source_ok(quote.get("source", {})):
        raise ValueError("Offre non vérifiée")
    fields = ("prix_unitaire", "transport", "droits", "dedouanement", "tva_non_recuperable", "autres_frais")
    # Un champ manquant est une inconnue, pas un zéro.
    amounts = {k: amount(quote[k]) for k in fields}
    return money(count * amounts.pop("prix_unitaire") + sum(amounts.values()))

def compare(record, quotes):
    result = qualify(record)
    eligible, rejected = [], []
    if result["statut"] != "a_etudier":
        return {**result, "offres": [], "refusees": []}
    for q in quotes:
        ident = q.get("id", "inconnu")
        try:
            total = quote_total(q, record["quantite"])
            if total > money(record["budget_eur"]):
                raise ValueError("hors budget")
            eligible.append({"id": ident, "total_eur": str(total)})
        except (ValueError, KeyError, TypeError, InvalidOperation) as e:
            rejected.append({"id": ident, "raison": str(e)})
    eligible.sort(key=lambda q: (Decimal(q["total_eur"]), q["id"]))
    return {**result, "offres": eligible, "refusees": rejected}

def alibaba_estimate(base_usd, buyer, first_order=False, country="FR"):
    """Barème public 01/07/2026, jamais un encaissement. Assiette hors frais/taxes."""
    base = money(base_usd)
    if buyer not in ("new", "existing"):
        raise ValueError("Classification acheteur inconnue")
    if first_order and buyer != "new":
        raise ValueError("Bonus incohérent")
    if country not in ("FR", "CH"):
        raise ValueError("Pays hors périmètre étudié")
    if base < 5000:
        amount = base * Decimal("0.08" if buyer == "new" else "0.03")
    elif base <= 10000:
        amount = Decimal(300 if buyer == "new" else 100)
    else:
        amount = Decimal(400 if buyer == "new" else 200)
    if first_order and base >= 500:
        amount += 20
    return {"estimation_usd": str(money(amount)), "statut": "hypothese_non_validee",
            "commission_encaissee_usd": "0.00", "date_bareme": "2026-07-01"}
