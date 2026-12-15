# Web Pentest — Jour 2 : DNS, TCP, ports, HTTPS et TLS

[Ouvrir la version interactive de cette documentation](./jour-02-reseau-tls.html)

**Parcours :** débutant  
**Durée :** 60 à 75 minutes  
**Thème :** fondamentaux réseau  
**Environnement :** Kali Linux, laboratoire local uniquement

> **Règle de sécurité :** toutes les commandes de cette séance portent sur votre propre machine et sur les services que vous lancez sur `127.0.0.1`. N'analysez aucun système sans autorisation explicite. La clé privée du laboratoire doit rester hors du dossier servi par le serveur Web et ne doit jamais être partagée.

## Objectifs

À la fin de la séance, vous pourrez :

- expliquer le rôle du DNS et distinguer un nom de domaine d'une adresse IP ;
- reconnaître les rôles de TCP, UDP et des ports ;
- repérer un service local en écoute ;
- expliquer ce que TLS apporte à une connexion HTTPS ;
- inspecter un certificat TLS de laboratoire avec OpenSSL.

## 1. DNS : trouver l'adresse d'un serveur

Un nom de domaine, par exemple `www.exemple.com`, est plus facile à mémoriser qu'une adresse IP. Le **DNS** (*Domain Name System*) permet de rechercher les informations associées à un nom, notamment des adresses IPv4 (enregistrements A) et IPv6 (AAAA).

Schéma simplifié : le système consulte d'abord certaines informations locales ou mises en cache, puis peut demander une réponse à un résolveur DNS. Selon sa configuration et la réponse recherchée, le résolveur effectue les recherches nécessaires. Le DNS utilise souvent UDP sur le port 53, mais peut aussi utiliser TCP.

Sur Linux :

```bash
cat /etc/hosts
cat /etc/resolv.conf
getent hosts localhost
```

`/etc/hosts` contient des associations locales entre noms et adresses. `/etc/resolv.conf` indique la configuration de résolution utilisée par le système ; selon la configuration de la machine, il peut afficher un résolveur local plutôt que les serveurs DNS amont.

## 2. TCP et UDP

TCP et UDP sont des protocoles de transport. Ils répondent à des besoins différents.

| TCP | UDP |
| --- | --- |
| Établit une connexion avant l'échange de données. | Envoie des datagrammes sans établir une connexion TCP. |
| Fournit livraison fiable et données dans l'ordre. | Ne garantit pas à lui seul la livraison ni l'ordre. |
| Utilisé par HTTP/1.1 et HTTP/2. | Utilisé par DNS dans de nombreux cas et par QUIC, sous-jacent à HTTP/3. |

Une connexion TCP commence généralement par le *three-way handshake* :

1. **SYN** : le client demande l'ouverture d'une connexion.
2. **SYN-ACK** : le serveur accepte et répond.
3. **ACK** : le client confirme ; la connexion est établie.

## 3. Adresses IP et ports

Une adresse IP identifie une interface réseau. Un port identifie un point d'accès à un service sur cette interface. Une application peut écouter sur différentes interfaces : `127.0.0.1` limite l'écoute à la machine locale, tandis qu'une adresse réseau peut rendre le service joignable depuis d'autres machines.

| Port habituel | Service souvent associé |
| --- | --- |
| `21` | FTP |
| `22` | SSH |
| `25` | SMTP |
| `53` | DNS |
| `80` | HTTP |
| `443` | HTTPS |
| `3000` | Serveur de développement Web, selon l'application |
| `3306` | MySQL / MariaDB |
| `5432` | PostgreSQL |
| `8080` | Serveur Web ou proxy, selon l'application |

Un numéro de port ne prouve pas quel logiciel ou protocole s'y trouve : il faut vérifier le service et son contexte.

## 4. HTTPS et TLS

HTTPS transporte HTTP dans une connexion protégée par TLS. TLS vise notamment à assurer la confidentialité et l'intégrité des échanges ainsi qu'à authentifier le serveur au moyen de son certificat.

Lors de la connexion, le client vérifie notamment la validité temporelle du certificat, son nom (ou son adresse IP), sa signature et sa chaîne de confiance. Un certificat auto-signé n'est pas reconnu automatiquement par les autorités de confiance habituelles ; on peut cependant le fournir explicitement comme certificat de confiance dans un laboratoire.

**HTTPS ne garantit pas qu'une application soit sûre.** Il protège le transport des données, pas la logique métier, les contrôles d'accès ni l'absence de vulnérabilités dans l'application.

## 5. Laboratoire local sur Kali Linux

