# Web Pentest — Jour 10 : Stored XSS et DOM-based XSS

[Ouvrir la version interactive](./jour-10-stored-dom-xss.html)

**Parcours :** intermédiaire · Jour 10  
**Durée :** 90 à 120 minutes  
**Environnement :** Python, SQLite, navigateur et `curl`, localhost uniquement

> **Laboratoire autorisé uniquement.** Le serveur vulnérable écoute sur `127.0.0.1:8082`. Les commentaires sont fictifs. N'envoyez aucun test à un site tiers.

## Objectifs

- Distinguer Stored, Reflected et DOM-based XSS.
- Suivre le commentaire depuis le formulaire jusqu'à SQLite et au rendu.
- Identifier une source et un sink DOM.
- Corriger l'affichage serveur et navigateur.

## Préparer le laboratoire

Créez `~/web-pentest/jour-10/app.py`. Ce serveur utilise une requête SQL paramétrée : la vulnérabilité étudiée concerne le rendu HTML, pas SQL.

```python
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, urlparse
import html
import sqlite3

DB = "comments.db"


def init_db():
    with sqlite3.connect(DB) as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS comments "
            "(id INTEGER PRIMARY KEY, body TEXT NOT NULL)"
        )


def get_comments():
    with sqlite3.connect(DB) as conn:
        return conn.execute(
            "SELECT body FROM comments ORDER BY id DESC"
        ).fetchall()


class Handler(BaseHTTPRequestHandler):
    def send_html(self, status, content):
        body = content.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/":
            comments = "".join(
                f"<li>{body}</li>" for (body,) in get_comments()
            )
            page = f"""<!doctype html><meta charset="utf-8">
                <title>ShopLab — Avis</title>
                <h1>ShopLab — Avis clients</h1>
                <form action="/comments" method="post">
                  <label>Commentaire
                    <textarea name="comment"></textarea>
                  </label>
                  <button>Publier</button>
                </form>
                <h2>Commentaires</h2><ul>{comments}</ul>
                <a href="/dom">Laboratoire DOM</a>"""
            return self.send_html(200, page)

        if path == "/dom":
            page = """<!doctype html><meta charset="utf-8">
                <title>DOM XSS Lab</title><h1>Laboratoire DOM</h1>
                <div id="output"></div>
                <script>
                  const raw = location.hash.slice(1);
                  const input = decodeURIComponent(raw);
                  document.querySelector("#output").innerHTML = input;
                </script>"""
            return self.send_html(200, page)

        return self.send_html(404, "<h1>Page introuvable</h1>")

    def do_POST(self):
        if urlparse(self.path).path != "/comments":
            return self.send_html(404, "Route inconnue")
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length).decode("utf-8", errors="replace")
        comment = parse_qs(raw, keep_blank_values=True).get("comment", [""])[0]
        if not comment.strip() or len(comment) > 500:
            return self.send_html(400, "Commentaire invalide")
        with sqlite3.connect(DB) as conn:
            conn.execute("INSERT INTO comments (body) VALUES (?)", (comment,))
        self.send_response(303)
        self.send_header("Location", "/")
        self.send_header("Content-Length", "0")
        self.end_headers()


init_db()
HTTPServer(("127.0.0.1", 8082), Handler).serve_forever()
```

Démarrez-le avec `python3 app.py`.

## Investigation

Publiez un commentaire normal, puis vérifiez qu'il persiste :

```bash
curl -i -X POST --data-urlencode "comment=Excellent produit !" \
  http://127.0.0.1:8082/comments
curl -i http://127.0.0.1:8082/
```

Pour une preuve visuelle locale, publiez une balise HTML inoffensive comme `<b>TEST HTML</b>`. Vérifiez comment elle apparaît dans la réponse et dans le navigateur. Dans Burp, comparez le `POST /comments` au `GET /`. Le fragment `#...` de `/dom` n'est pas envoyé au serveur ; observez-le dans le navigateur, pas uniquement dans HTTP History.

Pour confirmer l'exécution dans ce laboratoire, utilisez seulement une boîte de dialogue locale, par exemple `<img src=x onerror=alert('XSS lab')>`. Ne tentez aucune lecture de cookie ni exfiltration de données.

Pour tester le sink DOM séparément, ouvrez dans le navigateur local :
`http://127.0.0.1:8082/dom#%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E`.

### Défi et indices

Comparez les deux chemins :

| Critère | Stored XSS | DOM-based XSS |
| --- | --- | --- |
| Source | Commentaire | Fragment de l'URL |
| Stockage nécessaire | Oui | Non |
| Sink | HTML généré par le serveur | `innerHTML` |

- **Indice 1 :** le commentaire est-il conservé après une nouvelle requête ?
- **Indice 2 :** `window.location.hash` est une source ; `innerHTML` est un sink.
- **Indice 3 :** traitez les commentaires comme du texte au moment du rendu.

## Correction

Encodez les commentaires dans le contexte HTML côté serveur :

```python
comments = "".join(
    f"<li>{html.escape(body, quote=True)}</li>"
    for (body,) in get_comments()
)
```

Pour le DOM, évitez de construire du HTML avec une chaîne non fiable :

```javascript
const output = document.querySelector("#output");
output.textContent = decodeURIComponent(location.hash.slice(1));
```

Une donnée stockée en base n'est pas automatiquement fiable. Si une application doit accepter du HTML riche, utilisez un assainisseur reconnu avec une liste d'autorisation stricte. Une CSP est une défense supplémentaire.

## Quiz

1. Quelle caractéristique définit une Stored XSS ?
   - a. Valeur uniquement dans une URL
   - b. Contenu conservé puis affiché
   - c. Connexion SSH
   - d. Erreur SQL
2. Quelle propriété est un sink DOM dangereux pour des données non fiables ?
   - a. `console.log`
   - b. `innerHTML`
   - c. `JSON.stringify`
   - d. `Math.random`
3. Quelle propriété lit le fragment d'URL ?
   - a. `location.hash`
   - b. `location.port`
   - c. `document.title`
   - d. `navigator.language`
4. Quelle méthode affiche une valeur comme texte ?
   - a. `eval`
   - b. `innerHTML`
   - c. `textContent`
   - d. `document.write`
5. Pourquoi encoder une valeur stockée à la sortie ?
   - a. La base de données rend les valeurs fiables
   - b. Une valeur stockée peut toujours être contrôlée par un utilisateur

### Réponses

1. **b** — la donnée est enregistrée puis affichée.
2. **b** — `innerHTML` interprète une chaîne comme HTML.
3. **a** — `location.hash` contient le fragment.
4. **c** — `textContent` insère du texte.
5. **b** — le stockage ne neutralise pas une entrée.

## Bilan

- [ ] J'ai observé la persistance du commentaire.
- [ ] J'ai identifié la source et le sink DOM.
- [ ] J'ai corrigé les deux chemins de rendu.
- [ ] J'ai retesté sans exécution JavaScript.

Arrêtez le serveur avec `Ctrl+C`.

**Prochaine séance :** [CSRF et sécurité des sessions](./jour-11-csrf-sessions.md).
