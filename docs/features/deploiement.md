# Production

Le jeu tourne sur rivendell, le serveur de `wiibleyde.dev`, à l'adresse https://mimic-mimic-party.wiibleyde.dev. Choix : [ADR 0002](../adr/0002-production-sur-rivendell.md).

## Architecture

```
navigateur ─▶ Caddy (TLS, CrowdSec) ─┬─ /api/*  (préfixe retiré) ─▶ mimic-api:3000 ─┬─ mimic-db (PostgreSQL)
                                     │                                               └─ mimic-garage (S3)
                                     └─ le reste ─────────────────▶ mimic-web:8080 (nginx)
```

- Un seul nom de domaine : le front appelle `https://mimic-mimic-party.wiibleyde.dev/api` et le WebSocket `wss://mimic-mimic-party.wiibleyde.dev/api/ws`. Caddy retire `/api` : le back sert `/rooms`, `/sounds` et `/ws` à sa racine, comme en dev. Pas de CORS.
- Ces deux URL sont figées dans l'image du front au build (variables `VITE_API_URL` et `VITE_WS_URL` de l'environment GitHub `production` du front) : changer de domaine demande une nouvelle release du front.
- PostgreSQL et Garage ne sont joignables que par la stack. Seuls `mimic-api` et `mimic-web` sont sur le réseau `front` de Caddy, et aucun port n'est publié.
- Le back lit l'adresse du client dans `X-Forwarded-For` en faisant confiance aux réseaux Docker (`TRUSTED_PROXIES`), pour que ses limites de débit restent par visiteur.
- Les envois de prises (`POST /api/rooms/{code}/rounds/{roundId}/take`) et l'ajout de sons (`/api/admin/sounds`) échappent au WAF de CrowdSec : il lit l'audio comme du texte et bannirait le joueur. Le jeton de session ou la clé admin les protège.

## Sur le serveur

La stack vit dans `~/infra/services/mimicmimicparty/`, selon les conventions de `~/infra/CLAUDE.md` (une stack par dossier, `deploy.sh`, `.env` en `chmod 600`). Le bloc du site est dans `~/infra/edge/caddy/conf/Caddyfile`.

| Fichier              | Rôle                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `compose.yml`        | `mimic-db`, `mimic-garage`, les deux tâches uniques `mimic-migrate` et `mimic-garage-init`, `mimic-api`, `mimic-web` |
| `.env`               | Versions déployées (`MIMIC_BACK_TAG`, `MIMIC_FRONT_TAG`) et secrets. Modèle commenté : `.env.example`                |
| `garage/garage.toml` | Config de Garage, sans secret (reprise de `docker-compose.prod.yml` du back)                                         |
| `deploy.sh`          | Récupère les images aux versions de `.env`, migre, redémarre et supprime les anciennes images                       |

Les images GHCR sont privées : le serveur a un `docker login ghcr.io` avec un jeton `read:packages`. S'il expire, `deploy.sh` échoue au pull et la version en place continue de tourner.

## Mettre en ligne une version

1. Publier la version avec le workflow `Release` du dépôt concerné (back ou front, voir leur doc de release).
2. Sur rivendell, dans `~/infra/services/mimicmimicparty/`, passer `MIMIC_BACK_TAG` ou `MIMIC_FRONT_TAG` à la nouvelle version (`X.Y.Z`, sans `v`) dans `.env`.
3. Lancer `./deploy.sh`.
4. Vérifier : `curl https://mimic-mimic-party.wiibleyde.dev/version.json` pour le front, `docker compose ps -a` pour le back (`mimic-migrate` et `mimic-garage-init` en `Exited (0)`, `mimic-api` en `healthy`).

Avant `mimic-api`, `mimic-migrate` applique les migrations et `mimic-garage-init` vérifie le layout, le bucket et la clé de Garage. Si l'un échoue, `mimic-api` ne redémarre pas : lire `docker logs mimic-migrate` ou `docker logs mimic-garage-init`.

Les salles vivent dans la mémoire du back : déployer le back termine toutes les parties en cours. Le front peut être déployé sans couper de partie, les joueurs gardent la page déjà chargée.

Quand le protocole WebSocket change, déployer le back avant le front (voir [websocket.md](../protocole/websocket.md)).

## Retour arrière

Remettre la version précédente dans `.env` et relancer `./deploy.sh`. Les migrations du back ne sont pas annulées : elles doivent rester compatibles avec la version précédente du code (ADR 0005 du back).

## Catalogue de sons

À l'installation, le catalogue a reçu les 17 sons de dev de `seed/sounds` (dépôt back), puis 32 sons de [myinstants.com](https://www.myinstants.com/en/categories/sound%20effects/fr/) (catégorie effets sonores, France), choisis pour être imitables et sans contenu blessant : 49 sons actifs. Ces 32 sons n'existent qu'en production, pas dans le dépôt. Les fichiers de plus de 15 s ont été coupés à 14,5 s avant l'import, et deux sons sans attaque détectable ont été refusés (`NO_ONSET`). Pour en ajouter depuis un dossier du serveur :

```bash
docker cp ./sons mimic-api:/tmp/sons
docker exec mimic-api bun scripts/entrypoint.ts sounds:import /tmp/sons
```

Les routes `/api/admin/*` répondent 404 tant que `ADMIN_API_KEY` est vide dans `.env` (valeur par défaut). La renseigner seulement le temps d'utiliser la page `/lab` ou l'API admin, puis la vider et relancer `docker compose up -d`.

## Surveillance

- Uptime Kuma (groupe « MimicMimicParty ») sonde `/` et `/api/health` chaque minute. Aucune notification n'y est branchée.
- Le journal d'accès de Caddy, lu par CrowdSec et Loki, couvre le site comme les autres de rivendell.

## Limites

- Aucune sauvegarde ne couvre la base ni Garage (volumes `mimicmimicparty_db_data` et `mimicmimicparty_garage_*`). Seul le catalogue de sons y est stocké : les 17 sons de dev se réimportent depuis `seed/sounds`, les 32 de myinstants seraient à retélécharger.
- Sentry est désactivé (`SENTRY_DSN` vide dans `.env`, `SENTRY_DSN` absent de l'environment `production` du front).
