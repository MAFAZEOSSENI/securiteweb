# Web Pentest — Jour 22 : sécuriser les JWT et les permissions

[Ouvrir la version interactive](./jour-22-jwt-security.html)

**Niveau :** intermédiaire à avancé · **Durée :** 90 à 120 minutes

> **Laboratoire local uniquement.** Les clés et tokens de démonstration ne doivent jamais être réutilisés en production.

## Objectifs

- Vérifier la signature avec un algorithme explicitement autorisé.
- Contrôler l'émetteur, l'audience et la durée de validité.
- Séparer l'authentification des permissions métier.
- Protéger les clés de signature et éviter leur exposition.

## Validation et autorisation

Le serveur doit choisir lui-même l'algorithme et la clé attendus. Il ne doit pas accepter ces paramètres uniquement parce qu'ils figurent dans l'en-tête du token. Une signature valide ne garantit pas non plus que l'utilisateur peut effectuer chaque opération.

## Validation stricte

Reprenez l'API JWT du [Jour 12](./jour-12-jwt-api.html) et appliquez ces contrôles à ses routes locales.

```js
const claims = jwt.verify(token, publicKey, {
  algorithms: ["RS256"],
  issuer: "https://issuer.lab.invalid",
  audience: "sellmaster-api-lab",
});

if (claims.scope !== "orders:read") {
  return res.sendStatus(403);
}
```

Adaptez les claims et les scopes au modèle d'autorisation de l'application. Les clés privées restent dans un gestionnaire de secrets, hors du code source et des journaux.

## Vérifications

- Token absent, expiré, altéré, mauvais émetteur ou mauvaise audience : `401`.
- Token valide sans permission requise : `403`.
- Token valide et permission appropriée : accès autorisé uniquement à la ressource de l'utilisateur.
- Aucun secret, token complet ou clé privée dans les journaux.

Utilisez un token court et synthétique du laboratoire. Ne tentez pas de modifier des tokens réels ni de contourner un contrôle d'accès tiers.

## À retenir

Vérifiez cryptographiquement le token, validez ses claims, puis appliquez l'autorisation sur l'action et la ressource.
