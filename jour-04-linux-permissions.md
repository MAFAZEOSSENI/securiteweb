# Web Pentest — Jour 4 : Linux, permissions et exposition de fichiers sensibles

[Ouvrir la version interactive de cette documentation](./jour-04-linux-permissions.html)

**Parcours :** débutant  
**Durée :** 60 à 75 minutes  
**Thème :** fondamentaux Linux, reconnaissance et configuration  
**Environnement :** Kali Linux, fichiers de laboratoire uniquement

> **Données fictives uniquement.** Cet exercice crée des fichiers de démonstration dans votre dossier personnel. N'utilisez pas de vrais identifiants, mots de passe ou clés. Les commandes de recherche restent limitées au dossier du laboratoire.

## Objectifs

À la fin de la séance, vous pourrez :

- lire les permissions `rwx` et distinguer propriétaire, groupe et autres ;
- examiner les propriétaires, permissions et processus d'un laboratoire ;
- rechercher les fichiers cachés et fichiers accessibles à d'autres utilisateurs ;
- expliquer pourquoi l'emplacement d'un fichier sensible compte aussi ;
- corriger les permissions d'un fichier de démonstration.

## 1. Comprendre les permissions Linux

Linux contrôle l'accès aux fichiers et répertoires avec trois permissions principales :

| Permission | Sur un fichier | Sur un répertoire |
| --- | --- | --- |
| `r` | Lire le contenu | Lister les noms, sous certaines conditions |
| `w` | Modifier le contenu | Créer, supprimer ou renommer des entrées, selon les permissions |
| `x` | Exécuter le fichier | Traverser ou accéder aux éléments, si les autres permissions le permettent |

Les permissions s'appliquent à trois catégories :

- `u` (*user*) : le propriétaire ;
- `g` (*group*) : le groupe associé ;
- `o` (*others*) : les autres utilisateurs.

Exemple : `-rwxr-x---` correspond à `750`.

| Chiffre | Permissions | Calcul |
| --- | --- | --- |
| `0` | `---` | Aucune |
| `1` | `--x` | Exécution |
| `2` | `-w-` | Écriture |
| `3` | `-wx` | Écriture et exécution |
| `4` | `r--` | Lecture |
| `5` | `r-x` | Lecture et exécution |
| `6` | `rw-` | Lecture et écriture |
| `7` | `rwx` | Lecture, écriture et exécution |

Permissions courantes :

- `777` : lecture, écriture et exécution pour tous ; généralement trop permissif ;
- `755` : propriétaire complet, autres lecture et exécution ;
- `644` : propriétaire lecture/écriture, autres lecture ;
- `600` : propriétaire lecture/écriture seulement ;
- `400` : propriétaire lecture seulement.

Une permission restrictive ne suffit pas toujours à protéger un secret : le propriétaire, le processus qui lit le fichier et son emplacement comptent aussi.

## 2. Fichiers de configuration et secrets

Un fichier `.env` peut contenir des identifiants de base de données ou des clés utilisés par l'application. Dans cet exercice, nous allons uniquement créer une valeur fictive :

```text
DB_PASSWORD=FAKE_PASSWORD_123
```

Si un fichier sensible est accessible au processus du serveur et se trouve dans sa racine Web, une mauvaise configuration peut le rendre téléchargeable. Les permissions Linux contrôlent l'accès au système de fichiers ; elles ne remplacent pas le placement hors de la racine Web ni la configuration correcte du serveur.

## 3. Laboratoire local — auditer des permissions de test

### Étape 1 — Créer la structure de démonstration

```bash
mkdir -p ~/web-pentest/jour-04/lab
cd ~/web-pentest/jour-04/lab

mkdir -p app public backups
echo "Application de test" > app/app.js
echo "DB_PASSWORD=FAKE_PASSWORD_123" > app/.env
echo "Ancienne configuration de test" > backups/config.bak
echo "Page publique" > public/index.html
```

Ces fichiers n'incluent aucun vrai secret. Le laboratoire ne démarre pas de serveur Web et ne modifie aucun fichier hors de ce dossier.

### Étape 2 — Examiner fichiers et métadonnées

```bash
ls -la
find . -type f -exec ls -l {} \;
find . -type f -name '.*' -print
stat app/.env
```

`ls -la` inclut les entrées cachées du dossier courant. La recherche `find` permet d'identifier les fichiers cachés dans les sous-dossiers aussi. `stat` affiche les permissions, le propriétaire, le groupe et d'autres métadonnées.

### Étape 3 — Simuler une permission trop ouverte

Rendez le fichier fictif lisible par les autres utilisateurs :

```bash
chmod 644 app/.env
ls -l app/.env
```

Une sortie commençant par `-rw-r--r--` indique que le propriétaire peut lire et écrire, tandis que le groupe et les autres peuvent lire.

### Étape 4 — Rechercher des permissions à examiner

Depuis la racine du laboratoire (`~/web-pentest/jour-04/lab`) :

```bash
find . -type f -perm -004
find . -type f -perm -002
find . -type f -perm -007
```

Ces commandes sélectionnent les fichiers qui ont respectivement le bit de lecture, d'écriture ou l'ensemble des bits `rwx` pour la catégorie « autres ». Elles signalent des permissions à examiner, pas des vulnérabilités confirmées.

Un fichier lisible par tous n'est pas forcément sensible. Évaluez son contenu, son emplacement, son propriétaire et les processus qui peuvent y accéder.

### Étape 5 — Examiner les processus et services locaux

```bash
ps aux | grep -E 'node|python|apache|nginx'
ss -lntp
```

Ces commandes affichent des processus et les sockets TCP locaux en écoute. Répondez à ces questions pour votre propre machine ou votre laboratoire :

