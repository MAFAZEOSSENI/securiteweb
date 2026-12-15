# Web Pentest — Jour 1 : comprendre et analyser HTTP

[Ouvrir la version interactive de cette documentation](./index.html)

**Parcours :** débutant  
**Durée :** 45 à 60 minutes  
**Thème :** fondamentaux du Web  
**Environnement :** laboratoire local sur Kali Linux

> **Règle de sécurité :** les manipulations de cette séance visent uniquement le serveur local que vous démarrez sur `127.0.0.1`. Ne testez pas de système sans autorisation explicite. Le serveur de développement Python utilisé ici n'est pas destiné à être exposé sur un réseau ou utilisé en production.

## Objectifs

À la fin de la séance, vous pourrez :

- expliquer le rôle d'une requête et d'une réponse HTTP ;
- reconnaître les méthodes `GET` et `HEAD` ;
- interpréter quelques codes de statut courants ;
- repérer les en-têtes HTTP dans une réponse ;
- utiliser `curl` pour observer un serveur local.

## 1. Comprendre un échange HTTP

HTTP (*Hypertext Transfer Protocol*) est un protocole de communication entre un client — par exemple un navigateur — et un serveur Web.

Pour demander `/produits`, un client peut envoyer une requête de ce type :

```http
GET /produits HTTP/1.1
Host: example.com
User-Agent: navigateur
Accept: text/html
```

Le serveur renvoie une réponse. Par exemple :

```http
HTTP/1.1 200 OK
Content-Type: text/html
Content-Length: 68

<html><body><h1>Nos produits</h1></body></html>
```

La première ligne de la requête indique la méthode, le chemin et la version HTTP. La première ligne de la réponse contient la version HTTP, le code de statut et son libellé. Les en-têtes donnent des informations complémentaires ; une ligne vide sépare les en-têtes du corps de la réponse.

### Méthodes HTTP courantes

| Méthode | Usage habituel |
| --- | --- |
| `GET` | Récupérer une ressource |
| `HEAD` | Récupérer les en-têtes sans le corps |
| `POST` | Envoyer des données, souvent pour créer ou traiter une ressource |
| `PUT` | Remplacer une ressource |
| `PATCH` | Modifier partiellement une ressource |
| `DELETE` | Demander la suppression d'une ressource |
| `OPTIONS` | Demander les options de communication prises en charge |

L'usage exact d'une méthode dépend de l'application et de la ressource. La présence d'une méthode ne garantit pas qu'une action soit autorisée.

### Codes de statut à connaître

| Code | Signification générale |
| --- | --- |
| `200` | Requête traitée avec succès |
| `201` | Ressource créée |
| `301` | Redirection permanente |
| `302` | Redirection temporaire |
| `400` | Requête incorrecte |
| `401` | Authentification requise ou invalide |
| `403` | Accès refusé |
| `404` | Ressource introuvable |
| `405` | Méthode non autorisée pour cette ressource |
| `500` | Erreur interne du serveur |

Un code de statut décrit le résultat HTTP d'une requête ; il ne constitue pas, à lui seul, une évaluation de la sécurité de l'application.

### En-têtes utiles à reconnaître

- `Host` : nom d'hôte demandé par le client.
- `User-Agent` : description déclarée du client.
- `Content-Type` : type de contenu du corps d'un message.
- `Content-Length` : taille du corps, lorsqu'elle est indiquée.
- `Cookie` et `Set-Cookie` : envoi et définition de cookies.
- `Authorization` : informations d'authentification fournies par le client.
- `Origin` et `Referer` : informations relatives à l'origine ou à la page d'où provient une requête.
- `Access-Control-Allow-Origin` : en-tête de réponse associé à la configuration CORS.

Ces en-têtes aident à comprendre les échanges. Leur présence ou leur absence ne suffit pas à conclure qu'une application est vulnérable.

## 2. Laboratoire local sur Kali Linux

### Prérequis

- Kali Linux ;
- Python 3 ;
- `curl` ;
- deux terminaux.

Vérifiez que les outils sont disponibles :

```bash
python3 --version
curl --version
```

### Préparer une page de test

Dans le premier terminal :

```bash
mkdir -p ~/web-pentest/jour-01
cd ~/web-pentest/jour-01
nano index.html
```

Collez le contenu suivant dans l'éditeur :

```html
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Laboratoire Web Pentest</title>
</head>
<body>
    <h1>Bienvenue dans mon laboratoire</h1>
    <p>Jour 1 : apprentissage HTTP</p>
</body>
</html>
```

Dans `nano`, enregistrez avec `Ctrl+O`, puis `Entrée`, et quittez avec `Ctrl+X`.

### Démarrer le serveur

Toujours dans le premier terminal, lancez :

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Le serveur écoute sur l'interface locale uniquement. Laissez ce terminal ouvert pendant les exercices. Pour l'arrêter, utilisez `Ctrl+C`.

### Observer les échanges avec `curl`

Ouvrez un second terminal.

**1. Requête `GET` avec les en-têtes de réponse :**

```bash
curl -i http://127.0.0.1:8000/
```

