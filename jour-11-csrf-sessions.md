# Web Pentest — Jour 11 : CSRF et sécurité des sessions

[Ouvrir la version interactive](./jour-11-csrf-sessions.html)

**Parcours :** intermédiaire · Jour 11  
**Durée :** 90 à 120 minutes  
**Environnement :** Python et deux serveurs locaux

> **Laboratoire autorisé uniquement.** Les serveurs écoutent uniquement sur `127.0.0.1:8082` et `127.0.0.1:8083`. Aucun nom d'hôte ni fichier système n'a besoin d'être modifié.

## Objectifs

- Distinguer authentification, autorisation et protection CSRF.
- Examiner les cookies `HttpOnly`, `SameSite` et `Secure`.
- Comprendre pourquoi une requête inter-origine peut contenir un cookie same-site.
- Vérifier un token CSRF côté serveur.

## Principe

Une CSRF tente de faire envoyer au navigateur authentifié une action qu'il n'a pas souhaitée. Le navigateur joint automatiquement les cookies correspondant à la cible. `HttpOnly` empêche JavaScript de lire le cookie, mais n'empêche pas le navigateur de l'envoyer. CORS ne bloque pas la soumission HTML classique.

Le laboratoire utilise deux ports sur le même hôte : les origines sont différentes, mais le site est le même. Cela permet d'observer pourquoi `SameSite=Lax` n'est pas, à lui seul, une protection suffisante contre toute requête inter-origine.

## Créer l'application victime

Créez `~/web-pentest/jour-11/app.py`. Le token est placé dans le formulaire, mais la route vulnérable ne le vérifie pas.

```python
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs
import html
import secrets

SESSIONS = {}


class Handler(BaseHTTPRequestHandler):
    def send_page(self, status, content, headers=None):
        body = content.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def redirect(self, location, headers=None):
        self.send_response(303)
        self.send_header("Location", location)
        self.send_header("Content-Length", "0")
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.end_headers()

    def current_session(self):
        cookies = SimpleCookie()
        try:
            cookies.load(self.headers.get("Cookie", ""))
        except CookieError:
            return None
        sid = cookies.get("sid")
        return SESSIONS.get(sid.value) if sid else None

    def do_GET(self):
        if self.path in ("/", "/login"):
            return self.send_page(200, """
                <!doctype html><meta charset="utf-8">
                <title>ShopMaster</title><h1>Connexion ShopMaster</h1>
                <form action="/login" method="post">
                  <input name="username" value="student">
                  <input name="password" type="password" value="labpass">
                  <button>Se connecter</button>
                </form>""")
        if self.path == "/profile":
            session = self.current_session()
            if not session:
                return self.redirect("/login")
            token = html.escape(session["csrf"], quote=True)
            email = html.escape(session["email"])
            return self.send_page(200, f"""
                <!doctype html><meta charset="utf-8">
                <title>Profil ShopMaster</title><h1>Mon profil</h1>
                <p>Adresse : {email}</p>
                <form action="/change-email" method="post">
                  <input type="hidden" name="csrf_token" value="{token}">
                  <input type="email" name="email" required>
                  <button>Modifier l'adresse</button>
                </form>""")
        return self.send_page(404, "Page introuvable")

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length).decode("utf-8", errors="replace")
        params = parse_qs(raw, keep_blank_values=True)
        if self.path == "/login":
            if (params.get("username") != ["student"] or
                    params.get("password") != ["labpass"]):
                return self.send_page(401, "Identifiants incorrects")
            sid = secrets.token_urlsafe(32)
            SESSIONS[sid] = {
                "email": "student@example.test",
                "csrf": secrets.token_urlsafe(32),
            }
            return self.redirect("/profile", {
                "Set-Cookie": f"sid={sid}; Path=/; HttpOnly; SameSite=Lax"
            })

        if self.path == "/change-email":
            session = self.current_session()
            if not session:
                return self.send_page(401, "Session absente")
            # Défaut du laboratoire : csrf_token n'est pas vérifié.
            session["email"] = params.get("email", [""])[0]
            return self.redirect("/profile")
        return self.send_page(404, "Route inconnue")


HTTPServer(("127.0.0.1", 8082), Handler).serve_forever()
```

