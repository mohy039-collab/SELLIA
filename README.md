# SELLIA · Phase 4

[Conseiller public de simulation](https://mohy039-collab.github.io/SELLIA/)

Les exemples et vendeurs du parcours acheteur sont fictifs. L’analyse se fait dans le navigateur par classification bayésienne et extraction de contraintes en français. Quatre familles couvertes. Le moteur demande les paramètres manquants, trie les offres compatibles par coût et refuse celles qui dépassent le budget. Les prix, options et commissions de ce banc d’essai sont entièrement simulés. Le passage au vendeur est une navigation locale, sans transaction. La référence et les étapes de la simulation restent dans sessionStorage sur Pages. Aucun message, profil ou événement de visite n'est envoyé à SELLIA par cette page. Les journaux techniques de l'hébergeur sont indépendants.

Le tableau de bord authentifié, ses données, ses brouillons et ses accès sont hébergés séparément du dépôt public. L’ancienne interface d’observation ne sert pas d’espace privé. Le workflow interroge uniquement des totaux publics pour prioriser les recherches. acquisition.py ajoute deux contrôles thématiques par cycle sur des fenêtres de 730 jours sans conserver de texte utilisateur. Un volume de questions ne prouve ni achat ni trafic pour SELLIA.

Tests supplémentaires avec node parcours.test.mjs et python3 mobile.py https://mohy039-collab.github.io/SELLIA/. Le banc comparatif ia/banc.mjs prend le chemin du modèle GGUF et un fichier de résultats en arguments, après installation des dépendances du dossier ia. Douze cas synthétiques à sortie contrainte. Les modèles génératifs ne reçoivent pas les messages des visiteurs.

---

# SELLIA · Phase 3

[Application](https://mohy039-collab.github.io/SELLIA/) · [Journal et arrêt du workflow](https://github.com/mohy039-collab/SELLIA/actions/workflows/veille.yml)

Observation publique. Aucun compte partenaire, message, achat, paiement, formulaire de conversion, identifiant d’affiliation ou collecte de coordonnées. Les liens ordinaires renvoient aux sources. La simulation reste indépendante. Le BOAMP de phase 2 est archivé et son planificateur remplacé.

## Lecture économique

Les 32 fiches de programmes.json décrivent les conditions trouvées sur les pages officielles le 19 décembre 2026. Un point d’interrogation désigne une information non établie, jamais une autorisation. La compatibilité avec la situation juridique du propriétaire reste à examiner. La présence d’un tarif ne vaut ni admission ni prévision de revenu.

Les douze hypothèses de preuves.json dépendent du même programme Viator, avec des prestations différentes. Relevés ponctuels sur des pages susceptibles de changer selon la date et la devise. Pour chacune, un délai moyen entre réservation et prestation est documenté. Neuf affichent aussi un compteur récent. Les avis sont cumulés et ne représentent pas un nombre de ventes. Les prix de départ par personne sont multipliés par 8 % et arrondis au centime en supposant une assiette intégralement éligible. Le prix réellement payé, les exclusions, les remises, annulations, taxes et frais éventuels peuvent modifier le résultat. Le délai de 30 jours porte sur le clic et la réservation, pas sur la date de départ. Le seul encaissement constaté est zéro.

Les guides en français, comparateurs et calculateurs proposés sont des hypothèses organiques. Les requêtes éditoriales ne sont pas des volumes de recherche mesurés. Pas de publication ni de promotion sur les forums. Après les autorisations, il faudrait mesurer visites qualifiées, clics suivis, ventes attribuées, annulations et versements avant de classer par bénéfice net. Un cumul de commissions unitaires ne fournirait aucune prévision fiable.

## Automatisation

Sur le dépôt public SELLIA, GitHub Actions utilise un runner Linux standard à 05 h 27 et 17 h 27 UTC, avec limite de 12 min par passage. Déclenchement manuel possible. Sur la page Actions, choisir Disable workflow pour suspendre et annuler séparément un job déjà lancé. Ne pas activer de runner payant. [Tarifs](https://docs.github.com/en/billing/concepts/product-billing/github-actions) et [limitations de planification](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) incluant retards, omissions et suspension possible après 60 jours sans activité. Aucun service 24 h/24 garanti.

Le moteur privilégie les dossiers avec barème et demande récente puis explore aussi des offres professionnelles chiffrables. Les montants USD et EUR ne sont pas additionnés. Douze pages de programmes sont éligibles à une comparaison périodique de mentions publiques, une par passage, avec contrôle préalable de robots.txt et abstention si inaccessible. Ce contrôle ne valide pas toutes les clauses. Une disparition des repères écarte le programme de la sélection automatique. Aucune actualisation automatique des fiches Viator. Réexaminer leurs conditions et offres avant toute décision. La découverte de nouveaux programmes et la qualification de nouveaux produits restent manuelles.

Qwen choisit parmi les options calculées, propose un format et un obstacle à vérifier. Seuls des choix de schéma fermé sont acceptés. Une erreur entraîne une sélection déterministe signalée. L’API [Stack Exchange](https://api.stackexchange.com/docs/advanced-search) renvoie uniquement un total de questions contenant un terme dans le titre sur 365 jours. Ce signal secondaire ne qualifie jamais un achat. Après un résultat positif, attendre 7 jours, après zéro 28 jours et après erreur 24 h. Les dossiers, décisions et erreurs sont conservés dans le fichier memoire.json de la branche bulletin. Le journal affiche jusqu’à 120 cycles, Git conserve les états antérieurs. La version publique peut être retardée par le cache. Le premier essai local sur la location de voiture précède l’exclusion des programmes sans tarif.

## Choix IA sans abonnement

[Qwen2.5 0.5B Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) quantifié Q4_K_M, 491 400 032 octets, CPU, poids publics avec empreinte SHA-256 vérifiée. Aucune facturation par jeton. Limites choisies de 1 536 jetons de contexte, 120 en sortie et 140 secondes par décision. Dépend du téléchargement et de la capacité du runner. Le petit modèle ne juge ni une clause juridique ni la qualité d’un prospect. Aucun entraînement de ses poids. Réutilisation des résultats via la mémoire de sélection.

[GitHub Models](https://docs.github.com/en/github-models) est annoncé retiré dans la documentation consultée. [Gemini API](https://ai.google.dev/gemini-api/docs/rate-limits) nécessite un projet avec quotas dépendant du modèle et du compte. Aucun quota vérifié pour SELLIA et aucun compte créé. Pas de basculement vers une API facturée.

## Vérification

Python 3.11+, curl, Node 22+ sur Linux x64. Exécuter python3 -m unittest et node engine.test.mjs. Pour reproduire la décision, suivre les étapes du workflow dans une copie, puis python3 rentabilite.py. Le script actualise la mémoire locale. Sans modèle le repli est explicite. Pour le parcours Chromium tactile, Playwright Python et Chromium installés, lancer python3 mobile.py https://mohy039-collab.github.io/SELLIA/.
