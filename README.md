# MimicMimicParty

Dépôt parent du projet : regroupe le front et le back en submodules, la stack de dev complète et la documentation commune aux deux.

| Dépôt                                                                         | Rôle                                      | Branche suivie |
| ----------------------------------------------------------------------------- | ----------------------------------------- | -------------- |
| [`mimicmimicparty-back`](https://github.com/Wiibleyde/mimicmimicparty-back)   | API HTTP et WebSocket (Bun, Hono, Prisma) | `develop`      |
| [`mimicmimicparty-front`](https://github.com/Wiibleyde/mimicmimicparty-front) | Client web (React, Vite)                  | `dev`          |

## Cloner

```bash
git clone --recurse-submodules https://github.com/Wiibleyde/mimicmimicparty.git
cd mimicmimicparty
git config push.recurseSubmodules check
```

- Déjà cloné sans `--recurse-submodules` : `git submodule update --init`.
- `push.recurseSubmodules check` refuse de pousser un pointeur vers un commit qui n'est pas sur le remote du submodule.
- Pas de `submodule.recurse` : il replacerait les submodules sur le commit enregistré ici à chaque `pull` du dépôt parent, en quittant la branche sur laquelle on travaille.

Les submodules sont extraits sur le commit enregistré ici, sans branche. Avant de travailler dans l'un d'eux, revenir sur sa branche :

```bash
git -C mimicmimicparty-back switch develop
git -C mimicmimicparty-front switch dev
```

Chaque sous-dépôt garde ses branches, sa CI, ses releases et ses PR. On y travaille comme dans un clone classique.

## Lancer la stack

```bash
docker compose up -d --build
```

Front sur http://localhost:5173, back sur http://localhost:3000. Détails, profils et variables : [stack-docker.md](docs/features/stack-docker.md).

## Mettre à jour les submodules

```bash
git submodule update --remote
git add mimicmimicparty-back mimicmimicparty-front
git commit -m "chore: bump submodules"
```

`--remote` place chaque submodule sur la dernière version de sa branche suivie. À faire quand une doc de ce dépôt dépend d'un changement mergé dans un sous-dépôt, et à chaque release.

## Documentation

Ici, ce qui concerne le front et le back à la fois :

- [`docs/protocole/websocket.md`](docs/protocole/websocket.md) : messages WebSocket échangés ;
- [`docs/protocole/fichiers-synchronises.md`](docs/protocole/fichiers-synchronises.md) : fichiers recopiés du back vers le front ;
- [`docs/features/synchro-horloge.md`](docs/features/synchro-horloge.md) : synchronisation d'horloge client/serveur ;
- [`docs/features/chargement-manche.md`](docs/features/chargement-manche.md) : lancement de la partie et chargement des manches ;
- [`docs/features/lecture-synchronisee.md`](docs/features/lecture-synchronisee.md) : lecture du son au même instant chez tous les joueurs ;
- [`docs/features/vote-du-public.md`](docs/features/vote-du-public.md) : mode Vote du public, spectateurs et overlay OBS ;
- [`docs/features/replay.md`](docs/features/replay.md) : fin de partie, titres et replay des meilleures imitations ;
- [`docs/features/chat-vocal.md`](docs/features/chat-vocal.md) : chat vocal entre joueurs (LiveKit), règles par phase et mise en production ;
- [`docs/features/stack-docker.md`](docs/features/stack-docker.md) : stack de dev Docker ;
- [`docs/features/outillage-ia.md`](docs/features/outillage-ia.md) : skills, agents, hooks et serveurs MCP de Claude Code (`.claude/`, `.mcp.json`) ;
- [`docs/features/deploiement.md`](docs/features/deploiement.md) : production sur rivendell et mise en ligne d'une version ;
- [`docs/adr/`](docs/adr/) : décisions communes (`NNNN-titre-court.md`).

Le reste est dans chaque dépôt : `docs/features/` et `docs/adr/` du [back](https://github.com/Wiibleyde/mimicmimicparty-back/tree/develop/docs) et du [front](https://github.com/Wiibleyde/mimicmimicparty-front/tree/dev/docs).

Une PR qui change un comportement décrit ici (protocole, flux de bout en bout, stack) s'accompagne d'une PR dans ce dépôt.
