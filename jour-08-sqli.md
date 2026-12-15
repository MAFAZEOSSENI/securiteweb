# Web Pentest — Jour 8 : SQL Injection (SQLi)

[Ouvrir la version interactive](./jour-08-sqli.html)

**Parcours :** débutant intermédiaire · Jour 8  
**Durée :** environ 90 minutes  
**Thème :** OWASP et injection SQL  
**Environnement :** Python, SQLite et `curl`, localhost uniquement

> **Cadre autorisé uniquement.** L'application vulnérable et les exemples de cette leçon sont limités à `127.0.0.1:8002` et à une base SQLite fictive. Ne testez pas les exemples sur un site tiers. Le serveur est volontairement vulnérable ; ne l'exposez jamais à un réseau.

## Objectifs

- Comprendre comment une recherche Web consulte une base SQL.
- Repérer une concaténation non sûre.
- Comparer les résultats normaux et inattendus sur une application locale.
- Corriger la route avec une requête paramétrée.
- Vérifier le comportement après correction.

## 1. Pourquoi une SQLi est possible

Une recherche peut transmettre un paramètre `q` au serveur :

```http
GET /search?q=Laptop HTTP/1.1
Host: 127.0.0.1:8002
```

Une construction vulnérable concatène directement la valeur dans la requête :

```python
query = "SELECT * FROM products WHERE name = '" + user_input + "'"
```

Le moteur SQL peut alors interpréter une partie de l'entrée comme de la syntaxe. L'impact dépend de la requête, des droits SQL et de l'architecture ; une SQLi ne signifie pas automatiquement que toute la base est accessible.

## 2. Préparer l'application locale

Vérifiez les outils :

```bash
python3 --version
sqlite3 --version
curl --version
```

Au besoin :

```bash
sudo apt update
sudo apt install -y sqlite3
```

Créez un dossier de laboratoire et un fichier `app.py` :

```bash
mkdir -p ~/web-pentest/jour-08
cd ~/web-pentest/jour-08
nano app.py
```

Utilisez ce serveur de démonstration. La route de recherche est volontairement vulnérable ; les erreurs SQL détaillées restent dans le terminal, pas dans la réponse HTTP :

```python
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs
import sqlite3
import json

DB = "lab.db"

def init_db():
    with sqlite3.connect(DB) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY,
                name TEXT,
                price INTEGER
            )
        """)
        count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
        if count == 0:
            conn.executemany(
                "INSERT INTO products (name, price) VALUES (?, ?)",
                [
                    ("Laptop", 250000),
                    ("Smartphone", 150000),
                    ("Keyboard", 15000),
                    ("Mouse", 8000),
                    ("Headphones", 25000),
                ],
            )

class Handler(BaseHTTPRequestHandler):
    def send_json(self, status, data):
        body = json.dumps(data, indent=2).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/":
            return self.send_json(200, {
                "application": "SQL Injection Lab",
                "endpoint": "/search?q=product_name"
            })

        if parsed.path != "/search":
            return self.send_json(404, {"error": "Route inconnue"})

        params = parse_qs(parsed.query)
        user_input = params.get("q", [""])[0]
        conn = sqlite3.connect(DB)
        query = (
            "SELECT id, name, price FROM products "
            "WHERE name = '" + user_input + "'"
        )
        try:
            rows = conn.execute(query).fetchall()
        except sqlite3.Error as error:
            print("Erreur SQL du laboratoire :", error)
            return self.send_json(400, {"error": "Requête invalide"})
        finally:
            conn.close()

        results = [
            {"id": row[0], "name": row[1], "price": row[2]}
            for row in rows
        ]
        return self.send_json(200, {"query": user_input, "results": results})

init_db()
server = HTTPServer(("127.0.0.1", 8002), Handler)
print("SQLi Lab local actif sur http://127.0.0.1:8002")
server.serve_forever()
```

Démarrez le serveur :

```bash
python3 app.py
```

## 3. Observer le comportement normal

Dans un deuxième terminal :

```bash
curl -i http://127.0.0.1:8002/

curl -i --get --data-urlencode "q=Laptop" \
  http://127.0.0.1:8002/search

curl -i --get --data-urlencode "q=Tablet" \
  http://127.0.0.1:8002/search
```

Notez la baseline : une recherche `Laptop` renvoie un produit ; `Tablet` renvoie une liste vide.

## 4. Défi SQLi — laboratoire local seulement

Sans consulter le corrigé :

- Testez les recherches normales et inexistantes.
- Envoyez une entrée contenant une apostrophe et comparez la réponse.
- Utilisez une condition logique dans le paramètre de recherche, uniquement sur l'API locale.
- Comparez le code HTTP et le nombre de résultats avec la baseline.
- Expliquez pourquoi le comportement diffère.

