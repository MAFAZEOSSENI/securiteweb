# Web Pentest — Jour 6 : Burp Suite, interception HTTP et Repeater

[Ouvrir la version interactive](./jour-06-burp-suite.html)

**Parcours :** débutant · Jour 6  
**Durée :** 75 à 90 minutes  
**Thème :** analyse manuelle HTTP  
**Environnement :** Burp Suite Community et application locale uniquement

> **Périmètre strict :** utilisez le navigateur intégré de Burp uniquement avec `http://127.0.0.1:8000`. N'interceptez ni ne modifiez des échanges vers des sites tiers. Les identifiants et le cookie ci-dessous sont fictifs et ne doivent jamais être réutilisés.

## Objectifs

- Comprendre le rôle du proxy Burp.
- Intercepter et lire une requête HTTP locale.
- Retrouver les échanges dans HTTP History.
- Modifier et rejouer des valeurs avec Repeater.
- Observer `Set-Cookie` et `Cookie` dans un flux de démonstration.
- Relever des faiblesses sans confondre l'exercice avec une authentification réelle.

## 1. Burp et les échanges HTTP

Le proxy Burp se place entre le navigateur et l'application. Il permet d'observer les requêtes et réponses, de suspendre une requête, puis de la transmettre ou de la modifier.

| Outil | Usage dans la séance |
| --- | --- |
| Proxy / Intercept | Suspendre ou transmettre une requête |
| HTTP History | Retrouver les requêtes et réponses précédentes |
| Repeater | Modifier et rejouer une requête manuellement |
| Decoder | Encoder ou décoder certaines valeurs |

Une requête peut contenir une méthode, un chemin, des en-têtes, des cookies et un corps. Par exemple :

```http
GET /search?q=phone HTTP/1.1
Host: 127.0.0.1:8000
Cookie: lab_session=demo-session
```

Dans Burp, limitez le périmètre à l'application de laboratoire et laissez l'interception désactivée lorsque vous ne souhaitez pas suspendre les requêtes.

## 2. Préparer l'environnement

Sur Kali, lancez Burp Suite Community :

```bash
burpsuite
```

Si nécessaire :

```bash
sudo apt update
sudo apt install -y burpsuite
```

Utilisez le navigateur intégré, normalement configuré pour le listener local Burp `127.0.0.1:8080`. L'application du laboratoire utilisera le port **8000** pour éviter le conflit avec ce listener.

## 3. Créer ShopLab local

Dans un terminal :

```bash
mkdir -p ~/web-pentest/jour-06
cd ~/web-pentest/jour-06
nano lab.py
```

Ajoutez ce serveur simplifié, puis enregistrez-le :

```python
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs
import json

class LabHandler(BaseHTTPRequestHandler):
    def send_json(self, status, data, headers=None):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        params = parse_qs(parsed.query)

        if parsed.path == "/":
            return self.send_json(200, {
                "message": "ShopLab - Burp Training",
                "routes": ["/search", "/login", "/profile"]
            })

        if parsed.path == "/search":
            query = params.get("q", [""])[0]
            products = ["Laptop", "Smartphone", "Headphones", "Keyboard"]
            results = [item for item in products if query.lower() in item.lower()]
            return self.send_json(200, {"query": query, "results": results})

        if parsed.path == "/profile":
            cookie = self.headers.get("Cookie", "")
            if "lab_session=demo-session" in cookie:
                return self.send_json(200, {
                    "username": "demo",
                    "role": "user",
                    "message": "Profil fictif de laboratoire"
                })
            return self.send_json(401, {"error": "Authentification requise"})

        return self.send_json(404, {"error": "Route inconnue"})

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != "/login":
            return self.send_json(404, {"error": "Route inconnue"})

        length = int(self.headers.get("Content-Length", 0))
        params = parse_qs(self.rfile.read(length).decode())
        username = params.get("username", [""])[0]
        password = params.get("password", [""])[0]

        if username == "demo" and password == "demo123":
            return self.send_json(200, {"message": "Connexion de démonstration réussie"}, {
                "Set-Cookie": "lab_session=demo-session; Path=/"
            })
        return self.send_json(401, {"error": "Identifiants fictifs incorrects"})

server = HTTPServer(("127.0.0.1", 8000), LabHandler)
print("ShopLab local actif sur http://127.0.0.1:8000")
server.serve_forever()
```

Le compte, le mot de passe et la session sont **volontairement simplifiés et prévisibles** pour observer les échanges. Ce n'est pas un système de connexion réutilisable.

Démarrez le serveur :

```bash
python3 lab.py
```

Dans un deuxième terminal :

```bash
curl -i http://127.0.0.1:8000/
curl -i 'http://127.0.0.1:8000/search?q=phone'
curl -i http://127.0.0.1:8000/profile
```

La route de profil sans cookie renvoie `401`.

## 4. Missions Burp

### A — Intercepter une requête

1. Dans le navigateur intégré de Burp, ouvre `http://127.0.0.1:8000/`.
2. Dans **Proxy → Intercept**, active temporairement l'interception.
3. Recharge la page et observe la requête.
4. Repère méthode, chemin, en-têtes et hôte.
5. Clique **Forward** pour la transmettre.
6. Désactive l'interception lorsque tu veux naviguer sans suspension.

### B — Examiner HTTP History

Dans **Proxy → HTTP History**, sélectionne la requête vers `/`. Compare requête et réponse : code HTTP, `Content-Type`, JSON, en-têtes et taille. Effectue ensuite une recherche locale :