Repérez le code de statut, les en-têtes de réponse et le corps HTML.

**2. Détails de l'échange :**

```bash
curl -v http://127.0.0.1:8000/
```

L'option `-v` affiche des informations détaillées, notamment les en-têtes envoyés et reçus. N'utilisez pas cette option sur une requête contenant des informations sensibles que vous ne souhaitez pas voir affichées dans le terminal.

**3. Requête `HEAD` :**

```bash
curl -I http://127.0.0.1:8000/
```

Comparez le code et les en-têtes avec la réponse `GET`. Une réponse à `HEAD` ne contient pas le corps de la ressource.

**4. Chemin absent du laboratoire :**

```bash
curl -i http://127.0.0.1:8000/admin
```

Dans ce laboratoire neuf, aucun fichier ni dossier `admin` n'a été créé : vous devriez donc obtenir `404 Not Found`. Ce résultat décrit uniquement le contenu de ce serveur de test.

## 3. Défi — à faire avant le corrigé

Effectuez les requêtes du laboratoire, puis répondez sans consulter la section « Corrigé ».

### Questions à choix multiple

1. Quel code attendez-vous pour la page d'accueil du laboratoire ?
   - a. `200`
   - b. `301`
   - c. `403`
   - d. `500`
2. Quelle méthode permet de demander les en-têtes sans le corps ?
   - a. `POST`
   - b. `HEAD`
   - c. `DELETE`
   - d. `PATCH`
3. Quel code indique généralement qu'une ressource est introuvable ?
   - a. `200`
   - b. `401`
   - c. `403`
   - d. `404`
4. Quelle option de `curl` affiche des informations détaillées sur l'échange ?
   - a. `-I`
   - b. `-X`
   - c. `-v`
   - d. `-o`
5. Quel en-tête indique le type de contenu d'un message ?
   - a. `Authorization`
   - b. `Content-Type`
   - c. `Referer`
   - d. `Host`

### Défi technique

1. Comparez les réponses `GET` et `HEAD`. Qu'est-ce qui change ?
2. Pourquoi `/admin` renvoie-t-il `404` dans ce laboratoire ?
3. Donnez un exemple d'en-tête de requête et un exemple d'en-tête de réponse observés.
4. Pourquoi une réponse `200` ne prouve-t-elle pas qu'une application est sécurisée ?

### Indices progressifs

- **Indice 1 :** observez la première ligne de chaque réponse.
- **Indice 2 :** comparez ce qui suit les en-têtes pour `GET` et `HEAD`.
- **Indice 3 :** le code `404` concerne la ressource demandée ; il ne signifie pas, à lui seul, que l'accès est interdit.

## 4. Corrigé — à consulter après votre tentative

### Questions à choix multiple

1. **a. `200`** — la page d'accueil est servie par le laboratoire.
2. **b. `HEAD`** — cette méthode demande les en-têtes sans le corps de la réponse.
3. **d. `404`** — ce code indique généralement que la ressource n'a pas été trouvée.
4. **c. `-v`** — l'option affiche des détails de l'échange.
5. **b. `Content-Type`** — cet en-tête indique le type du contenu.

### Défi technique

1. `GET` renvoie normalement le contenu demandé en plus des en-têtes ; `HEAD` renvoie les en-têtes sans le corps.
2. Le serveur de test ne trouve aucun fichier ni dossier correspondant au chemin `/admin`.
3. Par exemple, `Host` est envoyé dans la requête ; `Content-Type` est renvoyé dans la réponse.
4. `200` signifie que la requête a été traitée avec succès. Cela ne vérifie pas les autorisations, l'authentification, la confidentialité des données ni les autres contrôles de sécurité.

## 5. À retenir côté défense

- Un statut `200` ne prouve pas qu'une ressource est accessible aux bonnes personnes seulement.
- Les contrôles d'authentification et d'autorisation doivent être effectués côté serveur pour chaque ressource protégée.
- Les méthodes HTTP acceptées doivent correspondre aux besoins de l'application et être autorisées de façon cohérente.
- Les réponses ne devraient pas exposer d'informations techniques sensibles.
- Les applications réelles doivent protéger leurs communications avec HTTPS et configurer leurs cookies et en-têtes de sécurité selon leurs besoins.

## 6. Bilan de la séance

- [ ] J'ai vérifié que Python 3 et `curl` sont disponibles.
- [ ] J'ai créé la page et démarré le serveur sur `127.0.0.1`.
- [ ] J'ai observé une réponse `GET` et une réponse `HEAD`.
- [ ] J'ai analysé le résultat du chemin absent.
- [ ] Je sais distinguer une requête HTTP d'une réponse HTTP.
- [ ] J'ai répondu au défi technique avant de lire le corrigé.

**À retenir :** HTTP est le protocole qui structure les échanges entre le client et le serveur. Savoir lire ces échanges est une base essentielle avant d'étudier le comportement de sécurité d'une application.

**Prochaine séance :** [DNS, ports, TCP, HTTPS et TLS](./jour-02-reseau-tls.md), toujours dans un environnement local ou explicitement autorisé.
