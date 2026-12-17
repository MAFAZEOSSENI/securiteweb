# Web Pentest — Jour 16 : CSRF et sécurité des sessions

[Ouvrir la version interactive](./jour-16-csrf-sessions.html)

**Niveau :** intermédiaire à avancé · **Durée :** 90 à 120 minutes

> **Laboratoire local uniquement.** Utilisez deux applications de démonstration sur `127.0.0.1` et des comptes fictifs. Ne testez pas de session réelle.

## Objectifs

- Comprendre pourquoi un navigateur joint automatiquement les cookies aux requêtes.
- Distinguer origine et site, et comprendre le rôle des ports.
- Vérifier les attributs `HttpOnly`, `Secure` et `SameSite`.
- Ajouter une protection CSRF aux opérations sensibles.

## Comprendre le scénario

Une CSRF tente de faire envoyer une requête authentifiée par le navigateur sans intention de l'utilisateur. La vulnérabilité dépend des actions acceptées par le serveur et des contrôles de requête ; CORS n'est pas une protection CSRF.

Deux ports différents sur `127.0.0.1` constituent deux origines différentes, mais le port n'entre pas dans la définition du site utilisée par `SameSite`. Ce détail permet d'observer localement la différence entre « same-origin » et « same-site ».

## Préparer l'observation

Reprenez le laboratoire local de sessions du [Jour 11](./jour-11-csrf-sessions.html) et utilisez uniquement les comptes fictifs.

1. Démarrez les deux applications du laboratoire sur leurs ports locaux.
2. Ouvrez l'application de test et la page de simulation sur les ports indiqués par le laboratoire.
3. Dans les outils de développement, relevez les cookies, l'en-tête `Origin` et la requête d'une action de test.
4. Comparez une requête légitime à une requête qui ne comporte pas de preuve anti-CSRF. Ne ciblez aucun service extérieur.

## Défense à appliquer

Associez un token aléatoire à la session, transmettez-le avec le formulaire ou un en-tête dédié, puis comparez-le côté serveur avant toute modification d'état. Par exemple, avec une session Express déjà configurée :

```js
const { randomBytes, timingSafeEqual } = require("node:crypto");

function ensureCsrfToken(req, _res, next) {
  req.session.csrfToken ??= randomBytes(32).toString("hex");
  next();
}

function requireCsrf(req, res, next) {
  const expected = req.session.csrfToken;
  const provided = req.get("x-csrf-token");
  const expectedBuffer = Buffer.from(expected || "");
  const providedBuffer = Buffer.from(provided || "");
  if (!expected || !provided || expectedBuffer.length !== providedBuffer.length ||
      !timingSafeEqual(expectedBuffer, providedBuffer)) {
    return res.sendStatus(403);
  }
  next();
}
```

Appliquez le contrôle aux routes qui changent l'état. Validez aussi `Origin` comme défense complémentaire. Configurez les cookies de session avec `HttpOnly`, `Secure` en HTTPS et une politique `SameSite` adaptée. `SameSite` ne remplace pas systématiquement un token.

## Vérifications

- Une requête valide, avec la session et le token correspondant, réussit.
- Un token absent, erroné ou associé à une autre session est refusé avec `403`.
- Une requête de lecture ne modifie aucun état.
- Les données restent fictives et le serveur écoute uniquement sur l'interface loopback.

## À retenir

L'authentification prouve qui est connecté ; la protection CSRF vérifie que l'action provient d'une requête attendue. N'utilisez pas `GET` pour modifier des données.
