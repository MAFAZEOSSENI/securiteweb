# Web Pentest — Jour 25 : XSS avancée et sécurité du navigateur

[Ouvrir la version interactive](./jour-25-xss-avancee.html)

**Niveau :** intermédiaire à avancé · **Durée :** 90 à 120 minutes

> **Laboratoire local uniquement.** Travaillez avec l'application de démonstration, des contenus factices et un navigateur local.

## Objectifs

- Revoir les trois familles de XSS et suivre sources et sinks.
- Adapter l'encodage au contexte HTML, attribut ou URL.
- Comprendre les limites de CSP et des cookies `HttpOnly`.
- Vérifier la correction avec des tests de rendu.

## Revue des contextes

Une chaîne sûre dans un texte HTML ne l'est pas automatiquement dans un attribut, une URL ou un bloc JavaScript. Préférez construire le DOM avec des API typées. Pour un lien, validez le schéma et l'hôte permis avant de définir `href`, puis affichez son libellé avec `textContent`.

```js
const link = document.createElement("a");
link.href = validatedUrl;
link.textContent = label;
container.append(link);
```

Évitez d'assembler du code HTML ou JavaScript à partir de valeurs non fiables. Si une fonctionnalité exige du HTML riche, utilisez un assainisseur maintenu avec une liste d'éléments et d'attributs autorisés.

## Défense en profondeur

Une CSP restrictive limite certains effets d'une injection, mais ne rend pas un sink dangereux sûr. `HttpOnly` empêche l'accès direct au cookie depuis JavaScript ; il ne prévient pas l'exécution XSS ni les actions que le navigateur peut réaliser.

Exemple de politique à adapter à l'application :

```http
Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'
```

## Retest local

Reprenez les applications DOM et Stored du [Jour 10](./jour-10-stored-dom-xss.html) et du [Jour 15](./jour-15-stored-xss-node.html).

Pour chaque source identifiée, vérifiez un texte normal, des caractères de ponctuation, une valeur invalide et un lien de destination non autorisé. Confirmez que le contenu s'affiche comme attendu et que les protections ne reposent pas seulement sur une boîte de dialogue.

## À retenir

Prévenez l'interprétation de données non fiables à la source du rendu. CSP, cookies et validation d'entrée sont complémentaires, pas des remplacements de l'encodage contextuel.