Préparez deux terminaux. Toutes les adresses utilisées ci-dessous sont locales. Vérifiez que Python 3, OpenSSL, `curl`, `ss` et `nc` sont disponibles. Si `nc` n'est pas installé, vous pouvez poursuivre sans ce test et vérifier la connexion avec `curl`.

### Étape 1 — Observer la configuration locale

```bash
ip addr
ip route
cat /etc/hosts
cat /etc/resolv.conf
getent hosts localhost
```

`ip addr` affiche les interfaces et leurs adresses ; `ip route` montre les routes connues ; `getent` demande au système de résoudre un nom. Ces commandes décrivent votre machine : ne publiez pas de détails réseau que vous souhaitez garder privés.

**Question d'observation :** quelle adresse est associée à `localhost` ?

### Étape 2 — Lancer un serveur HTTP local

Dans le premier terminal :

```bash
mkdir -p ~/web-pentest/jour-02
cd ~/web-pentest/jour-02
echo "Laboratoire TCP et HTTP" > index.html
python3 -m http.server 8000 --bind 127.0.0.1
```

Laissez le serveur tourner. Dans le deuxième terminal, vérifiez l'écoute locale :

```bash
ss -ltnp 'sport = :8000'
```

`-l` affiche les sockets en écoute, `-t` sélectionne TCP, `-n` conserve les ports numériques et `-p` demande les informations de processus (visibles selon les permissions).

### Étape 3 — Vérifier la connexion TCP et HTTP

Dans le deuxième terminal :

```bash
nc -vz 127.0.0.1 8000
curl -i http://127.0.0.1:8000/
```

La première commande teste l'ouverture de la connexion TCP vers le port local. La seconde effectue une requête HTTP et affiche la réponse. Arrêtez le serveur avec `Ctrl+C` avant l'étape suivante.

### Étape 4 — Créer un certificat pour le laboratoire

Conservez les fichiers de certificat en dehors du dossier servi par le serveur HTTP. Depuis `~/web-pentest/jour-02` :

```bash
mkdir -p ~/web-pentest/jour-02-private
chmod 700 ~/web-pentest/jour-02-private

openssl req -x509 -newkey rsa:2048 \
  -keyout ../jour-02-private/key.pem \
  -out ../jour-02-private/cert.pem \
  -days 2 -nodes \
  -subj "/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"

chmod 600 ../jour-02-private/key.pem
```

`key.pem` est la clé privée ; `cert.pem` est le certificat public. L'option `-nodes` laisse la clé non chiffrée pour simplifier cet exercice local : les permissions restrictives et l'emplacement hors du dossier Web sont donc importants. Ne partagez jamais cette clé.

Inspectez le certificat :

```bash
openssl x509 -in ../jour-02-private/cert.pem -noout -text
```

Repérez notamment `Subject`, `Issuer`, la période de validité, la clé publique et `Subject Alternative Name`.

### Étape 5 — Démarrer un serveur HTTPS local

Dans `~/web-pentest/jour-02`, créez `https_server.py` :

```python
import http.server
import ssl

server = http.server.HTTPServer(
    ("127.0.0.1", 8443),
    http.server.SimpleHTTPRequestHandler,
)

context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
context.load_cert_chain(
    certfile="../jour-02-private/cert.pem",
    keyfile="../jour-02-private/key.pem",
)

server.socket = context.wrap_socket(server.socket, server_side=True)
print("Serveur HTTPS local actif sur https://127.0.0.1:8443")
server.serve_forever()
```

Démarrez le serveur :

```bash
python3 https_server.py
```

Dans le deuxième terminal, vérifiez le port et envoyez une requête :

```bash
ss -ltnp 'sport = :8443'
curl -k https://127.0.0.1:8443/
```

`-k` désactive les vérifications de confiance TLS : dans cette séance, utilisez-le uniquement pour observer le serveur local avec son certificat auto-signé. Ne l'utilisez pas pour ignorer les erreurs de certificat d'un site réel. Pour vérifier le certificat du laboratoire, fournissez-le explicitement :

```bash
curl --cacert ~/web-pentest/jour-02-private/cert.pem \
  https://127.0.0.1:8443/
```

Arrêtez le serveur HTTPS avec `Ctrl+C` après les tests.

### Étape 6 — Observer la négociation TLS

Le serveur doit être actif pour cette commande :

```bash
openssl s_client \
  -connect 127.0.0.1:8443 \
  -servername localhost \
  -CAfile ~/web-pentest/jour-02-private/cert.pem \
  -verify_return_error \
  -verify_hostname localhost
```

Observez le certificat présenté, la version TLS négociée, la suite cryptographique et le résultat de la vérification. Pour quitter OpenSSL, utilisez `Ctrl+C`.

