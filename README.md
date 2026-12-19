# SELLIA · Observation commerciale

[Application publique](https://mohy039-collab.github.io/SELLIA/) · [Journal GitHub Actions](https://github.com/mohy039-collab/SELLIA/actions/workflows/veille.yml)

Le site public présente des analyses de sources publiques sans données de compte. Les douze dossiers relus sont dans dossiers.json. Chaque avis a une date limite et peut être modifié ou retiré. Toujours lire l’avis officiel et ses rectificatifs. Aucun accès aux contacts, envoi, achat, paiement, formulaire de candidature ni lien affilié. L’onglet Simulation ne pilote pas le serveur hébergé.

## Fonctionnement quotidien

Le workflow veille.yml exécute veille.py à 05 h 27 UTC sur un runner Linux standard, également à la demande et après modification du moteur ou de son catalogue. Depuis la page Actions du workflow, choisir Run workflow pour lancer ou Disable workflow pour suspendre. Annuler séparément une exécution déjà en cours. Aucun secret à configurer, seul le jeton éphémère GitHub sert à écrire le bulletin. Conserver le dépôt public. L’exécution est conditionnée au dépôt public SELLIA et à main. Aucun artefact payant.

L’agent acheteurs interroge [l’API ouverte BOAMP](https://boamp-datadila.opendatasoft.com/explore/dataset/boamp/information/) de la DILA. Trois recherches et une recherche ciblée de 100 avis maximum chacune, avec échéance future, dédoublonnage par identifiant et exclusion partielle des faux positifs. Les titres servent au calcul en mémoire. Les informations publiées automatiquement se limitent aux références, dates, scores, catalogue public et état de la collecte. Les noms d’organismes des dossiers sont relus manuellement. Aucun attributaire ou soumissionnaire supposé.

L’agent vendeurs vérifie les mentions de douze offres présélectionnées et de trois pages d’affiliation. Il ne découvre pas seul de nouvelles entreprises. Vérifier manuellement les changements de barème et exclusions. Les liens ne portent aucun identifiant commercial. HubSpot distingue son affiliation éditoriale de l’apport direct de clients. Brevo exige un site avec trafic et un courriel professionnel. Les taux Hostinger varient selon les ventes admissibles. Aucun de ces programmes ne prouve qu’une consultation publique rapporte une commission.

Les règles lexicales limitent les candidats. Un modèle TF-IDF binaire ajusté à chaque collecte les trie par similarité cosinus. Les compteurs de correspondances passées décroissent avec un facteur 0,8. Une correspondance avec programme documenté reçoit quatre points supplémentaires. Un bonus d’exploration favorise les secteurs moins ciblés. La recherche suivante choisit parmi trois thèmes. Un avis récurrent peut influencer plusieurs cycles. L’apprentissage porte sur la couverture documentaire, aucune conversion réelle n’est connue.

La branche bulletin conserve les cycles successifs. Le site lit son feed.json via raw.githubusercontent.com, avec repli sur la copie intégrée de main. Un cache peut retarder l’affichage. En cas d’échec d’une recherche principale ou de chute sous dix correspondances après un bulletin plus fourni, le moteur conserve le dernier bulletin. Surveiller sa date et les échecs dans Actions. Une page fournisseur indisponible peut retirer des correspondances. Les dossiers archivés restent consultables.

## Hébergement et IA à coût nul

- [GitHub Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions) offre les runners standard des dépôts publics. Plafond du job fixé à 9 minutes, [limite de la plateforme](https://docs.github.com/en/actions/reference/limits) de 6 h par job hébergé. [Cron](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) au minimum toutes les 5 minutes, retards ou abandons possibles, désactivation possible après 60 jours sans activité. Aucun service permanent garanti.
- [Cloudflare Workers Free](https://developers.cloudflare.com/workers/platform/limits/) indique 100 000 requêtes par jour, 50 sous-requêtes par invocation et 10 ms CPU par déclenchement Cron. Marge insuffisante pour garantir cette analyse Python et HTML sans adaptation.
- [Qwen via Ollama](https://ollama.com/library/qwen2.5) nécessite hébergement, mémoire et calcul. [Gemini API](https://ai.google.dev/gemini-api/docs/rate-limits) dépend des quotas du modèle et du projet, d’une clé et de conditions de traitement externes. Aucun compte ouvert. Le modèle statistique local fonctionne sans API IA et ne génère pas d’avis inventés.

## Vérification

Python 3.11+ et curl suffisent pour la collecte. Lancer python3 veille.py dans une copie de travail pour recalculer le bulletin. Les tests hors réseau se lancent avec python3 -m unittest et node engine.test.mjs. Le test mobile nécessite Playwright Python et Chromium, puis python3 mobile.py https://mohy039-collab.github.io/SELLIA/. L’ancien moteur de simulation reste accessible par simulation.html. Le serveur SQLite de phase 1 est distinct du workflow et ne doit pas être exposé publiquement.
