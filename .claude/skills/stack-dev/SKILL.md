---
name: stack-dev
description: Lance, relance ou diagnostique la stack de dev Docker (front, back, PostgreSQL, Garage, Grafana) et charge les sons de démo. À utiliser pour « lance l'appli », « le back ne répond pas », « relance la stack », ou avant de tester un parcours dans le navigateur.
---

# Stack de dev

Référence : `docs/features/stack-docker.md` du dépôt parent.

## État

Depuis la racine du dépôt parent :

```bash
docker compose ps
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/health   # 200 attendu
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:5173/          # 200 attendu
```

Si le back tourne via le compose du back (`mimicmimicparty-back/docker-compose.yml`, conteneur `back-back-1`), c'est une autre stack avec d'autres volumes : ne pas lancer les deux à la fois (port 3000).

## Lancer

```bash
docker compose up -d --build                                  # front 5173, back 3000
docker compose --profile observability up -d --build          # + Grafana sur http://localhost:3001
docker compose logs -f back
```

Le back applique les migrations Prisma au démarrage. Après un changement de `package.json` ou `bun.lock` : `docker compose up -d --build -V`.

## Sons de démo

Une partie refuse de démarrer sans assez de sons (`NOT_ENOUGH_SOUNDS`). Le back importe `seed/sounds` à chaque démarrage du conteneur (sons déjà présents sautés). Pour relancer l'import à la main (par exemple si `Seed des sons en échec` apparaît dans `docker compose logs back`) :

```bash
docker compose exec back bun scripts/entrypoint.ts sounds:import seed/sounds
```

## Code périmé dans le conteneur

Sous Windows, `bun --watch` ne voit pas toujours les modifications faites sur l'hôte à travers le montage. Après un `git pull`, un changement de branche du back, ou si le comportement ne correspond pas au code :

```bash
docker compose restart back
```

puis revérifier `/health`. Un back périmé produit de faux bugs front (protocole désynchronisé).

## Repartir de zéro

`docker compose down -v` supprime la base et le stockage. **Demander confirmation** avant : les données locales sont perdues.

## Ports déjà pris

Changer `BACK_PORT`, `FRONT_PORT` ou `GRAFANA_PORT` dans un `.env` à la racine du dépôt parent. PostgreSQL et Garage ne sont pas publiés par cette stack.