## 6. Défi — à résoudre avant le quiz

### Questions à choix multiple

1. Quel fichier Linux contient des correspondances locales entre noms et adresses IP ?
   - a. `/etc/passwd`
   - b. `/etc/hosts`
   - c. `/etc/shadow`
   - d. `/etc/hostname`
2. Quel mécanisme établit généralement une connexion TCP ?
   - a. *Three-way handshake*
   - b. DNS handshake
   - c. TLS redirect
   - d. UDP discovery
3. Quelle commande affiche les ports TCP en écoute ?
   - a. `ip route`
   - b. `curl -I`
   - c. `ss -ltnp`
   - d. `chmod`
4. Quel est le port conventionnel de HTTPS ?
   - a. `80`
   - b. `21`
   - c. `443`
   - d. `3306`
5. Que protège principalement TLS pendant le transport ?
   - a. La disponibilité du serveur
   - b. La confidentialité et l'intégrité des communications
   - c. La logique métier de l'application
   - d. Les permissions Linux

### Défi pratique supplémentaire

1. Identifiez le processus qui écoute localement sur le port `8443` avec `ss`.
2. Comparez les réponses HTTP et HTTPS locales. Quels éléments restent similaires et qu'ajoute TLS ?
3. Pourquoi un certificat auto-signé n'est-il pas automatiquement considéré comme fiable par `curl` ?

### Indices progressifs

- **Indice 1 :** les ports `8000` et `8443` correspondent aux serveurs de ce laboratoire.
- **Indice 2 :** utilisez `ss -ltnp 'sport = :8443'` pour examiner le port local et son processus.
- **Indice 3 :** un certificat auto-signé n'est pas signé par une autorité de certification déjà approuvée par défaut.

## 7. Corrigé — à consulter après votre tentative

### Quiz

1. **b. `/etc/hosts`** — ce fichier contient des correspondances locales entre noms et adresses.
2. **a. *Three-way handshake*** — SYN, SYN-ACK, puis ACK établissent la connexion TCP.
3. **c. `ss -ltnp`** — cette commande liste les sockets TCP en écoute et demande les processus associés.
4. **c. `443`** — c'est le port conventionnel de HTTPS.
5. **b. La confidentialité et l'intégrité des communications** — TLS protège le transport et authentifie le serveur lorsqu'il est correctement vérifié.

### Défi pratique

1. Le processus Python qui exécute `https_server.py` écoute sur `127.0.0.1:8443`.
2. Les deux serveurs peuvent renvoyer le même contenu HTTP. Avec HTTPS, HTTP circule dans une connexion TLS chiffrée et vérifiée.
3. Le certificat auto-signé n'est pas signé par une autorité de certification approuvée par défaut. `curl --cacert cert.pem` lui accorde explicitement la confiance pour cette connexion de laboratoire.

## 8. Mesures défensives à retenir

| Risque | Mesure |
| --- | --- |
| Service inutile exposé | Arrêter ou désactiver les services inutilisés et limiter les interfaces d'écoute. |
| Base de données accessible depuis des réseaux non prévus | Restreindre les interfaces d'écoute et les règles réseau au besoin réel. |
| Certificat expiré ou correspondant au mauvais nom | Renouveler les certificats et vérifier le nom ainsi que la chaîne de confiance. |
| Échanges HTTP sensibles non chiffrés | Utiliser HTTPS lorsque les données et le contexte l'exigent. |
| Service ou configuration vulnérable | Maintenir les composants et leurs configurations à jour. |

## 9. Bilan de la séance

- [ ] J'ai observé mes interfaces avec `ip addr`.
- [ ] J'ai compris le rôle de `/etc/hosts` et du DNS.
- [ ] J'ai démarré un serveur HTTP local sur `127.0.0.1:8000`.
- [ ] J'ai repéré son port avec `ss`.
- [ ] J'ai vérifié la connexion TCP locale avec `nc` ou `curl`.
- [ ] J'ai créé un certificat TLS et gardé sa clé privée hors du dossier Web.
- [ ] J'ai démarré et testé un serveur HTTPS local sur `127.0.0.1:8443`.
- [ ] J'ai inspecté et vérifié le certificat avec OpenSSL.

**À retenir :** comprendre ce qui se passe derrière chaque commande est essentiel. Vous devez pouvoir expliquer pourquoi un port écoute, comment TCP établit une connexion et ce que TLS protège.

**Prochaine séance :** [JavaScript, Node.js et SQL](./jour-03-node-sqli.md). Nous construirons une petite API locale et étudierons des pratiques de programmation sûres.
