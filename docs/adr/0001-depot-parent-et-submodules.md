# 0001 - Dépôt parent avec submodules

- Statut : proposé
- Date : 2026-12-08

## Contexte

Le front et le back vivent dans deux dépôts (ADR 0001 du back), et le monorepo n'est pas autorisé. Plusieurs documents concernent les deux à la fois :

- le protocole WebSocket et les fichiers recopiés du back vers le front ;
- les flux de bout en bout (synchronisation d'horloge, chargement d'une manche, lecture synchronisée), documentés deux fois, une fois par dépôt, avec des écarts (la formule d'offset du back ne correspondait plus au calcul du front) ;
- la stack de dev complète, dont le `compose.yaml` vivait dans un dossier parent hors git, alors que l'ADR 0003 du back l'avait placé dans le back.

## Décision

Le dépôt `mimicmimicparty` contient :

- les deux dépôts en submodules, à leur emplacement habituel (`mimicmimicparty-back` suit `develop`, `mimicmimicparty-front` suit `dev`) ;
- `compose.yaml` et `garage-init.sh`, la stack de dev complète ([stack-docker.md](../features/stack-docker.md)) ;
- les docs transverses : contrat entre front et back (`docs/protocole/`), flux de bout en bout (`docs/features/`) et décisions communes (`docs/adr/`).

Chaque dépôt garde la doc de ce qui ne concerne que lui.

Les pointeurs des submodules ne suivent pas chaque commit : ils sont mis à jour quand une doc de ce dépôt dépend d'un changement mergé dans un sous-dépôt, et à chaque release.

Remplace l'ADR 0003 du back.

## Alternatives écartées

- **Monorepo** : non autorisé.
- **Docs transverses dans un des deux dépôts** : l'autre dépôt y renvoie de toute façon, et le dépôt choisi doit relire des changements qui ne le concernent pas.
- **Dossier parent hors git** : non versionné, donc pas identique pour tous.
- **Dépôt parent sans submodules** (script qui clone les deux dépôts) : plus léger, mais ne fige aucune paire de versions compatibles.

## Conséquences

- Un clone (`git clone --recurse-submodules`) et une commande (`docker compose up -d --build`) donnent toute la stack.
- Une doc commune s'écrit une seule fois.
- Un changement de protocole demande jusqu'à trois PR : back, front et ce dépôt.
- Les sous-dépôts renvoient vers ce dépôt par des URL absolues, et ce dépôt vers eux de la même façon : un lien relatif ne traverse pas un submodule sur GitHub.
- Après un `git submodule update`, les submodules sont détachés de leur branche : il faut revenir sur `develop` ou `dev` avant de travailler.
- Le compose du back garde un service `front` (profil `front`) devenu redondant avec celui de ce dépôt.
