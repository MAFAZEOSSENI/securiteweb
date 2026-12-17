# WebApplicationPentest

Documentation pédagogique en français pour apprendre les bases du pentest d'applications Web. Le parcours alterne notions, laboratoires locaux, défis, corrections et quiz interactifs.

## Introduction

Commencez par [la page d'accueil](./accueil.html) pour découvrir les objectifs, la méthode de travail et le cadre de sécurité. Le bouton « Commencer par la leçon 1 » ouvre ensuite la première leçon.

## Parcours

| Jour | Sujet | Leçon |
| --- | --- | --- |
| 1 | Comprendre HTTP | [Démarrer le parcours](./index.html) |
| 2 | DNS, TCP, ports et TLS | [Ouvrir la leçon](./jour-02-reseau-tls.html) |
| 3 | Node.js et SQL | [Ouvrir la leçon](./jour-03-node-sqli.html) |
| 4 | Linux et permissions | [Ouvrir la leçon](./jour-04-linux-permissions.html) |
| 5 | Reconnaissance Web locale | [Ouvrir la leçon](./jour-05-reconnaissance.html) |
| 6 | Burp Suite et HTTP | [Ouvrir la leçon](./jour-06-burp-suite.html) |
| 7 | IDOR / BOLA | [Ouvrir la leçon](./jour-07-idor-bola.html) |
| 8 | SQL Injection | [Ouvrir la leçon](./jour-08-sqli.html) |
| 9 | Reflected XSS | [Ouvrir la leçon](./jour-09-reflected-xss.html) |
| 10 | Stored et DOM-based XSS | [Ouvrir la leçon](./jour-10-stored-dom-xss.html) |
| 11 | CSRF et sessions | [Ouvrir la leçon](./jour-11-csrf-sessions.html) |
| 12 | JWT et API REST | [Ouvrir la leçon](./jour-12-jwt-api.html) |
| 13 | BOLA / IDOR dans une API | [Ouvrir la leçon](./jour-13-bola-api.html) |
| 14 | SQL Injection avec Node.js | [Ouvrir la leçon](./jour-14-sqli-node.html) |
| 15 | Stored XSS avec Node.js | [Ouvrir la leçon](./jour-15-stored-xss-node.html) |

Chaque leçon interactive possède une source Markdown correspondante. La leçon 1 se trouve dans `index.html`.

## Utilisation

Ouvrez `accueil.html` dans un navigateur pour commencer. Les pages utilisent les ressources statiques `navigation.js` et `navigation.css` pour passer d'une leçon à l'autre, ainsi que `styles.css` et `quiz.js` pour les leçons interactives. Pour les laboratoires qui communiquent avec `localhost`, suivez les commandes indiquées dans la leçon correspondante.

## Cadre de sécurité

Les exemples vulnérables sont destinés uniquement à des laboratoires locaux et à des systèmes pour lesquels vous avez une autorisation explicite. Les serveurs de démonstration sont liés à `127.0.0.1` ; ne les exposez pas à un réseau. Les identifiants, tokens et données de démonstration ne doivent jamais être réutilisés.
# securiteweb
