# Web Pentest — Jour 9 : Reflected XSS

[Ouvrir la version interactive](./jour-09-reflected-xss.html)

**Parcours :** intermédiaire débutant · Jour 9  
**Durée :** environ 90 minutes  
**Environnement :** Python, navigateur et `curl`, localhost uniquement

> **Laboratoire autorisé uniquement.** Le serveur vulnérable écoute sur `127.0.0.1:8081`. N'envoyez pas les exemples à un site tiers et ne liez pas le serveur à une interface réseau.

## Objectifs

- Distinguer Reflected, Stored et DOM-based XSS.
- Suivre une donnée depuis le paramètre `q` jusqu'au HTML rendu.
- Confirmer une exécution avec une preuve locale non destructive.
- Corriger l'affichage avec un encodage adapté au contexte.

## Comprendre la Reflected XSS

Une XSS apparaît quand une donnée contrôlée par l'utilisateur est interprétée comme du contenu actif par le navigateur. Dans une Reflected XSS, la donnée d'une requête est immédiatement réinjectée dans la réponse HTML.

- **Reflected :** entrée de la requête → réponse immédiate.
- **Stored :** entrée enregistrée puis affichée plus tard à un ou plusieurs utilisateurs.
- **DOM-based :** JavaScript côté navigateur prend une donnée non fiable et l'envoie vers un sink dangereux.

Un paramètre n'est pas vulnérable par nature : il faut vérifier son chemin jusqu'au contexte de sortie.

## Créer le laboratoire

Créez `~/web-pentest/jour-09/app.py`, puis démarrez le serveur :

```bash
mkdir -p ~/web-pentest/jour-09
cd ~/web-pentest/jour-09
nano app.py
python3 app.py
```

Le code ci-dessous est volontairement vulnérable : la valeur `q` est insérée dans le HTML sans encodage.

```python
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, urlparse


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
        parsed = urlparse(self.path)
        if parsed.path == "/":
            return self.send_html(200, """
                <!doctype html><meta charset="utf-8">
                <title>ShopLab</title>
                <h1>ShopLab — Recherche produit</h1>
                <form action="/search">
                  <label>Produit <input name="q"></label>
                  <button>Rechercher</button>
                </form>
            """)

        if parsed.path == "/search":
            query = parse_qs(parsed.query).get("q", [""])[0]
            page = f"""<!doctype html>
                <meta charset="utf-8">
                <title>Résultats</title>
                <h1>Résultats</h1>
                <p>Vous avez recherché : {query}</p>
                <a href="/">Retour</a>"""
            return self.send_html(200, page)

        return self.send_html(404, "<h1>Page introuvable</h1>")


HTTPServer(("127.0.0.1", 8081), Handler).serve_forever()
```

## Observer et tester

Dans un deuxième terminal :

```bash
curl -i http://127.0.0.1:8081/
curl -iG --data-urlencode "q=Laptop" http://127.0.0.1:8081/search
```

Utilisez Burp Proxy et Repeater pour observer la requête `GET /search?q=...` et la réponse HTML. Repeater affiche la réponse, mais n'exécute pas son JavaScript : confirmez le rendu dans le navigateur intégré, toujours sur localhost.

Pour le laboratoire seulement, envoyez une preuve inoffensive telle que `<script>alert('XSS lab')</script>`. Le navigateur devrait afficher la boîte de dialogue. Le paramètre `q` est la source ; l'insertion de `{query}` dans le paragraphe est le sink côté serveur.

### Défi et indices

Consignez le comportement de `Laptop`, d'une valeur inconnue et d'une entrée avec des caractères HTML. Expliquez le type de XSS, la ligne en cause et comment vérifier la correction.

- **Indice 1 :** comparez les caractères reçus par le serveur et le HTML renvoyé.
- **Indice 2 :** le navigateur interprète-t-il les chevrons comme du texte ou des balises ?
- **Indice 3 :** cherchez un encodage HTML avant l'insertion dans le paragraphe.

## Correction

Dans le serveur, échappez la donnée selon le contexte de texte HTML :

```python
import html

safe_query = html.escape(query, quote=True)
page = f"<p>Vous avez recherché : {safe_query}</p>"
```

Répétez la recherche normale et la preuve de laboratoire. L'entrée doit s'afficher comme du texte et ne plus être interprétée. Pour du texte dans le DOM, préférez aussi `textContent` à `innerHTML`. Une CSP restrictive apporte une défense supplémentaire, mais ne remplace pas l'encodage contextuel.

## Quiz

1. Quelle XSS réinjecte immédiatement une valeur de requête dans la réponse ?
   - a. Stored XSS
   - b. Reflected XSS
   - c. DOM-only
   - d. SQL Injection
2. Quel est le paramètre de ce laboratoire ?
   - a. `id`
   - b. `q`
   - c. `role`
   - d. `csrf`
3. Quel outil confirme l'exécution du JavaScript ?
   - a. La réponse Repeater seule
   - b. Le navigateur
   - c. DNS
   - d. SQLite
4. Quelle protection convient au texte HTML ?
   - a. `html.escape`
   - b. Supprimer tous les espaces
   - c. Cacher l'URL
   - d. CORS
5. CSP remplace-t-elle l'encodage de sortie ?
   - a. Oui
   - b. Non, c'est une défense complémentaire

### Réponses

1. **b** — la valeur est réfléchie dans la réponse immédiate.
2. **b** — le formulaire transmet `q`.
3. **b** — Repeater ne lance pas le code comme un navigateur.
4. **a** — utilisez l'encodage adapté au contexte.
5. **b** — la CSP ne corrige pas la cause.

## Bilan

- [ ] J'ai lancé le serveur sur localhost.
- [ ] J'ai suivi `q` jusqu'à la réponse.
- [ ] J'ai utilisé une preuve locale non destructive.
- [ ] J'ai corrigé avec `html.escape` et retesté.

Arrêtez le serveur avec `Ctrl+C`.

**Prochaine séance :** [Stored XSS et DOM-based XSS](./jour-10-stored-dom-xss.md).
