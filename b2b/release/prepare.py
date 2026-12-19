"""Prépare un paquet de prévisualisation local. Aucun appel réseau ni déploiement."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import tempfile

ROOT=Path(__file__).resolve().parents[1]
ASSETS=("index.html","style.css","calcul.mjs","ui.mjs")
HEADERS="""/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store
"""
REQUIREMENTS={
    "cadre_administratif":"Détermination sociale France-Suisse et structure déclarée selon activité",
    "identite_editeur":"Mentions légales et politique confidentialité vérifiées",
    "hebergement":"Compte et conditions d'hébergement validés, plan gratuit",
    "affiliation":"Admission Alibaba, canal et contenu approuvés",
    "halal":"Revue qualifiée des contrats et offres, périmètre défini",
    "navigateur":"Essai navigateur mobile et ordinateur",
    "autorisation":"Autorisation du propriétaire pour mise en service",
}
def status():
    # Aucune approbation inventée ni simple case utilisateur transformée en preuve.
    return {"mode":"previsualisation_non_publiee","publication_autorisee":False,
            "monetisation_autorisee":False,"budget_autorise_eur":0,
            "validations":{key:{"statut":"non_valide","exigence":label} for key,label in REQUIREMENTS.items()}}
def build(destination):
    target=Path(destination).resolve()
    if target.exists():
        raise FileExistsError("Choisir un nouveau répertoire")
    target.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        temp=Path(tmp)/"preview";temp.mkdir()
        for name in ASSETS:
            p=ROOT/"acquisition"/name
            if p.is_symlink() or not p.is_file():raise ValueError("Asset manquant ou lien symbolique")
            shutil.copyfile(p,temp/name)
        html=(temp/"index.html").read_text()
        if 'name="robots" content="noindex,nofollow"' not in html:raise ValueError("Protection de prévisualisation manquante")
        (temp/"_headers").write_text(HEADERS)
        (temp/"robots.txt").write_text("User-agent: *\nDisallow: /\n")
        manifest={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(temp.iterdir())}
        shutil.move(str(temp),str(target))
    # Manifeste imprimé, pas déposé parmi les assets.
    return {"preview":str(target),"sha256":manifest,**status()}
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--preview-directory",type=Path,required=True)
    args=p.parse_args()
    print(json.dumps(build(args.preview_directory),ensure_ascii=False,indent=2))
