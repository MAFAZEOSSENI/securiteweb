# Web Pentest — Jour 3 : JavaScript, Node.js et SQL

[Ouvrir la version interactive de cette documentation](./jour-03-node-sqli.html)

**Parcours :** débutant · Jour 3 sur 9  
**Durée :** 75 à 90 minutes  
**Thème :** développement Web sécurisé  
**Environnement :** Kali Linux, API et base de données locales

> **Laboratoire autorisé uniquement.** L'exercice SQLi ci-dessous utilise des données fictives et une API liée à `127.0.0.1`. Le code vulnérable ne doit jamais être déployé sur un réseau. Générez un mot de passe propre à ce laboratoire et ne le partagez pas.

## Objectifs

À la fin de la séance, vous pourrez :

- expliquer le rôle de Node.js, Express et d'une base de données dans une API ;
- lire des requêtes SQL élémentaires ;
- reconnaître le risque d'une concaténation SQL ;
- reproduire une SQLi dans l'application locale de l'exercice ;
- corriger cette faille avec validation et requête paramétrée ;
- distinguer la protection SQLi du contrôle d'autorisation.

## 1. Comment une application Web communique avec sa base

Lorsqu'un client demande des données, le serveur reçoit une requête HTTP, choisit une route, traite les paramètres, interroge la base de données puis renvoie une réponse, souvent au format JSON.

```text
curl → HTTP → Node.js / Express → SQL → MariaDB
                           ← réponse JSON ← résultats
```

### Express

```js
const express = require('express');
const app = express();

app.get('/api/users', (req, res) => {
  res.json({ message: 'Liste des utilisateurs' });
});

app.listen(3000, '127.0.0.1');
```

- `require('express')` charge la bibliothèque Express.
- `app.get()` associe une route à une méthode HTTP.
- `req` représente la requête entrante et `res` la réponse.
- `res.json()` renvoie du JSON.
- L'adresse `127.0.0.1` limite l'écoute à la machine locale.

### SQL

SQL sert à interroger et modifier des bases relationnelles :

```sql
SELECT id, username FROM users WHERE id = 1;
```

Les principales instructions incluent `SELECT`, `INSERT`, `UPDATE` et `DELETE`. Les clauses `WHERE`, `AND`, `OR` et les jointures servent à définir quelles lignes traiter.

### Pourquoi la concaténation est risquée

Dans l'exemple volontairement vulnérable ci-dessous, la valeur contrôlée par le client est directement insérée dans la chaîne SQL :

```js
const id = req.query.id;
const sql = `SELECT * FROM users WHERE id = ${id}`;
const [rows] = await db.query(sql);
```

Le serveur ne sépare pas les données de l'utilisateur de la structure de la requête. Une valeur spécialement construite peut alors modifier la logique SQL.

## 2. Laboratoire local : API et SQLi

Le laboratoire utilise Node.js, Express, MariaDB, `mysql2` et `curl`. Les commandes ci-dessous ne ciblent que les services de la machine locale.

### Étape 1 — Installer et vérifier les outils

Sur Kali :

```bash
sudo apt update
sudo apt install -y nodejs npm mariadb-server

node --version
npm --version
mariadb --version

sudo systemctl start mariadb
```

### Étape 2 — Créer une base de données de test

Générez un mot de passe unique pour ce laboratoire :

```bash
openssl rand -hex 24
```

Gardez cette valeur localement pour les étapes suivantes. Ouvrez ensuite le client MariaDB :

```bash
sudo mariadb
```

Dans MariaDB, créez une base réservée à cet exercice, la table et des données fictives. Remplacez `REMPLACER_PAR_LE_SECRET_LOCAL` par le mot de passe généré. La commande `DROP TABLE` ci-dessous supprime la table `users` de cette seule base de laboratoire si elle existe déjà.

```sql
CREATE DATABASE IF NOT EXISTS webpentest_day3;
USE webpentest_day3;

DROP TABLE IF EXISTS users;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100),
    email VARCHAR(150),
    role VARCHAR(50)
);

INSERT INTO users (username, email, role)
VALUES
('amina', 'amina@example.test', 'client'),
('karim', 'karim@example.test', 'client'),
('admin', 'admin@example.test', 'admin');

CREATE USER IF NOT EXISTS 'pentest_lab'@'127.0.0.1'
IDENTIFIED BY 'REMPLACER_PAR_LE_SECRET_LOCAL';

GRANT SELECT ON webpentest_day3.*
TO 'pentest_lab'@'127.0.0.1';

FLUSH PRIVILEGES;
EXIT;
```

