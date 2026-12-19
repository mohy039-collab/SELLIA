"""Décision interne sur agrégats privés. Ne diffuse rien et ne dépense rien."""
import re
from marches import normal, REFUS

CONTROLES = ('produit','usage','contrat','commission','publicite','donnees',
             'accord_proprietaire','admission','canal_autorise','hebergement')
INTERDIT = REFUS+'|'+r'\b(riba|interets de retard|pret a interet|faux avis|spam|vente pyramidale|alcoolise|pornographique|speculation|armes|porc)\b'


def garde(offre, maintenant):
    if not isinstance(offre,dict):
        return False
    if offre.get('canal') not in ('seo','lettre_consentie') or offre.get('depense') != 0:
        return False
    if not all(offre.get(c) is True for c in CONTROLES):
        return False
    for champ in ('marche','programme','description','preuve','version','version_verifiee'):
        if not isinstance(offre.get(champ),str) or not offre[champ].strip():
            return False
    if offre['version']!=offre['version_verifiee']:
        return False
    if re.search(INTERDIT,normal(' '.join(offre[c] for c in ('marche','programme','description')))):
        return False
    date = offre.get('revue_utc')
    return type(date) is int and 0 <= maintenant-date < 7*86400


def choisir(offres, maintenant, actif=None):
    """Cohortes closes sur une même fenêtre de 90 jours, montants en centimes EUR."""
    options = []
    for o in offres:
        if not garde(o,maintenant):
            continue
        if o.get('etat') == 'inédit':
            options.append((0,0,o['marche']==actif,o['marche'],o['programme']))
            continue
        if (o.get('etat')!='rapproché' or o.get('clos') is not True
                or o.get('suivi_ok') is not True or not o.get('justificatif')):
            continue
        champs = ('clics','valides','recu','reprises','cout_complet')
        if any(type(o.get(k)) is not int or o[k]<0 for k in champs):
            continue
        n,v,r,a,c = (o[k] for k in champs)
        if v>n or (not v and r):
            continue
        net = r-a-c
        if n>=300 and (not v or net<=0):
            continue
        if n<300:
            options.append((0,0,o['marche']==actif,o['marche'],o['programme']))
        else:
            options.append((1,net/n,o['marche']==actif,o['marche'],o['programme']))
    if not options:
        return {'decision':'suspension','budget':0}
    _,_,_,m,p = max(options)
    return dict(decision='maintien' if actif==m else 'sélection',marche=m,programme=p,budget=0)
