# Web Pentest — Jour 14 : SQL Injection dans une API Node.js

[Ouvrir la version interactive](./jour-14-sqli-node.html)

**Parcours :** intermédiaire à avancé · Jour 14  
**Durée :** 90 à 120 minutes  
**Environnement :** Node.js, Express et SQLite/WASM

> **Laboratoire autorisé uniquement.** SecureShop écoute sur `127.0.0.1:3000`. La base est en mémoire et ne contient que deux comptes fictifs. N'envoyez pas les exemples à un service tiers.

## Objectifs

- Repérer une concaténation dans une requête SQL.
- Comparer les résultats normaux et inattendus dans l'API locale.
- Corriger avec des paramètres liés.
- Vérifier le comportement après correction.

## Préparer l'API de laboratoire

```bash
mkdir -p ~/web-pentest/jour-14
cd ~/web-pentest/jour-14
npm init -y
npm install express sql.js
nano server.js
```

Le code ci-dessous est volontairement vulnérable. Les mots de passe sont fictifs et en clair uniquement pour isoler l'injection.

```javascript
const express = require("express");
const initSqlJs = require("sql.js");

async function startServer() {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.run(`CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE,
    password TEXT,
    role TEXT
  )`);
  db.run(`INSERT INTO users (username, password, role) VALUES
    ('admin', 'admin123', 'admin'),
    ('student', 'student123', 'user')`);

  const app = express();
  app.use(express.json({ limit: "4kb" }));
  app.post("/login", (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== "string" || typeof password !== "string" ||
        username.length > 100 || password.length > 100) {
      return res.status(400).json({ error: "Paramètres invalides" });
    }

    // Défaut volontaire : les valeurs sont intégrées au SQL.
    const query = `SELECT id, username, role FROM users
      WHERE username = '${username}' AND password = '${password}'`;
    try {
      const rows = db.exec(query)[0]?.values || [];
      if (rows.length === 0) {
        return res.status(401).json({ error: "Identifiants incorrects" });
      }
      const [id, name, role] = rows[0];
      return res.json({ user: { id, username: name, role } });
    } catch (error) {
      console.error("Erreur SQL interne");
      return res.status(400).json({ error: "Requête invalide" });
    }
  });

  app.get("/health", (_req, res) => res.json({ status: "OK" }));
  app.listen(3000, "127.0.0.1", () => {
    console.log("SecureShop local sur http://127.0.0.1:3000");
  });
}

startServer().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

Démarrez avec `node server.js`.

## Baseline et investigation

Testez d'abord une connexion légitime et un mot de passe erroné :

```bash
curl -i -X POST http://127.0.0.1:3000/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"student","password":"student123"}'
curl -i -X POST http://127.0.0.1:3000/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"student","password":"incorrect"}'
```

Dans Burp Repeater, comparez le statut et le corps de la réponse en modifiant seulement les champs de cette API locale. Une erreur SQL seule ne suffit pas à démontrer l'impact ; suivez les données jusqu'à la requête.

### Défi et indices

- **Indice 1 :** les apostrophes délimitent des chaînes SQL.
- **Indice 2 :** distinguez la logique SQL des données reçues.
- **Indice 3 :** ne corrigez pas en filtrant uniquement des caractères ; séparez la requête et ses paramètres.

## Correction

Après votre tentative, cette requête de preuve ne doit être envoyée qu'à SecureShop sur localhost :

```bash
curl -i -X POST http://127.0.0.1:3000/login \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'JSON'
{"username":"' OR '1'='1' -- ","password":"x"}
JSON
```

Dans la version vulnérable, la condition modifie la logique SQL et peut sélectionner le premier compte fictif. Cette preuve ne vise aucune base distante.

Utilisez une requête préparée. Remplacez la construction SQL et le bloc de récupération par :

```javascript
const statement = db.prepare(
  "SELECT id, username, role FROM users WHERE username = ? AND password = ?"
);
let user = null;
try {
  statement.bind([username, password]);
  if (statement.step()) user = statement.getAsObject();
} finally {
  statement.free();
}
if (!user) return res.status(401).json({ error: "Identifiants incorrects" });
return res.json({ user });
```

Retestez les deux connexions et les entrées spéciales : une valeur ne doit plus modifier la structure SQL. En PostgreSQL avec `pg`, utilisez `$1`, `$2` et les paramètres séparés ; les noms de colonnes ou tris dynamiques doivent venir d'une liste blanche.

En production, ajoutez des mots de passe hachés (Argon2id ou bcrypt), des privilèges SQL minimaux, des erreurs génériques, une validation serveur et une limitation de débit. Ces mesures ne remplacent pas le paramétrage SQL.

## Quiz

1. Quelle est la cause principale d'une SQLi ?
   - a. Le DNS
   - b. La concaténation de données utilisateur dans le SQL
   - c. CSS
2. Quel opérateur combine les conditions avec au moins une vraie ?
   - a. `AND`
   - b. `OR`
   - c. `ORDER BY`
3. Quelle protection utilise `pg` pour les valeurs SQL ?
   - a. `eval`
   - b. La concaténation
   - c. Les paramètres `$1`, `$2`
4. Une erreur SQL prouve-t-elle à elle seule une SQLi exploitable ?
   - a. Oui
   - b. Non, il faut vérifier le comportement et l'impact
5. Comment stocker les mots de passe en production ?
   - a. En texte brut
   - b. En Base64
   - c. Avec un hachage dédié comme Argon2id ou bcrypt

### Réponses

1. **b** — les données deviennent une partie du code SQL.
2. **b** — `OR` est vrai si au moins une condition l'est.
3. **c** — les paramètres gardent les valeurs séparées.
4. **b** — une erreur est un indice, pas une preuve d'impact.
5. **c** — utilisez un hachage conçu pour les mots de passe.

## Bilan

- [ ] J'ai établi la baseline de l'API.
- [ ] J'ai identifié la concaténation vulnérable.
- [ ] J'ai remplacé la requête par des paramètres liés.
- [ ] J'ai retesté les comptes légitimes et les cas invalides.

Arrêtez le serveur avec `Ctrl+C`.

**Prochaine séance :** [Stored XSS en Node.js](./jour-15-stored-xss-node.md).