```text
http://127.0.0.1:8000/search?q=phone
```

Repère le paramètre `q=phone` dans la requête.

### C — Rejouer avec Repeater

1. Dans HTTP History, sélectionne la requête `/search?q=phone`.
2. Choisis **Send to Repeater**.
3. Remplace `phone` par `laptop`, puis clique **Send**.
4. Essaie ensuite `keyboard`, `unknown` et une valeur vide.
5. Compare les corps et codes de réponse.

Reste sur les chemins et données fictives du laboratoire.

### D — Observer le cookie de démonstration

En local, envoie une connexion fictive :

```bash
curl -i -X POST http://127.0.0.1:8000/login \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'username=demo&password=demo123'
```

Repère la réponse `Set-Cookie`. Dans le navigateur intégré, utilise uniquement les valeurs fictives `demo` et `demo123`, puis consulte `/profile`. Dans HTTP History, observe le `Cookie` renvoyé par le navigateur.

Le cookie de démonstration est statique, prévisible et ne comporte volontairement pas les attributs de sécurité. Il ne représente pas une session réelle.

## 5. Défi et indices

Réalisez cet audit comportemental uniquement sur ShopLab :

- Interceptez un GET et repérez ses paramètres.
- Rejouez une recherche dans Repeater et comparez une valeur trouvée, une valeur absente et une valeur vide.
- Observez le POST fictif et les champs envoyés.
- Relevez `Set-Cookie`, puis le `Cookie` envoyé vers `/profile`.
- Notez trois observations, un risque éventuel et une recommandation pour chacune.

| Élément | Observation | Risque potentiel | Recommandation |
| --- | --- | --- | --- |
| Paramètre `q` | ? | ? | ? |
| POST `/login` | ? | ? | ? |
| Cookie de laboratoire | ? | ? | ? |
| `/profile` | ? | ? | ? |

**Indices :** GET place souvent les paramètres dans l'URL ; `Set-Cookie` est envoyé par le serveur ; `Cookie` est renvoyé par le navigateur. Examinez `HttpOnly`, `Secure`, `SameSite`, la prévisibilité et la durée de vie du cookie.

## 6. Correction et mesures défensives

Le cookie du laboratoire n'est pas une session sécurisée : sa valeur est constante et devinable ; il ne possède ni `HttpOnly`, ni `SameSite`, ni expiration. En HTTP, il ne peut pas être protégé par `Secure`. Les identifiants de démonstration sont codés en dur.

Pour une application réelle :

- utiliser un identifiant de session cryptographiquement aléatoire et le valider côté serveur ;
- définir `HttpOnly`, `Secure` avec HTTPS et une politique `SameSite` adaptée ;
- renouveler l'identifiant après authentification, expirer et révoquer les sessions ;
- protéger les actions contre CSRF lorsque nécessaire ;
- valider les entrées et appliquer les autorisations côté serveur ;
- ne jamais utiliser les identifiants de démonstration sur un vrai compte.

## 7. Quiz — Burp Suite

1. Quel est le rôle principal de Burp Proxy ?
   - a. Compiler JavaScript
   - b. Intercepter et analyser des communications HTTP autorisées
   - c. Créer une base SQL
   - d. Modifier les permissions Linux
2. À quoi sert Repeater ?
   - a. Scanner des ports UDP
   - b. Rejouer et modifier manuellement une requête
   - c. Créer des utilisateurs Linux
   - d. Installer TLS
3. Quel en-tête serveur demande au navigateur de stocker un cookie ?
   - a. `Cookie`
   - b. `Set-Cookie`
   - c. `Authorization`
   - d. `Accept`
4. Quel en-tête le navigateur renvoie généralement pour transmettre un cookie ?
   - a. `Set-Cookie`
   - b. `Cookie`
   - c. `Content-Length`
   - d. `Origin`
5. `HttpOnly` sert principalement à :
   - a. Chiffrer le cookie
   - b. Limiter l'accès au cookie depuis JavaScript
   - c. Bloquer tous les POST
   - d. Remplacer HTTPS

### Réponses

1. **b.** — observer et intercepter les échanges autorisés.
2. **b.** — rejouer et modifier manuellement les requêtes.
3. **b. `Set-Cookie`** — le serveur demande de stocker un cookie.
4. **b. `Cookie`** — le navigateur renvoie le cookie.
5. **b.** — `HttpOnly` empêche l'accès normal au cookie depuis JavaScript ; il ne chiffre pas le cookie.

## 8. Bilan

- [ ] J'ai lancé Burp Suite et utilisé son navigateur intégré.
- [ ] J'ai intercepté une requête HTTP locale et l'ai transmise.
- [ ] J'ai retrouvé les requêtes dans HTTP History.
- [ ] J'ai envoyé une requête locale à Repeater et modifié `q`.
- [ ] J'ai comparé les réponses de ShopLab.
- [ ] J'ai observé le POST de démonstration.
- [ ] J'ai distingué `Set-Cookie` de `Cookie`.
- [ ] J'ai repéré les faiblesses du cookie fictif.

Arrêtez ShopLab avec `Ctrl+C` lorsque vous avez terminé.

**À retenir :** l'outil ne trouve pas la faille à votre place. Il aide à observer et tester méthodiquement le comportement d'une application dans le périmètre autorisé.

**Prochaine séance :** [IDOR/BOLA et contrôle d'accès](./jour-07-idor-bola.md).
