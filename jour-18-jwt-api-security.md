# Web Pentest — Jour 18 : JWT et authentification des API

[Ouvrir la version interactive](./jour-18-jwt-api-security.html)

**Niveau :** intermédiaire à avancé · **Durée :** 90 à 120 minutes

> **Périmètre du laboratoire :** API locale, comptes de démonstration et tokens non réutilisables.

## Objectifs

- Distinguer le décodage d'un JWT de la vérification de sa signature.
- Comprendre l'en-tête, le payload et la signature.
- Vérifier les dates et le contexte d'un token.
- Protéger les routes d'une API locale.

## Comprendre un JWT

Un JWT signé contient généralement trois parties encodées. L'encodage du payload n'est pas du chiffrement : son contenu peut être lu. La signature permet de détecter une modification seulement si le serveur la vérifie avec la clé et l'algorithme attendus.

Ne placez aucun secret dans le payload et ne faites pas confiance à un rôle simplement parce qu'il y est écrit.

## Analyse locale

Reprenez l'API JWT de démonstration du [Jour 12](./jour-12-jwt-api.html).

1. Connectez-vous à l'API de démonstration et observez le token émis pour un utilisateur fictif.
2. Décodez son contenu hors ligne pour identifier les claims, sans les considérer comme authentiques.
3. Envoyez le token à une route de lecture locale et comparez la réponse à une requête sans token.
4. Dans ce laboratoire, modifiez un caractère du token et vérifiez que l'API le rejette. N'utilisez pas de tokens réels.

## Vérification côté serveur

Avec `jsonwebtoken`, la vérification doit fixer explicitement les paramètres de confiance :

```js
const claims = jwt.verify(token, publicKey, {
  algorithms: ["RS256"],
  issuer: "https://issuer.lab.invalid",
  audience: "web-pentest-lab",
});
```

Après vérification, contrôlez les permissions requises pour la route. Gardez les clés privées hors du dépôt, utilisez une clé différente par environnement et refusez les tokens expirés ou destinés à une autre application.

## Vérifications

- Un token signé et valide est accepté pour la bonne audience.
- Un token altéré, expiré ou destiné à une autre audience est refusé.
- Le décodage seul ne donne jamais accès à une route protégée.
- Les permissions sont contrôlées indépendamment de la présence du token.

## À retenir

Un JWT n'est pas une preuve d'identité tant que sa signature et ses claims ne sont pas vérifiés côté serveur.