Le compte de l'application ne reçoit que le privilège `SELECT`, nécessaire à cette API. Le principe du moindre privilège limite l'impact d'une erreur.

### Étape 3 — Créer le projet Node.js

```bash
mkdir -p ~/web-pentest/jour-03
cd ~/web-pentest/jour-03
npm init -y
npm install express mysql2
```

### Étape 4 — Écrire l'API vulnérable du laboratoire

Créez `server.js` :

```js
const express = require('express');
const mysql = require('mysql2/promise');

const app = express();
const db = mysql.createPool({
  host: '127.0.0.1',
  user: 'pentest_lab',
  password: process.env.DB_PASSWORD,
  database: 'webpentest_day3',
  connectionLimit: 5,
});

app.get('/api/users', async (req, res) => {
  const id = req.query.id;

  try {
    const sql = `
      SELECT id, username, email, role
      FROM users
      WHERE id = ${id}
    `;
    const [rows] = await db.query(sql);
    res.json(rows);
  } catch (error) {
    console.error('Erreur de requête dans le laboratoire', error);
    res.status(500).json({ error: 'Erreur interne' });
  }
});

app.listen(3000, '127.0.0.1', () => {
  console.log('API locale active sur http://127.0.0.1:3000');
});
```

> Cette route est **volontairement vulnérable** pour démontrer la cause de la SQLi. Ne l'exposez jamais à un réseau : elle n'est liée qu'à l'interface locale.

### Étape 5 — Démarrer l'API

Dans `~/web-pentest/jour-03`, saisissez le même secret local que celui utilisé à la création du compte MariaDB. La saisie masquée évite de l'ajouter à l'historique de commandes :

```bash
read -rsp 'Mot de passe MariaDB du laboratoire : ' DB_PASSWORD
printf '\n'
export DB_PASSWORD
node server.js
```

Ne partagez pas la valeur saisie. L'API doit annoncer qu'elle écoute sur `127.0.0.1:3000`.

### Étape 6 — Faire une requête normale

Dans un deuxième terminal :

```bash
curl -i 'http://127.0.0.1:3000/api/users?id=1'
```

La réponse JSON devrait contenir uniquement l'utilisateur de test dont l'identifiant vaut `1`.

### Étape 7 — Démontrer la SQLi dans le laboratoire

**Uniquement sur l'API locale créée pour cet exercice**, envoyez :

```bash
curl -i 'http://127.0.0.1:3000/api/users?id=1%20OR%201%3D1'
```

Dans ce code vulnérable, la valeur décodée est ajoutée directement à la requête. Celle-ci devient équivalente à :

```sql
SELECT id, username, email, role
FROM users
WHERE id = 1 OR 1=1;
```

Comme `1=1` est vrai, les trois lignes fictives sont retournées. C'est une SQLi démontrée dans une base de laboratoire, et non une méthode à tester sur un service tiers.

## 3. Défi — corriger la route

Avant de consulter le corrigé, modifiez la route afin de :

1. expliquer pourquoi `id` représente un risque lorsqu'il est concaténé ;
2. accepter seulement un identifiant numérique entier strictement positif ;
3. séparer les paramètres de la requête SQL avec `db.execute()` et un `?` ;
4. retester le payload du laboratoire et constater qu'il ne retourne plus plusieurs lignes ;
5. vérifier qu'un identifiant légitime continue de fonctionner.

### Indices progressifs

- **Indice 1 :** les paramètres HTTP sont des entrées non fiables ; vérifiez-les côté serveur.
- **Indice 2 :** utilisez `Number()` puis `Number.isSafeInteger()` et vérifiez que l'identifiant est supérieur à zéro.
- **Indice 3 :** avec `mysql2`, utilisez `db.execute(sql, [id])` et un paramètre `?`.

## 4. Corrigé technique — à consulter après votre tentative

Valider la forme de l'identifiant et utiliser une requête préparée protège la structure SQL contre ce type de manipulation :

