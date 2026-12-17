# Web Pentest — Jour 20 : comprendre les trois familles de XSS

[Ouvrir la version interactive](./jour-20-xss.html)

**Niveau :** intermédiaire · **Durée :** 90 à 120 minutes

> **Laboratoire local uniquement.** Utilisez des entrées fictives et confirmez les résultats dans le navigateur local.

## Objectifs

- Distinguer Reflected, Stored et DOM-based XSS.
- Suivre une donnée depuis sa source jusqu'à son contexte de rendu.
- Identifier les sinks DOM dangereux.
- Corriger le rendu et vérifier la correction.

## Les trois catégories

- **Reflected :** une donnée de requête revient dans la réponse immédiate.
- **Stored :** une donnée est conservée puis réaffichée à un ou plusieurs utilisateurs.
- **DOM-based :** le code côté navigateur transporte une valeur non fiable vers un sink DOM.

Le nom de la catégorie ne remplace pas l'analyse du contexte : recherchez la source, les transformations et le sink.

## Investigation locale

Reprenez les exercices XSS DOM et Stored du [Jour 10](./jour-10-stored-dom-xss.html) et du [Jour 15](./jour-15-stored-xss-node.html).

1. Ouvrez les trois fonctionnalités de démonstration dans l'application locale.
2. Utilisez uniquement des valeurs inoffensives et synthétiques.
3. Comparez la réponse HTTP et l'arbre DOM ; repérez où les données sont réinterprétées comme du HTML.
4. Identifiez les sinks tels que `innerHTML`, `outerHTML` ou `document.write`.

## Correction

Pour afficher du texte, créez un nœud ou utilisez `textContent` :

```js
const item = document.createElement("li");
item.textContent = untrustedComment;
commentList.append(item);
```

Pour du texte HTML produit côté serveur, appliquez l'encodage correspondant au contexte. Si du HTML utilisateur est réellement nécessaire, utilisez un assainisseur maintenu et une politique d'éléments autorisés.

Une CSP stricte complète ces mesures, mais ne remplace ni l'encodage ni un rendu DOM sûr.

## Vérifications

- Une valeur de test s'affiche comme du texte.
- Les commentaires précédemment stockés sont aussi rendus de manière sûre.
- Aucune donnée n'est interprétée comme du balisage actif.
- Les tests couvrent les trois chemins de données et les différents contextes.

## À retenir

La protection XSS dépend du contexte de sortie. La validation seule ne rend pas une chaîne sûre pour HTML.
