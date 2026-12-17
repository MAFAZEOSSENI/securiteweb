# Web Pentest — Jour 19 : SQL Injection avec Node.js et PostgreSQL

[Ouvrir la version interactive](./jour-19-sqli-postgresql.html)

**Niveau :** intermédiaire · **Durée :** 90 à 120 minutes

> **Laboratoire local uniquement.** Utilisez une base PostgreSQL de démonstration, des comptes fictifs et une application liée à `127.0.0.1`.

## Objectifs

- Comprendre comment une concaténation mélange données et syntaxe SQL.
- Repérer une requête non paramétrée dans Node.js.
- Corriger la cause avec les paramètres de `node-postgres`.
- Vérifier que les résultats restent limités aux données prévues.

## Comprendre la cause

Une injection SQL est possible quand une entrée utilisateur est assemblée comme une partie de la requête. Le problème est la construction de la requête, pas le caractère « spécial » d'une valeur particulière.

Ne faites pas d'essais sur une base partagée ou réelle. Dans le laboratoire, utilisez seulement les enregistrements factices prévus.

## Laboratoire

Prolongez l'application SQL locale du [Jour 14](./jour-14-sqli-node.html) et utilisez uniquement sa base fictive.

1. Démarrez PostgreSQL et l'application de démonstration sur la machine locale.
2. Effectuez une recherche normale, puis comparez les requêtes observées dans les journaux du laboratoire.
3. Examinez le code du point d'entrée de la recherche et repérez toute concaténation SQL.
4. Rejouez une entrée ordinaire contenant une apostrophe dans l'application locale et observez que les données ne changent pas.

## Correction

Séparez la requête et ses valeurs. Avec `node-postgres` :

```js
const result = await pool.query(
  "SELECT id, name FROM products WHERE name = $1",
  [searchTerm],
);
```

Les paramètres conviennent aux valeurs. Pour un nom de colonne ou un ordre de tri, utilisez une liste blanche de choix autorisés plutôt qu'une concaténation libre.

## Vérifications

- La recherche normale retourne les enregistrements attendus.
- Les entrées inhabituelles sont traitées comme des données.
- La requête ne retourne pas d'autres comptes ou tables.
- Les journaux n'exposent ni mots de passe ni informations sensibles.

## À retenir

Les requêtes préparées sont la protection principale contre l'injection SQL. L'échappement manuel et le filtrage de caractères ne sont pas des substituts fiables.
