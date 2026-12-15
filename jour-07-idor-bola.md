# Web Pentest — Jour 7 : IDOR/BOLA et contrôle d'accès

[Ouvrir la version interactive](./jour-07-idor-bola.html)

**Parcours :** débutant · Jour 7  
**Durée :** 75 à 90 minutes  
**Thème :** contrôle d'accès aux ressources  
**Environnement :** API locale, comptes et données fictifs uniquement

> **Périmètre du laboratoire :** les tests ci-dessous utilisent uniquement les identifiants fictifs de l'API sur `127.0.0.1:8001`. Ils ne modifient aucune donnée. N'essayez pas d'accéder aux ressources d'un tiers sans autorisation explicite.

## Objectifs

- Distinguer authentification et autorisation.
- Comprendre IDOR et BOLA.
- Tester l'accès à des objets de laboratoire avec deux identités fictives.
- Repérer l'absence de contrôle au niveau d'une ressource.
- Corriger la route côté serveur et retester les accès légitimes et interdits.

## 1. Authentification n'est pas autorisation

L'authentification répond à « qui êtes-vous ? ». L'autorisation répond à « avez-vous le droit d'accéder à cette ressource ? ».

Si Alice demande sa commande `501`, le serveur peut l'authentifier et lui renvoyer sa commande. Si Alice change ensuite la référence vers la commande fictive `502`, le serveur doit vérifier que cette ressource appartient bien à Alice.

**IDOR** (*Insecure Direct Object Reference*) décrit une référence d'objet manipulable sans contrôle d'accès adéquat. **BOLA** (*Broken Object Level Authorization*) est le terme couramment utilisé pour cette catégorie de défaut dans les API. Un identifiant numérique ou une URL prévisible n'est pas une vulnérabilité à lui seul : le problème est l'absence de contrôle d'autorisation côté serveur.

## 2. Créer l'API vulnérable du laboratoire

Dans le terminal :

```bash
mkdir -p ~/web-pentest/jour-07
cd ~/web-pentest/jour-07
nano app.py
```

Collez le code ci-dessous. Les tokens et les commandes sont entièrement fictifs. L'autorisation sur la propriété de la commande est volontairement absente :

```python
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse
import json

USERS = {
    "alice-demo-token": {"id": "alice", "name": "Alice"},
    "bob-demo-token": {"id": "bob", "name": "Bob"},
}

ORDERS = {
    "501": {
        "id": 501, "owner": "alice",
        "product": "Casque audio", "amount": 15000
    },
    "502": {
        "id": 502, "owner": "bob",
        "product": "Clavier", "amount": 12000
    },
}

class Handler(BaseHTTPRequestHandler):
    def send_json(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def get_user(self):
        auth = self.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return None
        return USERS.get(auth[7:])

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/":
            return self.send_json(200, {
                "message": "IDOR Training API",
                "endpoints": ["/api/me", "/api/orders/501", "/api/orders/502"]
            })

        user = self.get_user()
        if not user:
            return self.send_json(401, {"error": "Authentification requise"})

        if parsed.path == "/api/me":
            return self.send_json(200, {"id": user["id"], "name": user["name"]})

        if parsed.path.startswith("/api/orders/"):
            order_id = parsed.path.rsplit("/", 1)[-1]
            order = ORDERS.get(order_id)
            if not order:
                return self.send_json(404, {"error": "Commande introuvable"})

            # Défaut volontaire : la propriété n'est pas vérifiée.
            return self.send_json(200, order)

        return self.send_json(404, {"error": "Route inconnue"})

server = HTTPServer(("127.0.0.1", 8001), Handler)
print("IDOR Lab local actif sur http://127.0.0.1:8001")
server.serve_forever()
```

Démarrez l'application :

```bash
python3 app.py
```

## 3. Observer les accès du laboratoire

Dans un deuxième terminal, l'API d'accueil et l'accès sans token donnent la baseline :

```bash
curl -i http://127.0.0.1:8001/
curl -i http://127.0.0.1:8001/api/orders/501
```

Sans authentification, la commande doit renvoyer `401`. Simulez ensuite l'identité des deux comptes :

```bash
curl -i -H 'Authorization: Bearer alice-demo-token' \
  http://127.0.0.1:8001/api/me

curl -i -H 'Authorization: Bearer bob-demo-token' \
  http://127.0.0.1:8001/api/me
```

Les tokens de démonstration sont statiques et ne constituent pas une vraie authentification.

### Accès attendus des propriétaires