```js
app.get('/api/users', async (req, res) => {
  if (typeof req.query.id !== 'string') {
    return res.status(400).json({ error: 'Identifiant invalide' });
  }

  const id = Number(req.query.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Identifiant invalide' });
  }

  try {
    const [rows] = await db.execute(
      `SELECT id, username, email, role
       FROM users
       WHERE id = ?`,
      [id],
    );
    return res.json(rows);
  } catch (error) {
    console.error('Erreur de lecture des utilisateurs', error);
    return res.status(500).json({ error: 'Erreur interne' });
  }
});
```

La validation améliore la qualité de l'entrée, mais c'est le paramètre lié à `?` qui empêche la valeur de devenir une partie du code SQL. Le serveur ne renvoie pas les détails internes de l'erreur au client.

**Important :** une requête préparée n'autorise pas automatiquement l'accès aux données d'un autre utilisateur. L'authentification et les contrôles d'autorisation restent nécessaires pour chaque ressource (risques IDOR/BOLA).

## 5. Mesures défensives

| Mauvaise pratique | Bonne pratique |
| --- | --- |
| Concaténer une entrée dans une chaîne SQL | Utiliser des requêtes préparées avec paramètres liés |
| Faire confiance aux données du navigateur | Valider les entrées côté serveur |
| Utiliser un compte SQL administrateur | Accorder uniquement les privilèges nécessaires |
| Renvoyer les erreurs SQL détaillées au client | Journaliser côté serveur et renvoyer une erreur générique |
| Omettre les tests de paramètres | Tester les cas valides et invalides |

## 6. Quiz — Node.js et SQLi

1. Quelle bibliothèque connecte ici Node.js à MariaDB ?
   - a. Axios
   - b. `mysql2`
   - c. Mongoose
   - d. Sequelize
2. Quel est le risque principal de la concaténation SQL ?
   - a. Elle ralentit toujours le serveur
   - b. Elle peut permettre de modifier la structure de la requête
   - c. Elle chiffre les données
   - d. Elle supprime automatiquement les tables
3. Quel symbole représente un paramètre dans la requête préparée de l'exemple ?
   - a. `#`
   - b. `&`
   - c. `?`
   - d. `@`
4. À quoi sert `Number.isSafeInteger()` ?
   - a. Vérifier qu'une valeur est un entier sûr
   - b. Chiffrer une chaîne
   - c. Créer une table SQL
   - d. Démarrer Express
5. Une requête préparée empêche-t-elle automatiquement l'accès non autorisé aux données d'un autre utilisateur ?
   - a. Oui, toujours
   - b. Non, les autorisations doivent aussi être vérifiées

### Corrigé du quiz

1. **b. `mysql2`** — le pilote utilisé pour connecter l'API Node.js à MariaDB.
2. **b.** — une entrée concaténée peut modifier la structure de la requête.
3. **c. `?`** — le marqueur de paramètre dans l'exemple.
4. **a.** — cette fonction vérifie qu'un nombre est un entier représentable sans perte de précision.
5. **b.** — la requête préparée protège contre la SQLi, pas contre une autorisation manquante.

## 7. Bilan du laboratoire

- [ ] J'ai installé Node.js, Express et `mysql2`.
- [ ] J'ai créé une base et une table réservées à ce laboratoire.
- [ ] J'ai compris le rôle de la route Express.
- [ ] J'ai effectué une requête SQL normale sur l'API locale.
- [ ] J'ai reproduit la SQLi uniquement sur `127.0.0.1`.
- [ ] J'ai compris pourquoi la requête vulnérable renvoie trois lignes.
- [ ] J'ai remplacé la concaténation par une requête préparée.
- [ ] J'ai vérifié que la requête normale fonctionne encore.

Pour terminer, arrêtez le serveur Node.js avec `Ctrl+C`. Ne laissez pas la version vulnérable accessible sur un réseau.

**À retenir :** comprendre comment les données circulent du client au code puis à la base aide à trouver et corriger la cause d'une vulnérabilité. Les requêtes préparées, la validation côté serveur, le moindre privilège et les contrôles d'accès sont complémentaires.

**Prochaine séance :** [Linux, permissions et exposition de fichiers sensibles](./jour-04-linux-permissions.md).