- Quel processus peut correspondre à un serveur Web ?
- Quel port écoute ?
- Le service est-il lié à `127.0.0.1`, à une adresse réseau précise ou à toutes les interfaces (`0.0.0.0`) ?
- Quelles différences d'exposition cela peut-il entraîner ?

## 4. Défi — auditer puis corriger

Dans `~/web-pentest/jour-04/lab`, sans consulter le corrigé :

1. Trouvez tous les fichiers cachés du projet.
2. Identifiez les fichiers lisibles par les autres utilisateurs.
3. Identifiez les fichiers modifiables par les autres utilisateurs.
4. Repérez le fichier contenant la donnée sensible simulée.
5. Corrigez sa permission puis vérifiez le résultat.
6. Expliquez pourquoi `777` est dangereux pour un fichier de configuration.
7. Expliquez pourquoi `600` ne protège pas forcément un `.env` placé dans une racine Web.

### Indices progressifs

- **Indice 1 :** combinez `find` pour repérer les fichiers cachés et `ls -la` pour inspecter les répertoires.
- **Indice 2 :** comparez `stat app/.env` et `ls -l app/.env`.
- **Indice 3 :** `chmod 600` limite l'accès aux permissions du propriétaire, mais ne rend pas le fichier inaccessible au processus propriétaire ni ne le retire d'une racine Web.

## 5. Correction — à consulter après votre tentative

Le fichier contenant la valeur fictive est `app/.env`. Après le test en `644`, une permission de départ plus restrictive pour un fichier appartenant au compte applicatif est :

```bash
chmod 600 app/.env
stat app/.env
```

`600` permet au propriétaire de lire et modifier le fichier, sans accès de groupe ni accès pour les autres utilisateurs. Cela reste à adapter au propriétaire et au modèle d'exécution de l'application.

`777` permet aussi aux autres utilisateurs de modifier et exécuter le fichier. Un fichier `.env` avec `600` peut néanmoins rester exposé si le compte du serveur peut le lire et que le fichier est servi depuis la racine Web. Le déplacer hors de cette racine et configurer correctement le serveur sont essentiels.

## 6. Mesures défensives

| Problème | Mesure |
| --- | --- |
| `.env` trop accessible | Définir un propriétaire dédié et des permissions minimales adaptées au processus applicatif. |
| Secrets dans la racine Web | Stocker les secrets en dehors des fichiers servis par le serveur. |
| Scripts modifiables par tous | Retirer les permissions d'écriture inutiles. |
| Application exécutée en `root` | Utiliser un compte de service dédié et non privilégié. |
| Fichiers de sauvegarde exposés | Stocker les sauvegardes hors de la racine Web. |
| Secrets ajoutés à Git | Exclure les nouveaux fichiers et révoquer ou renouveler tout secret déjà exposé. |
| Service accessible sur toutes les interfaces sans nécessité | Limiter les interfaces d'écoute et les règles réseau. |

Exemple de `.gitignore` :

```gitignore
.env
.env.*
!.env.example

*.bak
*.backup

secrets/
```

`.gitignore` évite normalement d'ajouter par erreur les nouveaux fichiers ignorés, mais ne retire pas les fichiers déjà suivis par Git. Un secret déjà commité doit être considéré comme exposé et renouvelé.

## 7. Quiz — permissions et configuration

1. Que signifie une permission Linux `644` ?
   - a. Tout le monde peut modifier
   - b. Le propriétaire peut lire/écrire, les autres peuvent lire
   - c. Seul le propriétaire peut lire
   - d. Tout le monde peut exécuter
2. Quelle commande affiche les fichiers cachés dans un répertoire ?
   - a. `ls -l`
   - b. `ls -a`
   - c. `ps aux`
   - d. `ss -l`
3. Pourquoi un fichier `.env` peut-il être sensible ?
   - a. Il peut contenir des secrets et identifiants
   - b. Il contient uniquement du HTML
   - c. Il est toujours chiffré
   - d. Linux l'exécute automatiquement
4. Quelle permission est un point de départ courant pour un fichier secret lisible par son propriétaire ?
   - a. `777`
   - b. `755`
   - c. `600`
   - d. `666`
5. Un `.env` avec permission `600` est-il forcément protégé contre l'exposition Web ?
   - a. Oui
   - b. Non, l'emplacement et la configuration du serveur comptent aussi

### Corrigé du quiz

1. **b.** — le propriétaire peut lire et écrire ; les autres peuvent lire.
2. **b. `ls -a`** — cette option inclut les entrées cachées.
3. **a.** — il peut contenir des secrets ou des identifiants.
4. **c. `600`** — seul le propriétaire peut lire et écrire, sous réserve du bon propriétaire et du contexte.
5. **b.** — les permissions ne retirent pas le fichier de la racine Web et n'empêchent pas le processus propriétaire de le lire.

## 8. Bilan du laboratoire

- [ ] J'ai compris les permissions `rwx`.
- [ ] Je sais distinguer `user`, `group` et `others`.
- [ ] J'ai créé les fichiers fictifs du laboratoire.
- [ ] J'ai trouvé les fichiers cachés.
- [ ] J'ai recherché les fichiers lisibles ou modifiables par les autres.
- [ ] J'ai corrigé les permissions du fichier `.env` de démonstration.
- [ ] J'ai compris les limites de `chmod 600`.
- [ ] Je sais pourquoi les secrets doivent rester hors de la racine Web.

**À retenir :** un pentester examine aussi les permissions, les processus, les fichiers et la configuration du système. Une permission trop ouverte ou un secret placé au mauvais endroit peut exposer une application.

**Prochaine séance :** [reconnaissance Web de la surface de votre application de laboratoire](./jour-05-reconnaissance.md). N'effectuez aucune reconnaissance sur des systèmes tiers sans autorisation explicite.