Démarrez l'application avec `python3 app.py`. Connectez-vous sur `http://127.0.0.1:8082/` avec le compte fictif `student / labpass`.

## Démonstration contrôlée

Créez `attacker.html` dans le même dossier :

```html
<!doctype html>
<meta charset="utf-8">
<title>Page locale de démonstration</title>
<h1>Test CSRF local</h1>
<p>Cette page envoie uniquement une adresse fictive au laboratoire.</p>
<form action="http://127.0.0.1:8082/change-email" method="post">
  <input type="hidden" name="email" value="changed-by-lab@example.test">
  <button>Envoyer le test</button>
</form>
```

Servez ce fichier dans un deuxième terminal :

```bash
cd ~/web-pentest/jour-11
python3 -m http.server 8083 --bind 127.0.0.1
```

Après connexion dans le même navigateur, ouvrez `http://127.0.0.1:8083/attacker.html` et cliquez le bouton. Consultez ensuite le profil sur le port `8082`. L'adresse fictive change, car le cookie est envoyé pour une requête same-site et le serveur ne vérifie pas le token. Les ports créent deux origines différentes, mais ne créent pas deux sites différents.

Dans Burp, comparez le formulaire légitime et le test. Le formulaire de profil inclut `csrf_token`; la page de démonstration ne l'inclut pas.

## Correction

Vérifiez un token associé à la session avant de modifier l'état :

```python
import hmac

submitted = params.get("csrf_token", [""])[0]
if not hmac.compare_digest(submitted, session["csrf"]):
    return self.send_page(403, "Token CSRF invalide")
```

Le formulaire légitime envoie ce champ ; la démonstration inter-origine ne le connaît pas. Retestez le formulaire légitime (autorisé), l'absence de token et un token incorrect. En production, combinez token, HTTPS, cookies `Secure`/`HttpOnly`/`SameSite` adaptés et vérification stricte de l'origine pour les actions sensibles. Les requêtes GET ne doivent pas modifier l'état.

## Quiz

1. Que signifie CSRF ?
   - a. Cross-Site Request Forgery
   - b. Cross Server Request Function
   - c. Client Session Firewall
2. Quel attribut limite l'accès direct au cookie depuis JavaScript ?
   - a. `HttpOnly`
   - b. `Path`
   - c. `SameSite`
3. Pourquoi `SameSite=Lax` ne bloque-t-il pas ce test ?
   - a. Les deux origines sont du même site malgré leurs ports différents
   - b. Le cookie n'existe pas
   - c. Burp contourne le navigateur
4. Où vérifier le token CSRF ?
   - a. Uniquement dans le navigateur
   - b. Dans le backend avant l'action sensible
   - c. Dans le CSS
5. CORS bloque-t-il toute soumission de formulaire inter-origine ?
   - a. Oui
   - b. Non

### Réponses

1. **a** — une requête forgée depuis un contexte tiers.
2. **a** — `HttpOnly` masque le cookie aux scripts.
3. **a** — le port différencie l'origine, pas le site.
4. **b** — le serveur doit valider le token.
5. **b** — CORS n'empêche pas à lui seul une soumission HTML.

## Bilan

- [ ] J'ai ouvert les deux serveurs locaux.
- [ ] J'ai observé le cookie et le token du formulaire.
- [ ] J'ai comparé les origines et le site.
- [ ] J'ai vérifié le token côté serveur et retesté.

Arrêtez les deux serveurs avec `Ctrl+C`.

**Prochaine séance :** [JWT, API REST et validation des tokens](./jour-12-jwt-api.md).
