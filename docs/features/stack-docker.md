# Stack de dev Docker

`compose.yaml`, à la racine de ce dépôt, lance toute la stack de dev avec rechargement à chaud : front, back, PostgreSQL et Garage, plus Grafana et le chat vocal (LiveKit) en option. Choix d'organisation : [ADR 0001](../adr/0001-depot-parent-et-submodules.md).

## Services

| Service       | Rôle                                                                                                                                    | Port hôte (défaut)                   |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `postgres`    | Base PostgreSQL 18                                                                                                                      | non exposé                           |
| `garage`      | Stockage objet S3 (ADR 0002 du back), config `mimicmimicparty-back/garage.toml`                                                         | non exposé                           |
| `garage-init` | Exécution unique de `garage-init.sh` : layout du nœud, bucket `S3_BUCKET`, import de la clé `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | -                                    |
| `back`        | Serveur Bun avec rechargement à chaud                                                                                                   | `BACK_PORT` (3000)                   |
| `front`       | Serveur Vite                                                                                                                            | `FRONT_PORT` (5173)                  |
| `otel-lgtm`   | Grafana, Loki, Tempo, Prometheus et collecteur OpenTelemetry, profil `observability` (`grafana.md` du back)                             | `GRAFANA_PORT` (3001), sur 127.0.0.1 |
| `livekit`     | Serveur du chat vocal, profil `voice`, voir [chat-vocal.md](chat-vocal.md)                                                               | 7880, 7881, 7882/udp, sur 127.0.0.1  |

## Commandes

```bash
docker compose up -d --build
docker compose --profile observability up -d --build
LIVEKIT_URL=ws://localhost:7880 docker compose --profile voice up -d --build
docker compose logs -f back
docker compose down
docker compose down -v
```

- `up -d --build` construit les images de dev puis démarre la stack. Front sur http://localhost:5173, back sur http://localhost:3000.
- `back` attend que PostgreSQL soit sain et que `garage-init` ait réussi. `garage-init` tourne à chaque `up` et ne refait que ce qui manque : pas d'initialisation manuelle de Garage.
- `--profile observability` démarre aussi Grafana sur http://localhost:3001 (accès anonyme), déjà relié au back.
- `--profile voice` démarre aussi LiveKit. `LIVEKIT_URL` active le chat vocal dans le back : sans elle, il reste absent même si LiveKit tourne. Elle peut être mise dans le `.env` à la racine.
- `down` arrête la stack. `down -v` supprime aussi les volumes : base et stockage vides au prochain démarrage.
- Après un changement de dépendances (`package.json`, `bun.lock`) d'un des deux dépôts, reconstruire avec `docker compose up -d --build -V` pour renouveler les volumes `node_modules`.

## Rechargement à chaud

Chaque dépôt est monté dans `/app` de son conteneur. `node_modules` (et `src/generated` pour le back) sont des volumes propres au conteneur : ils ne polluent pas l'hôte et ne sont pas écrasés par le montage.

Au démarrage, le conteneur du back exécute `prisma generate`, `prisma migrate deploy`, importe les sons de démo de `mimicmimicparty-back/seed/sounds` puis lance `bun run dev` : les migrations sont appliquées et le catalogue est jouable dès le premier `up`, sans commande à la main. L'import saute les sons déjà présents (même nom) ; un échec est affiché dans les logs du back sans l'empêcher de démarrer.

## Variables d'environnement

- **Back** : `mimicmimicparty-back/.env.example`, puis `mimicmimicparty-back/.env` s'il existe (facultatif). Le compose remplace `PORT`, `FRONT_ORIGIN`, `S3_ENDPOINT`, `DATABASE_URL`, `OTEL_EXPORTER_OTLP_ENDPOINT` et `LIVEKIT_*` pour pointer vers les autres services. `garage-init` lit les mêmes fichiers pour les variables `S3_*`.
- **Front** : `VITE_API_URL` et `VITE_WS_URL` sont fixées par le compose d'après `BACK_PORT`. Le `.env` du front n'est pas lu.
- **Compose** : un `.env` facultatif à la racine de ce dépôt règle les ports et PostgreSQL.

| Variable            | Défaut            | Usage                              |
| ------------------- | ----------------- | ---------------------------------- |
| `BACK_PORT`         | `3000`            | Port exposé du back                |
| `FRONT_PORT`        | `5173`            | Port exposé du front, origine CORS |
| `GRAFANA_PORT`      | `3001`            | Port exposé de Grafana             |
| `LIVEKIT_URL`       | vide              | `ws://localhost:7880` active le chat vocal |
| `POSTGRES_USER`     | `mimic`           | Utilisateur PostgreSQL             |
| `POSTGRES_PASSWORD` | `mimic`           | Mot de passe PostgreSQL            |
| `POSTGRES_DB`       | `mimicmimicparty` | Nom de la base                     |

Le secret RPC de Garage et la clé LiveKit sont écrits en dur dans `compose.yaml` : ce sont des valeurs de dev, à ne jamais reprendre en production (où il est obligatoire, `deploiement.md` du back).

## Travailler sur un seul dépôt

Chaque dépôt garde son propre compose pour travailler seul :

- back : `docker-compose.yml` publie PostgreSQL (5432) et Garage (3900), pour lancer le back sur l'hôte avec `bun dev` (README du back). La stack de ce dépôt ne publie pas ces ports.
- front : `compose.yaml` ne lance que Vite, le back tournant ailleurs (README du front).