| Test | Entrée | Code HTTP | Résultat | Conclusion |
| --- | --- | --- | --- | --- |
| Normal | `Laptop` | ? | ? | ? |
| Inexistant | `Tablet` | ? | ? | ? |
| Apostrophe | `'` | ? | ? | ? |
| Condition logique | À tester localement | ? | ? | ? |

### Indices

- **Indice 1 :** une apostrophe peut fermer la chaîne SQL attendue.
- **Indice 2 :** `1=1` est vrai ; `1=2` est faux.
- **Indice 3 :** inspectez la concaténation de `user_input` dans le code.

## 5. Correction — à consulter après votre tentative

Pour le test local, une condition logique de démonstration peut être envoyée ainsi :

```bash
curl -i --get --data-urlencode "q=' OR '1'='1" \
  http://127.0.0.1:8002/search
```

Dans cette application de laboratoire, l'entrée modifie la condition SQL et peut faire apparaître tous les produits fictifs. **N'envoyez cette requête qu'au serveur local de l'exercice.**

Remplacez la construction vulnérable et l'appel correspondant par une requête paramétrée :

```python
query = """
    SELECT id, name, price
    FROM products
    WHERE name = ?
"""
rows = conn.execute(query, (user_input,)).fetchall()
```

Le moteur reçoit la valeur séparément de la structure SQL. Il ne faut pas se contenter de supprimer les apostrophes ou de bloquer quelques caractères.

Arrêtez le serveur avec `Ctrl+C`, redémarrez `python3 app.py`, puis retestez les recherches normales, l'apostrophe et la condition logique. Après correction, `Laptop` doit toujours fonctionner et l'entrée logique doit être traitée comme une simple valeur.

## 6. Vérifications et mesures défensives

| Test | Avant correction | Après correction |
| --- | --- | --- |
| Recherche normale | Produit trouvé | Produit trouvé |
| Produit inexistant | Liste vide | Liste vide |
| Apostrophe | Peut provoquer une erreur de syntaxe | Traité comme une donnée |
| Condition logique | Peut modifier le filtre | Ne modifie pas la structure SQL |

En production, combinez les requêtes paramétrées, le moindre privilège SQL, la validation des types et longueurs, une gestion d'erreur générique côté client et des journaux protégés. La validation seule ne remplace pas le paramétrage SQL.

## 7. Quiz — SQL Injection

1. Qu'est-ce qui rend la requête vulnérable ?
   - a. L'utilisation de SQLite
   - b. La concaténation directe des entrées utilisateur dans SQL
   - c. L'utilisation de Python
   - d. Le fait que la base soit locale
2. Que signifie SQL Injection ?
   - a. Un problème CSS
   - b. Une modification non autorisée de la logique SQL via une entrée contrôlée
   - c. Un problème DNS
   - d. Une erreur de certificat TLS
3. Quel est le meilleur moyen de corriger cette SQLi ?
   - a. Supprimer tous les espaces
   - b. Bloquer uniquement les apostrophes
   - c. Utiliser une requête paramétrée
   - d. Cacher l'URL
4. Une condition `1=1` est :
   - a. Toujours fausse
   - b. Toujours vraie
   - c. Une commande Python
   - d. Toujours une erreur de syntaxe
5. La validation des entrées seule suffit-elle à prévenir toutes les SQLi ?
   - a. Oui
   - b. Non, les requêtes paramétrées restent essentielles

### Réponses

1. **b.** — l'entrée peut devenir une partie du code SQL.
2. **b.** — l'entrée modifie la logique de la requête.
3. **c.** — utiliser des paramètres liés.
4. **b.** — `1=1` est toujours vrai.
5. **b.** — valider les entrées ne remplace pas le paramétrage.

## 8. Bilan

- [ ] J'ai créé le laboratoire SQLite local.
- [ ] J'ai observé une recherche normale et une recherche sans résultat.
- [ ] J'ai comparé le comportement d'une entrée avec apostrophe.
- [ ] J'ai compris la cause de la SQLi dans le code.
- [ ] J'ai corrigé la requête avec un paramètre lié.
- [ ] J'ai retesté les entrées après correction.

**À retenir :** identifiez l'entrée contrôlée, suivez son chemin dans le code, comprenez la requête générée, comparez le comportement et retestez après correction. Cherchez à comprendre la cause, pas à collectionner des payloads.

**Prochaine séance :** [XSS réfléchie dans une application locale](./jour-09-reflected-xss.md), avec des preuves non destructives.
