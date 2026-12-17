# Web Pentest — Jour 23 : SQL Injection aveugle et prévention

[Ouvrir la version interactive](./jour-23-blind-sqli.html)

**Niveau :** intermédiaire à avancé · **Durée :** 90 à 120 minutes

> **Cadre strict :** tests manuels et non destructifs dans une application locale, avec un jeu de données synthétique. Pas d'énumération automatisée ni de test hors laboratoire.

## Objectifs

- Comprendre pourquoi une injection SQL peut être invisible dans le corps de réponse.
- Reconnaître les signaux booléens et les variations de temps.
- Corriger la cause par des requêtes paramétrées.
- Écrire des tests de non-régression sans extraire de données.

## Comprendre le signal

Dans une SQLi aveugle, l'application ne révèle pas directement le résultat de la requête. Un changement de branche logique ou un délai peut servir de signal. Ce comportement est une raison de corriger rapidement, pas une invitation à récupérer des données.

Une mesure de durée isolée n'est pas une preuve : charge, réseau et cache peuvent la faire varier. Une comparaison doit rester dans un environnement contrôlé et ne doit pas retarder artificiellement une base partagée.

## Laboratoire local

Reprenez l'application SQL locale du [Jour 14](./jour-14-sqli-node.html) avec ses données synthétiques.

1. Examinez les journaux SQL et le code d'une recherche utilisant uniquement les données factices.
2. Comparez les réponses à des entrées normales, absentes et contenant de la ponctuation, sans demander d'information supplémentaire à la base.
3. Repérez les différences de statut, de taille ou de chemin d'exécution.
4. Ne lancez pas d'outil d'extraction automatisée et ne testez aucun hôte distant.

## Correction et tests

Utilisez les paramètres liés de la base, par exemple `WHERE name = $1`. Ajoutez des tests qui vérifient que des chaînes inhabituelles restent des valeurs et que le nombre de résultats est celui attendu. Contrôlez également que les erreurs SQL détaillées ne sont pas renvoyées au client.

## À retenir

Les SQLi booléennes et temporelles ont la même cause que les autres injections : une requête construite sans séparation fiable entre code et données.
