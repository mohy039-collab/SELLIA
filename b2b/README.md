# SELLIA B2B — Phase 5, prototype isolé
20 décembre 2026. Budget 0 €. Aucun compte, contact, dépense ou engagement.
Ce module ne remplace pas l'application existante. Il ne contient aucun envoi, achat, paiement, identifiant affilié ni activation commerciale. Les résultats d'étude ne sont pas des prospects acquis.

## Audit ciblé
La branche main contient un simulateur acheteur à quatre familles, un moteur d'observation, une veille Stack Exchange de volumes et une veille BOAMP orientée services numériques. Les volumes ne constituent pas des prospects. Le tableau de bord privé et l'hébergement réel n'ont pas été audités. Aucun changement de workflow ou d'interface.
## Exécution
- python3 -m unittest : tests historiques et nouveaux.
- node engine.test.mjs ; node parcours.test.mjs : non-régression historique.
- python3 -m b2b.hunter : lectures agrégées BOAMP, trois thèmes. En cas d'échec, total null ; pas de compteur inventé. Pas de stockage d'entreprises ou de personnes. Les thèmes peuvent se chevaucher, l'agrégat n'est pas une opportunité affiliée ni un indicateur exhaustif.
- b2b.engine.qualify/compare : n'acceptent que des dossiers avec source, permission déclarée, besoin exprimé, quantité, échéance, budget et revue documentée. Ces champs sont des attestations d'entrée, pas une preuve indépendante de vérification. La qualification ne donne aucune autorisation de contact.
- Comparaison sous budget par coût livré en EUR, sans favoritisme de commission. Toutes les composantes doivent être connues ; ne pas assimiler TVA à un coût récupérable sans vérification.
- alibaba_estimate : estimation USD selon barème public daté (nouveau/existant, paliers, bonus FR/CH), sans commission réelle ni autorisation de promotion. Source : https://ads.alibaba.com/help/commission.htm ; à revalider avant usage.
- Source BOAMP : https://www.data.gouv.fr/dataservices/api-bulletin-officiel-des-annonces-des-marches-publics-boamp ; ne jamais contourner la procédure d'un appel d'offres, ni réutiliser les données personnelles.
## Point d'arrêt
Intégrer ultérieurement un registre de sources vérifiées et des preuves de consentement/opposition, puis une source de besoins B2B explicitement autorisée par le programme, catalogue via API officielle, devis vérifiés avec coûts, suivi de commandes et validation du cadre France-Suisse. Pas de déclenchement automatique de ce prototype. Tests réseau et accès authentifiés non validés ici. Ne pas présenter ces tests comme des résultats de prospection.