```bash
curl -i -H 'Authorization: Bearer alice-demo-token' \
  http://127.0.0.1:8001/api/orders/501

curl -i -H 'Authorization: Bearer bob-demo-token' \
  http://127.0.0.1:8001/api/orders/502
```

### Défi d'accès croisé

Utilisez uniquement les deux comptes et objets du laboratoire. Comparez les résultats :

```bash
curl -i -H 'Authorization: Bearer alice-demo-token' \
  http://127.0.0.1:8001/api/orders/502

curl -i -H 'Authorization: Bearer bob-demo-token' \
  http://127.0.0.1:8001/api/orders/501
```

| Utilisateur | Ressource | Propriétaire réel | Code attendu avant correction |
| --- | --- | --- | --- |
| Alice | `501` | Alice | ? |
| Alice | `502` | Bob | ? |
| Bob | `502` | Bob | ? |
| Bob | `501` | Alice | ? |

Question principale : quelle vérification manque entre l'authentification et le renvoi de la commande ?

### Indices progressifs

- Le serveur vérifie-t-il que le token correspond à un utilisateur ? Oui.
- Comparez `user["id"]` avec `order["owner"]`.
- Après avoir trouvé l'objet, vérifiez que son propriétaire correspond à l'identité authentifiée avant de le renvoyer.

## 4. Correction

Dans la route, après avoir trouvé la commande et vérifié qu'elle existe, ajoutez le contrôle de propriété :

```python
if order["owner"] != user["id"]:
    return self.send_json(404, {"error": "Commande introuvable"})

return self.send_json(200, order)
```

Un service peut renvoyer `403` pour signaler le refus ou `404` pour ne pas révéler l'existence de l'objet. La politique doit être cohérente. L'identité doit provenir du contexte d'authentification vérifié par le serveur, jamais d'un `user_id` librement fourni par le client.

Dans une vraie base, on peut intégrer le propriétaire directement à la requête :

```sql
SELECT id, product, amount
FROM orders
WHERE id = ?
  AND user_id = ?;
```

Le deuxième paramètre doit provenir de l'identité authentifiée côté serveur.

Après correction, retestez : accès sans token `401`, Alice sur `501` `200`, Bob sur `502` `200`, accès croisés `403` ou `404`, identifiant inconnu `404`.

## 5. Quiz — IDOR/BOLA

1. L'authentification permet de :
   - a. Vérifier l'identité d'un utilisateur
   - b. Vérifier automatiquement toutes les autorisations
   - c. Désactiver les routes API
   - d. Chiffrer toutes les requêtes SQL
2. Une IDOR/BOLA apparaît principalement lorsqu' :
   - a. Le serveur utilise HTTPS
   - b. Un utilisateur accède à une ressource sans autorisation suffisante
   - c. Le site utilise JavaScript
   - d. Le port 443 est ouvert
3. Modifier `/api/orders/501` en `/api/orders/502` teste :
   - a. Le DNS
   - b. Le contrôle d'accès aux objets
   - c. La compression HTTP
   - d. La version Linux
4. Quelle est la bonne source pour identifier le propriétaire d'une ressource ?
   - a. Un paramètre libre du navigateur
   - b. L'ID de l'URL seulement
   - c. L'identité authentifiée vérifiée et les données de la ressource
   - d. Le `User-Agent`
5. Un UUID garantit-il à lui seul que l'accès est sécurisé ?
   - a. Oui, toujours
   - b. Non, les contrôles d'autorisation restent nécessaires

### Réponses

1. **a.** — vérifier qui est l'utilisateur.
2. **b.** — accès à un objet sans permission adéquate.
3. **b.** — le test porte sur l'autorisation au niveau de l'objet.
4. **c.** — l'identité fiable et la ressource doivent être vérifiées côté serveur.
5. **b.** — des identifiants difficiles à deviner ne remplacent pas l'autorisation.

## 6. Bilan

- [ ] J'ai démarré le laboratoire sur localhost.
- [ ] J'ai vérifié les réponses sans token et avec les tokens fictifs.
- [ ] J'ai consulté les commandes de démonstration des deux comptes.
- [ ] J'ai testé les accès croisés sans modifier les données.
- [ ] J'ai identifié le contrôle d'accès manquant.
- [ ] J'ai corrigé la route et retesté les accès autorisés et refusés.

Arrêtez le serveur avec `Ctrl+C`.

**À retenir :** être authentifié ne signifie pas être autorisé à accéder à toutes les ressources. Vérifiez le contrôle d'accès pour chaque objet et chaque opération.

**Prochaine séance :** [SQL Injection en laboratoire local](./jour-08-sqli.md).
