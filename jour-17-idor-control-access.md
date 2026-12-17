# Web Pentest — Jour 17 : IDOR et contrôle d'accès

[Ouvrir la version interactive](./jour-17-idor-control-access.html)

**Niveau :** intermédiaire · **Durée :** 90 à 120 minutes

> **Laboratoire autorisé uniquement.** Les commandes et comptes de ce chapitre s'appliquent à une API locale et à des objets synthétiques.

## Objectifs

- Différencier authentification et autorisation.
- Repérer les contrôles d'accès manquants sur une ressource.
- Comprendre les notions IDOR et BOLA.
- Vérifier l'isolation des objets entre deux utilisateurs de test.

## Comprendre IDOR

Une API peut authentifier correctement un utilisateur tout en oubliant de vérifier qu'il possède le document ou la commande demandée. Un identifiant difficile à deviner ne remplace pas une autorisation côté serveur.

## Laboratoire local

Prolongez le laboratoire BOLA local du [Jour 13](./jour-13-bola-api.html), avec deux comptes de test.

1. Utilisez deux identités fictives, Alice et Bob, et deux commandes synthétiques.
2. Dans Burp Repeater, envoyez une requête normale vers l'API locale et notez l'identité authentifiée et l'objet retourné.
3. Dans le laboratoire seulement, comparez le comportement quand Alice demande un objet appartenant à Bob.
4. Consignez le statut HTTP et vérifiez que le corps ne contient pas les données de l'autre compte.

N'effectuez pas cette vérification sur un compte ou une API tiers.

## Correction

L'autorisation doit être liée à l'utilisateur authentifié et à l'objet demandé. Par exemple :

```js
const order = orders.find(
  (item) => item.id === req.params.id && item.ownerId === req.user.id,
);

if (!order) return res.sendStatus(404);
return res.json(order);
```

Pour une base SQL, imposez la propriété dans la requête elle-même :

```sql
SELECT id, status, total
FROM orders
WHERE id = $1 AND owner_id = $2;
```

Le second paramètre doit provenir de l'identité authentifiée, jamais d'un champ contrôlé par le client.

## Vérifications

Construisez une matrice avec les lignes Alice/Bob et les colonnes commande Alice/commande Bob. Chaque utilisateur doit accéder à ses propres objets, et ne jamais recevoir les objets de l'autre. Ajoutez un test de non-régression pour chaque combinaison.

## À retenir

Contrôlez chaque action et chaque objet côté serveur. Masquer un bouton ou remplacer les identifiants par des valeurs aléatoires ne corrige pas un défaut d'autorisation.
