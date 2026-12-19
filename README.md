# SELLIA

[Tableau de bord en français](https://mohy039-collab.github.io/SELLIA/)

Développement non commercial. Aucun compte, secret, contact, lien affilié ou paiement. Les six traitements sont déterministes. Aucun modèle génératif ni API payante. Le navigateur n’est pas une frontière de confiance. Les résultats locaux sont modifiables et ne constituent pas une preuve de vente.

## Deux exécutions indépendantes

- Pages sert index.html, style.css, app.mjs, engine.mjs et sources.json. Chrome récent, stockage local et Web Locks requis. Démarrer lance un cycle dans le mode affiché. Seul un onglet ouvert peut avancer, avec suspension possible en arrière-plan. Les données persistent sur cet appareil jusqu’à effacement du stockage. Le mode Observation relit le dernier instantané disponible. Arrêter annule les deux files de cet appareil, les rapports restent consultables.
- Serveur privé avec Node 24 et curl. Depuis ce dossier, lancer `node server.mjs`, puis ouvrir http://127.0.0.1:8787/ sur la même machine. Le serveur lit les séries npm au démarrage de chaque cycle d’observation. Les deux modes peuvent tourner indépendamment. Le processus doit rester lancé. SQLite conserve les états et les tâches dans ~/.sellia/state.db. Pour sauvegarder, arrêter le processus puis copier ce fichier hors dépôt. Pour restaurer, replacer la copie à cet emplacement avant de relancer. Ne jamais exposer ce serveur sans authentification et HTTPS. Pages ne commande pas ce serveur.
- GitHub Actions pourrait actualiser l’instantané public par lots sous réserve des paramètres et quotas. Aucune exécution planifiée distante configurée. Un ordinateur existant allumé peut héberger le processus, avec consommation électrique. Aucune offre permanente gratuite vérifiée.
 
## Fonctionnement

Un cycle se répète 24 h après sa réussite. Trois essais maximum en cas d’erreur. Dernier cycle complet conservé, 150 événements et 90 rapports UTC par mode. Une interruption peut répéter une lecture publique sans créer de nouvelle vente. La simulation classe les produits par commission unitaire pondérée par fiabilité et divisée par concurrence. La recommandation minimise le prix sous budget. La prévision suppose une vente de chaque offre recommandée. Aucun registre de ventes réel connecté.

Observation compare les deux dernières semaines de téléchargements des paquets npm react, three, leaflet et chart.js. Les installations automatiques comptent. Les liens de preuve spécifient la période. Ces indices ne mesurent ni demande solvable ni rentabilité. Le classement décroissant sert à prioriser une vérification humaine. La démo antérieure reste dans le commit 79424d1.

## Accès commerciaux bloqués

Avant toute intégration Awin, Affilae, Effinity ou programme direct, vérifier séparément l’éligibilité, les coûts, les droits de réutilisation du catalogue, les canaux permis et les règles d’attribution et d’annulation. Aucun compte ni droit API vérifié. Prévoir un adaptateur serveur par réseau et une clé unique réseau + transaction, avec preuve distincte du versement. Ne pas transférer ces données vers Pages. Une validation juridique, administrative et technique et une décision explicite du propriétaire sont nécessaires. Aucun commutateur de production fonctionnel.

## Vérification

`node --test` exécute les tests moteur. Avec Playwright Python et Chromium installés, `python mobile.py https://mohy039-collab.github.io/SELLIA/` teste une session isolée et produit deux captures. Sur serveur local utiliser uniquement une base de test, le scénario modifie les files.

## Actualisation et modèle

Sur Pages, moteur arrêté, « Actualiser depuis npm » lit directement les quatre séries publiques sans identifiants. Comme pour toute requête web, le fournisseur voit l’adresse IP de connexion. Le dernier instantané valide est conservé dans le navigateur. Démarrer ensuite le cycle. Le modèle local ajuste une droite sur quatre totaux hebdomadaires et extrapole le cinquième. La projection de téléchargements est expérimentale et sans valeur financière. Aucun achat ni décision commerciale automatisé.

Pour tester la reprise, port 8787 libre, lancer `node integration.mjs`. Le test crée une base temporaire, vérifie les refus HTTP et interrompt son propre serveur en cours de simulation avant redémarrage.
