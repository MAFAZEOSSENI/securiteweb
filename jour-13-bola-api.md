# Web Pentest — Jour 13 : BOLA / IDOR dans une API REST

[Ouvrir la version interactive](./jour-13-bola-api.html)

**Parcours :** intermédiaire · Jour 13  
**Durée :** 90 à 120 minutes  
**Environnement :** Node.js, Express et `jsonwebtoken`, localhost uniquement

> **Laboratoire autorisé uniquement.** OrderLab écoute sur `127.0.0.1:3000`. Les comptes, tokens et commandes sont fictifs. L'authentification JWT est vérifiée ; le défaut étudié est l'autorisation sur une commande.

## Objectifs

- Distinguer authentification et autorisation.
- Tester l'accès à une ressource avec deux comptes de laboratoire.
- Corriger le contrôle de propriété côté serveur.
- Vérifier les accès autorisés et refusés après correction.

## Comprendre BOLA / IDOR

Un JWT valide prouve l'identité indiquée par son sujet. Il ne prouve pas qu'un utilisateur peut lire toutes les ressources. BOLA (*Broken Object Level Authorization*), aussi appelé IDOR, survient quand le serveur accepte un identifiant sans vérifier la propriété ou l'autorisation correspondante.

## Construire OrderLab

```bash
mkdir -p ~/web-pentest/jour-13
cd ~/web-pentest/jour-13
npm init -y
npm install express jsonwebtoken
nano server.js
```

```javascript
const express = require("express");
const jwt = require("jsonwebtoken");

const app = express();
app.use(express.json({ limit: "4kb" }));
const secret = process.env.JWT_SECRET;
if (!secret) throw new Error("JWT_SECRET manquant");

const users = [
  { id: "user-001", username: "student", password: "student123" },
  { id: "user-002", username: "bob", password: "bob123" },
];
const orders = [
  { id: "ORD-1001", ownerId: "user-001", product: "Smartphone", total: 85000 },
  { id: "ORD-2001", ownerId: "user-002", product: "Ordinateur", total: 350000 },
];

app.post("/login", (req, res) => {
  const { username, password } = req.body || {};
  const user = users.find(
    (item) => item.username === username && item.password === password
  );
  if (!user) return res.status(401).json({ error: "Identifiants incorrects" });
  const token = jwt.sign({}, secret, {
    subject: user.id,
    expiresIn: "15m",
    algorithm: "HS256",
    issuer: "orderlab.local",
    audience: "orderlab-api",
  });
  return res.json({ token });
});

function authenticate(req, res, next) {
  const match = (req.get("authorization") || "").match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: "Token manquant" });
  try {
    const payload = jwt.verify(match[1], secret, {
      algorithms: ["HS256"],
      issuer: "orderlab.local",
      audience: "orderlab-api",
    });
    if (typeof payload.sub !== "string") {
      return res.status(401).json({ error: "Identité invalide" });
    }
    req.user = { id: payload.sub };
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ error: "Token invalide" });
    }
    return next(error);
  }
}

app.get("/api/orders", authenticate, (req, res) => {
  res.json(orders
    .filter((order) => order.ownerId === req.user.id)
    .map(({ ownerId, ...order }) => order));
});

app.get("/api/orders/:id", authenticate, (req, res) => {
  // Défaut volontaire : la recherche ignore le propriétaire.
  const order = orders.find((item) => item.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Commande introuvable" });
  const { ownerId, ...publicOrder } = order;
  return res.json(publicOrder);
});

app.get("/health", (_req, res) => res.json({ status: "OK" }));
app.listen(3000, "127.0.0.1", () => {
  console.log("OrderLab local sur http://127.0.0.1:3000");
});
```

Lancez avec un secret aléatoire dans le premier terminal :

```bash
export JWT_SECRET="$(openssl rand -hex 32)"
node server.js
```

Les mots de passe en clair simplifient le laboratoire ; en production, utilisez un hachage de mot de passe adapté et ne stockez pas les credentials ainsi.

## Tester deux identités

Dans un deuxième terminal, récupérez les tokens de démonstration :

```bash
TOKEN_A=$(curl -sS -X POST http://127.0.0.1:3000/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"student","password":"student123"}' \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["token"])')
TOKEN_B=$(curl -sS -X POST http://127.0.0.1:3000/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"bob","password":"bob123"}' \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["token"])')
```

Comparez les listes et les commandes :

```bash
curl -i http://127.0.0.1:3000/api/orders \
  -H "Authorization: Bearer $TOKEN_A"
curl -i http://127.0.0.1:3000/api/orders/ORD-2001 \
  -H "Authorization: Bearer $TOKEN_A"
```

Répétez avec `TOKEN_B`. Dans Burp Repeater, modifiez uniquement l'identifiant de la commande et notez le code HTTP et les données renvoyées. Ne testez que les identifiants fictifs de cette API.

### Défi et indices

- **Indice 1 :** comparez `req.params.id` à `req.user.id`.
- **Indice 2 :** la liste filtre déjà le propriétaire ; la route de détail fait-elle de même ?
- **Indice 3 :** l'identifiant d'une ressource n'est jamais une preuve d'autorisation.

## Correction

Recherchez la commande avec son identifiant **et** son propriétaire :

```javascript
const order = orders.find(
  (item) => item.id === req.params.id && item.ownerId === req.user.id
);
if (!order) return res.status(404).json({ error: "Commande introuvable" });
```

Une réponse `404` pour une ressource absente ou non détenue réduit aussi la divulgation d'existence. Pour une base PostgreSQL, incluez les deux conditions dans une requête paramétrée : `WHERE id = $1 AND owner_id = $2`. Un UUID imprévisible ne remplace jamais ce contrôle.

Retestez : le propriétaire doit obtenir sa commande ; l'autre utilisateur doit obtenir `404`; les listes doivent rester filtrées.

## Quiz

1. Que signifie BOLA ?
   - a. Broken Object Level Authorization
   - b. Basic Online Login Authentication
   - c. Browser Object Local Access
2. Quelle est la différence entre authentification et autorisation ?
   - a. Aucune
   - b. L'une vérifie l'identité, l'autre les permissions
   - c. L'une chiffre les données
3. Quel contrôle manque dans la recherche vulnérable ?
   - a. Le port réseau
   - b. La propriété de la ressource
   - c. Le mot de passe
4. Un UUID empêche-t-il à lui seul une IDOR ?
   - a. Oui
   - b. Non
5. Où appliquer le contrôle d'accès ?
   - a. Dans le frontend uniquement
   - b. Dans le backend pour chaque ressource et action

### Réponses

1. **a** — contrôle d'accès au niveau objet.
2. **b** — identité et permissions sont distinctes.
3. **b** — la route détail ne filtre pas le propriétaire.
4. **b** — un identifiant difficile à deviner n'est pas une autorisation.
5. **b** — la décision doit être prise côté serveur.

## Bilan

- [ ] J'ai comparé deux comptes fictifs.
- [ ] J'ai identifié le contrôle manquant.
- [ ] J'ai corrigé la route et retesté les deux cas.
- [ ] J'ai vérifié que les listes restent filtrées.

Arrêtez le serveur avec `Ctrl+C`.

**Prochaine séance :** [SQL Injection dans une API Node.js](./jour-14-sqli-node.md).
