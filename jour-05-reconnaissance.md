# Web Pentest — Jour 5 : reconnaissance Web et surface d'attaque

[Ouvrir la version interactive](./jour-05-reconnaissance.html)

**Parcours :** débutant · Jour 5  
**Durée :** 75 à 90 minutes  
**Thème :** reconnaissance et cartographie  
**Environnement :** Kali Linux, cible locale uniquement

> **Autorisation obligatoire.** Les commandes de cette leçon visent uniquement le serveur de démonstration lancé sur `127.0.0.1`. N'effectuez pas de scan ni de fingerprinting sur une adresse tierce sans autorisation explicite.

## Objectifs

- Utiliser Nmap pour examiner un port du laboratoire local.
- Utiliser WhatWeb et `curl` pour observer une application locale.
- Découvrir des ressources documentées par `robots.txt`.
- Cartographier des routes et distinguer une observation d'une vulnérabilité confirmée.

## 1. Qu'est-ce que la reconnaissance ?

Avant de tester les fonctionnalités, un auditeur autorisé définit le périmètre, observe les services accessibles, examine les routes Web puis organise les pistes d'audit.

| Phase | Exemple |
| --- | --- |
| Définir la cible | Adresse explicitement autorisée |
| Reconnaissance réseau | Port et service du laboratoire |
| Reconnaissance Web | Pages, en-têtes et technologies observés |
| Cartographie | Routes et fonctionnalités à vérifier |

La reconnaissance active interagit avec le système. Dans cette séance, toutes les interactions restent sur la boucle locale.

### Nmap et WhatWeb

Nmap peut identifier des ports ouverts et tenter d'identifier les services. WhatWeb observe certaines technologies et métadonnées Web. Ces résultats fournissent des indices : un port ouvert ou une version détectée ne prouve pas à lui seul l'existence d'une vulnérabilité.

Une application peut exposer plusieurs éléments : pages de connexion, API, formulaires, ressources statiques, routes administratives et fichiers laissés par erreur. Il faut relever les observations avant de conclure.

## 2. Construire ShopLab

Vérifiez les outils :

```bash
nmap --version
whatweb --version
curl --version
```

Au besoin, sur Kali :

```bash
sudo apt update
sudo apt install -y nmap whatweb curl
```

Créez un petit site fictif :

```bash
mkdir -p ~/web-pentest/jour-05/lab
cd ~/web-pentest/jour-05/lab
mkdir -p admin-test assets backup

echo '<h1>ShopLab - Boutique de démonstration</h1><p>Bienvenue dans le laboratoire.</p>' > index.html
echo '<h1>Connexion de démonstration</h1><form><input name="username"><input name="password" type="password"></form>' > admin-test/index.html
echo 'Notes fictives - aucun secret réel' > backup/notes.txt
echo 'body { font-family: sans-serif; }' > assets/style.css

cat > robots.txt <<'EOF'
User-agent: *
Disallow: /admin-test/
Disallow: /backup/
EOF
```

`robots.txt` donne des indications aux robots qui les respectent ; il ne contrôle pas les accès et ne protège pas les chemins qu'il mentionne.

Démarrez le serveur lié à la machine locale :

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Dans un deuxième terminal, les requêtes utiliseront uniquement `http://127.0.0.1:8080`.

## 3. Reconnaître la cible locale

### Port et service

```bash
nmap -sV -p 8080 127.0.0.1
```

Notez le port, son état et le service que Nmap tente d'identifier. Cette commande vise un port précis de la cible locale, pas une plage de ports ni un hôte externe.

### Technologies et en-têtes Web

```bash
whatweb http://127.0.0.1:8080/
curl -I http://127.0.0.1:8080/
```

Comparez les informations détectées : code HTTP, en-têtes et éventuelles indications technologiques. Un fingerprint peut être incomplet ou imprécis.

### Ressources accessibles

```bash
curl -i http://127.0.0.1:8080/
curl -i http://127.0.0.1:8080/robots.txt
curl -i http://127.0.0.1:8080/admin-test/
curl -i http://127.0.0.1:8080/backup/
curl -i http://127.0.0.1:8080/backup/notes.txt
curl -i http://127.0.0.1:8080/assets/style.css
```

