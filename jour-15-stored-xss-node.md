# Web Pentest — Jour 15 : Stored XSS en Node.js

[Ouvrir la version interactive](./jour-15-stored-xss-node.html)

**Parcours :** intermédiaire à avancé · Jour 15  
**Durée :** 90 à 120 minutes  
**Environnement :** Node.js, Express et navigateur local

> **Laboratoire autorisé uniquement.** XSSLab écoute sur `127.0.0.1:3000`. Il ne conserve que des commentaires fictifs en mémoire. La preuve proposée ouvre une boîte de dialogue locale et ne collecte aucune donnée.

## Objectifs

- Suivre un commentaire jusqu'au sink navigateur.
- Comprendre pourquoi `innerHTML` interprète une entrée comme du HTML.
- Corriger avec `textContent` et des éléments DOM.
- Vérifier le comportement après correction et ajouter une CSP en défense complémentaire.

## Créer le backend et la page

```bash
mkdir -p ~/web-pentest/jour-15/public
cd ~/web-pentest/jour-15
npm init -y
npm install express
```

Créez `server.js` :

```javascript
const express = require("express");
const path = require("path");

const app = express();
const comments = [];
app.use(express.json({ limit: "2kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/comments", (_req, res) => res.json(comments));
app.post("/api/comments", (req, res) => {
  const { comment } = req.body || {};
  if (typeof comment !== "string" || !comment.trim() || comment.length > 500) {
    return res.status(400).json({ error: "Commentaire invalide" });
  }
  comments.push(comment);
  return res.status(201).json({ message: "Commentaire ajouté" });
});

app.listen(3000, "127.0.0.1", () => {
  console.log("XSSLab local sur http://127.0.0.1:3000");
});
```

Créez `public/index.html` :

```html
<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>XSSLab — Commentaires</title>
  <script src="/app.js" defer></script>
</head>
<body>
  <h1>XSSLab — Avis clients</h1>
  <form id="comment-form">
    <label for="comment">Votre commentaire</label>
    <textarea id="comment" maxlength="500" required></textarea>
    <button>Publier</button>
  </form>
  <p id="status" aria-live="polite"></p>
  <ul id="comments"></ul>
</body>
</html>
```

Créez `public/app.js` avec le rendu vulnérable :

```javascript
const form = document.querySelector("#comment-form");
const input = document.querySelector("#comment");
const list = document.querySelector("#comments");
const status = document.querySelector("#status");

async function loadComments() {
  const response = await fetch("/api/comments");
  if (!response.ok) throw new Error("Impossible de charger les commentaires");
  const comments = await response.json();
  list.innerHTML = comments.map((comment) => `<li>${comment}</li>`).join("");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const response = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ comment: input.value }),
    });
    if (!response.ok) {
      status.textContent = "Erreur lors de la publication.";
      return;
    }
    input.value = "";
    status.textContent = "Commentaire publié.";
    await loadComments();
  } catch (error) {
    console.error("Erreur du laboratoire XSS :", error);
    status.textContent = "Impossible de contacter le serveur local.";
  }
});

loadComments().catch((error) => {
  console.error("Erreur du laboratoire XSS :", error);
  status.textContent = "Impossible de charger les commentaires.";
});
```

Démarrez avec `node server.js`, puis ouvrez `http://127.0.0.1:3000/`.

## Observer et démontrer

La validation de longueur ne constitue pas une protection XSS : la donnée est interprétée plus tard par `innerHTML`. Dans Burp, observez `POST /api/comments`, puis `GET /api/comments`. Pour le laboratoire local seulement, vous pouvez publier `<img src=x onerror=alert('XSS lab')>` et recharger la page. Une boîte de dialogue confirme que le navigateur interprète le commentaire comme du HTML actif.

### Défi et indices

- **Indice 1 :** comparez les données acceptées par le serveur avec la manière dont le navigateur les affiche.
- **Indice 2 :** le sink est la ligne qui affecte `list.innerHTML`.
- **Indice 3 :** créez un `<li>` et insérez le commentaire via `textContent`.

## Correction

Remplacez le rendu construit en chaîne par :

```javascript
list.replaceChildren();
for (const comment of comments) {
  const item = document.createElement("li");
  item.textContent = comment;
  list.append(item);
}
```

En complément, vous pouvez ajouter au backend une politique CSP adaptée à l'application sans scripts inline :

```javascript
app.use((_req, res, next) => {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'"
  );
  next();
});
```

Retestez le commentaire normal et la chaîne HTML. Elle doit apparaître comme texte et ne pas ouvrir de boîte de dialogue. La CSP est une défense supplémentaire, pas un remplacement de la correction du sink.

## Quiz

1. Qu'est-ce qui distingue une Stored XSS ?
   - a. Le contenu est stocké puis interprété lors de l'affichage
   - b. Elle n'utilise qu'un paramètre URL
   - c. Elle concerne uniquement les cookies
2. Quelle propriété interprète une chaîne comme du HTML ?
   - a. `textContent`
   - b. `innerHTML`
   - c. `value`
3. Quelle propriété convient pour insérer un commentaire comme texte ?
   - a. `textContent`
   - b. `eval`
   - c. `document.write`
4. La CSP remplace-t-elle le correctif du code ?
   - a. Oui
   - b. Non, elle complète les protections
5. Où se situe le sink dans ce laboratoire ?
   - a. Dans le rendu DOM utilisant `innerHTML`
   - b. Dans SQLite
   - c. Dans DNS

### Réponses

1. **a** — la donnée persiste et peut être servie à d'autres utilisateurs.
2. **b** — `innerHTML` analyse la chaîne comme du HTML.
3. **a** — `textContent` traite la valeur comme du texte.
4. **b** — la CSP ne remplace pas un rendu sûr.
5. **a** — le sink est dans le JavaScript navigateur.

## Bilan

- [ ] J'ai identifié la source, le stockage et le sink.
- [ ] J'ai reproduit une preuve locale non destructive.
- [ ] J'ai remplacé `innerHTML` par un rendu textuel.
- [ ] J'ai vérifié le résultat et compris le rôle de CSP.

Arrêtez le serveur avec `Ctrl+C`.

**Prochaine séance :** [CSRF et sécurité des sessions](./jour-16-csrf-sessions.html).
