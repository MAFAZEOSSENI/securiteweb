# Web Pentest — Jour 24 : SSRF et requêtes sortantes sûres

[Ouvrir la version interactive](./jour-24-ssrf.html)

**Niveau :** intermédiaire à avancé · **Durée :** 90 à 120 minutes

> **Laboratoire limité à la machine locale.** N'utilisez aucune URL publique, adresse privée réelle, ressource cloud ou service d'entreprise.

## Objectifs

- Comprendre qu'une SSRF fait effectuer une requête par le serveur.
- Repérer les fonctionnalités qui récupèrent une ressource à partir d'une entrée.
- Comprendre les risques de redirection et de résolution DNS.
- Concevoir une liste d'autorisation et des restrictions réseau.

## Modèle de menace

Une fonction d'import ne devrait pas transformer une URL choisie par le client en accès réseau arbitraire depuis le serveur. Les conséquences possibles dépendent des connexions sortantes et des privilèges du serveur ; ne tentez jamais d'atteindre une métadonnée cloud ou un réseau tiers.

## Laboratoire sans destinations arbitraires

Créez deux services de démonstration avec Node.js. Le premier ne sert qu'un produit fictif sur `127.0.0.1:5001` :

```js
// demo-service.mjs
import express from "express";

const app = express();
app.get("/catalogue", (_req, res) => {
  res.json({ sku: "DEMO-1", name: "Produit fictif" });
});
app.listen(5001, "127.0.0.1");
```

Le second accepte un nom symbolique et le résout vers une seule destination fixe :

```js
// importer.mjs
import express from "express";

const app = express();
const sources = new Map([
  ["catalogue-demo", "http://127.0.0.1:5001/catalogue"],
]);

app.get("/import", async (req, res) => {
  const target = sources.get(req.query.source);
  if (!target) return res.status(400).json({ error: "Source non autorisée" });

  try {
    const response = await fetch(target, {
      redirect: "error",
      signal: AbortSignal.timeout(2000),
    });
    if (!response.ok) return res.status(502).json({ error: "Import indisponible" });
    return res.json(await response.json());
  } catch (error) {
    console.error("Échec de l'import local :", error);
    return res.status(502).json({ error: "Import indisponible" });
  }
});

app.listen(5000, "127.0.0.1");
```

Dans un terminal, installez Express et démarrez chaque service dans un terminal distinct :

```bash
npm init -y
npm install express
node demo-service.mjs
node importer.mjs
```

Testez la source autorisée et un identifiant inconnu :

```bash
curl -i "http://127.0.0.1:5000/import?source=catalogue-demo"
curl -i "http://127.0.0.1:5000/import?source=autre"
```

Les services ne contactent que l'adresse fixe du laboratoire. N'ajoutez pas de paramètre URL arbitraire, ne suivez pas de redirection et n'essayez pas d'autres destinations.

## Défenses en production

- Préférez des destinations fixes ou une liste d'autorisation stricte.
- Si des URL sont indispensables, validez schéma, hôte, port et adresse résolue ; réévaluez chaque redirection.
- Limitez durée, taille de réponse, types de contenu et nombre de requêtes.
- Bloquez les plages non autorisées au niveau réseau et exécutez le service avec peu de privilèges.
- Ne supposez pas qu'une simple comparaison de texte ou qu'un DNS initial suffit.

## À retenir

Le contrôle principal est de ne pas laisser une entrée arbitraire choisir la destination réseau du serveur. La défense applicative doit être renforcée par des règles de sortie réseau.