Avec le serveur de démonstration, les chemins `admin-test` et `backup` sont volontairement servis avec un listing de répertoire. Ils ne contiennent que des données fictives.

## 4. Défi — cartographier ShopLab

Sans consulter le corrigé, relevez les réponses HTTP et complétez un tableau :

| Ressource | Méthode | Code HTTP | Observation | Risque potentiel |
| --- | --- | --- | --- | --- |
| `/` | GET | ? | ? | ? |
| `/robots.txt` | GET | ? | ? | ? |
| `/admin-test/` | GET | ? | ? | ? |
| `/backup/` | GET | ? | ? | ? |
| `/backup/notes.txt` | GET | ? | ? | ? |
| `/assets/style.css` | GET | ? | ? | ? |

Questions : quel service écoute sur le port local ? Quelles technologies sont détectées ? Le listing est-il actif ? Qu'est-ce qui est une simple observation, et qu'est-ce qui nécessiterait une validation avant de qualifier un risque ?

### Indices

- **Indice 1 :** Nmap examine le port ; les requêtes HTTP révèlent les routes.
- **Indice 2 :** inspectez `robots.txt`, puis demandez séparément les chemins qui y sont mentionnés.
- **Indice 3 :** un statut `200`, `403`, `404` ou `301` doit être interprété avec le contenu réel de la réponse.

## 5. Corrigé et mesures défensives

La page d'accueil, les ressources et le fichier de notes du laboratoire devraient répondre avec des statuts de succès ; un accès à un répertoire peut être redirigé vers sa version avec `/`, puis afficher un listing. Les détails dépendent du serveur Python et de sa version : consignez vos observations plutôt que de supposer un résultat exact.

Un listing ou un fichier de sauvegarde servi publiquement peut exposer du contenu. En production, désactivez les listings inutiles, stockez les sauvegardes hors de la racine Web, protégez les routes sensibles côté serveur et ne considérez pas `robots.txt` comme un contrôle d'accès.

Un service détecté ou un port ouvert est une observation. Confirmez le comportement, le contexte et l'impact avant de déclarer une vulnérabilité.

## 6. Quiz — reconnaissance Web

1. Quel outil aide à identifier les ports ouverts ?
   - a. Nmap
   - b. Nano
   - c. `chmod`
   - d. `mkdir`
2. WhatWeb sert principalement à :
   - a. Modifier des permissions Linux
   - b. Identifier des technologies Web
   - c. Créer une base SQL
   - d. Chiffrer HTTPS
3. Le fichier `robots.txt` :
   - a. Protège automatiquement les pages
   - b. Bloque les auditeurs
   - c. Peut révéler des chemins mais ne protège pas les ressources
   - d. Chiffre le site
4. Un port ouvert signifie :
   - a. Une vulnérabilité confirmée
   - b. Un service accessible à examiner dans le périmètre autorisé
   - c. Une compromission
   - d. Un accès administrateur
5. Un code HTTP `403` signifie généralement :
   - a. Ressource autorisée
   - b. Accès refusé par le serveur
   - c. Connexion TCP impossible
   - d. Erreur DNS

### Réponses

1. **a. Nmap**.
2. **b.** — WhatWeb relève des indices sur les technologies Web.
3. **c.** — `robots.txt` n'est pas une barrière d'accès.
4. **b.** — un port ouvert indique un service accessible, pas une vulnérabilité confirmée.
5. **b.** — le serveur refuse l'accès à la ressource.

## 7. Bilan

- [ ] J'ai vérifié Nmap, WhatWeb et `curl`.
- [ ] J'ai créé une cible Web fictive et locale.
- [ ] J'ai examiné uniquement le port `8080` sur `127.0.0.1`.
- [ ] J'ai comparé les informations de WhatWeb et des en-têtes HTTP.
- [ ] J'ai consulté `robots.txt` et les chemins du laboratoire.
- [ ] J'ai noté les ressources accessibles.
- [ ] Je distingue une observation d'une vulnérabilité confirmée.

**À retenir :** identifier, observer, comprendre, cartographier, tester et valider. Les outils ne remplacent pas l'analyse du comportement ni le respect du périmètre autorisé.

**Prochaine séance :** [Burp Suite : intercepter et analyser les requêtes HTTP](./jour-06-burp-suite.md).
