# Web Pentest — Jour 21 : IDOR et isolation des données

[Ouvrir la version interactive](./jour-21-idor-postgresql.html)

**Niveau :** intermédiaire à avancé · **Durée :** 90 à 120 minutes

> **Laboratoire autorisé uniquement.** Les utilisateurs, commandes et données sont fictifs et restent dans PostgreSQL local.

## Objectifs

- Examiner les contrôles d'accès d'une API multi-utilisateur.
- Comprendre pourquoi un identifiant non devinable ne suffit pas.
- Restreindre les requêtes à l'utilisateur ou au tenant authentifié.
- Ajouter des tests d'isolation des données.

## IDOR et BOLA

Un contrôle d'accès au niveau objet manque lorsque l'API vérifie la session, mais pas le droit de l'utilisateur sur l'objet demandé. BOLA est le terme courant pour ce défaut dans les API.

## Revue du laboratoire

Reprenez le laboratoire d'API BOLA du [Jour 13](./jour-13-bola-api.html), puis vérifiez les requêtes PostgreSQL.

1. Créez deux utilisateurs et quelques commandes synthétiques.
2. Avec chaque compte, consultez uniquement les commandes qui lui appartiennent.
3. Comparez les réponses du laboratoire pour un identifiant valide mais appartenant à l'autre compte.
4. Vérifiez le corps complet de la réponse, et pas seulement le code de statut.

## Requête scindée par propriétaire

Une requête de lecture devrait inclure le propriétaire authentifié :

```sql
SELECT id, status, total
FROM orders
WHERE id = $1 AND owner_id = $2;
```

Le serveur fournit `$2` depuis la session vérifiée. Le client ne choisit pas le propriétaire. Appliquez le même principe aux mises à jour et suppressions ; vérifiez le nombre de lignes affectées avant de confirmer l'opération.

## Tests

Préparez des tests positifs et négatifs pour les paires utilisateur/objet : propriétaire, autre utilisateur, identifiant inexistant et session absente. Les réponses ne doivent divulguer ni ligne, ni compteur, ni métadonnée appartenant à un autre compte.

## À retenir

L'autorisation est une propriété de chaque action sur chaque objet. Répétez les contrôles au niveau du service et de la base de données, pas seulement dans l'interface.
